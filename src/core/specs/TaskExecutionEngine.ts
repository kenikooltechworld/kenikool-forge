/**
 * Task Execution Engine - Orchestrates task execution with agent delegation
 * Manages task execution lifecycle, agent coordination, and progress tracking
 * Implements the core execution loop for spec-driven development
 */

import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';
import { AgentIntegration } from './AgentIntegration';
import { ErrorMessageProvider } from './ErrorMessageProvider';
import { NetworkResilienceManager } from './NetworkResilienceManager';
import { PerformanceMonitor } from './PerformanceMonitor';
import { ProgressTracker } from './ProgressTracker';
import { StateRecoveryManager } from './StateRecoveryManager';
import { TaskExecutor } from './TaskExecutor';
import { WorkerPool } from './WorkerPool';
import { WorkflowGuidance } from './WorkflowGuidance';
import { TaskExecutionError } from './errors';
import {
  ErrorCode,
  ExecutionResult,
  ExecutionState,
  Task,
  TaskContext,
  TaskResult,
  TaskStatus,
} from './types';

/**
 * Configuration for task execution
 */
export interface TaskExecutionConfig {
  specPath: string;
  specId: string;
  workflowType: 'requirements-first' | 'design-first' | 'bugfix';
  maxRetries?: number;
  taskTimeoutMs?: number;
  enableParallelExecution?: boolean;
}

/**
 * Task execution statistics
 */
export interface ExecutionStats {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  skippedTasks: number;
  totalDuration: number;
  averageTaskDuration: number;
  successRate: number;
}

/**
 * Execution history entry
 */
export interface ExecutionHistoryEntry {
  timestamp: Date;
  taskId: string;
  status: 'started' | 'completed' | 'failed';
  duration?: number;
  error?: string;
}

/**
 * Task Execution Engine - Main orchestrator for task execution
 */
export class TaskExecutionEngine extends EventEmitter {
  private _config: TaskExecutionConfig;
  private _taskExecutor: TaskExecutor;
  private _agentIntegration: AgentIntegration;
  private _progressTracker: ProgressTracker;
  private _performanceMonitor: PerformanceMonitor;
  private _workerPool: WorkerPool | null = null;
  private _networkResilienceManager: NetworkResilienceManager;
  private _stateRecoveryManager: StateRecoveryManager;
  private _executionState: ExecutionState | null = null;
  private _tasks: Task[] = [];
  private _taskResults: Map<string, TaskResult> = new Map();
  private _executionHistory: ExecutionHistoryEntry[] = [];
  private _isExecuting: boolean = false;
  private _isPaused: boolean = false;
  private _startTime: number = 0;
  private _retryCount: Map<string, number> = new Map();

  constructor(config: TaskExecutionConfig, agentIntegration: AgentIntegration) {
    super();
    this._config = {
      maxRetries: 3,
      taskTimeoutMs: 300000, // 5 minutes default
      enableParallelExecution: false,
      ...config,
    };
    this._taskExecutor = new TaskExecutor(path.join(config.specPath, 'tasks.md'));
    this._agentIntegration = agentIntegration;
    this._progressTracker = new ProgressTracker();
    this._performanceMonitor = new PerformanceMonitor();
    this._networkResilienceManager = new NetworkResilienceManager();
    this._stateRecoveryManager = new StateRecoveryManager(path.join(config.specPath, '.recovery'));

    // Initialize worker pool if parallel execution is enabled
    if (this._config.enableParallelExecution) {
      this._initializeWorkerPool();
    }

    // Set up event listeners
    this._setupEventListeners();
  }

  /**
   * Initialize worker pool for background task execution
   */
  private _initializeWorkerPool(): void {
    try {
      // Create worker pool with optimal worker count
      const workerCount = Math.min(
        typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
        this._tasks.length || 4
      );

      this._workerPool = new WorkerPool(new URL('./TaskWorker.ts', import.meta.url).href, {
        workerCount,
        maxQueueSize: 1000,
        taskTimeoutMs: this._config.taskTimeoutMs || 300000,
      });

      // Set up worker pool event listeners
      this._workerPool.on('task-completed', event => {
        this.emit('worker-task-completed', event);
      });

      this._workerPool.on('task-failed', event => {
        this.emit('worker-task-failed', event);
      });

      this.emit('worker-pool-initialized', {
        workerCount,
        timestamp: new Date(),
      });
    } catch (error) {
      console.warn('Failed to initialize worker pool:', error);
      // Fall back to main thread execution
      this._workerPool = null;
    }
  }

  /**
   * Set up event listeners for progress tracking
   */
  private _setupEventListeners(): void {
    this._progressTracker.on('progress-updated', update => {
      this.emit('progress-updated', update);
    });

    this._progressTracker.on('task-started', event => {
      this.emit('task-started', event);
    });

    this._progressTracker.on('task-completed', event => {
      this.emit('task-completed', event);
    });

    this._progressTracker.on('task-failed', event => {
      this.emit('task-failed', event);
    });

    this._agentIntegration.on('task-delegated', event => {
      this.emit('agent-delegated', event);
    });

    this._agentIntegration.on('agent-error', event => {
      this.emit('agent-error', event);
    });
  }

  /**
   * Initialize task execution
   */
  public async initialize(): Promise<void> {
    try {
      // Parse tasks from tasks.md
      const tasks = await this._taskExecutor.parseTasksFile();

      if (tasks.length === 0) {
        throw new TaskExecutionError(this._config.specId, 'No tasks found in tasks.md');
      }

      // Validate tasks
      const validation = this._taskExecutor.validateTasks(tasks);
      if (!validation.valid) {
        throw new TaskExecutionError(
          this._config.specId,
          `Task validation failed: ${validation.errors.join(', ')}`
        );
      }

      // Store tasks for later use
      this._tasks = tasks;

      // Initialize execution state
      this._executionState = this._taskExecutor.initializeExecution(this._config.specId, tasks);

      // Initialize progress tracker
      this._progressTracker.initialize(this._executionState);

      // Start performance monitoring
      this._performanceMonitor.startMonitoring(1000);

      // Start automatic checkpointing
      this._stateRecoveryManager.startAutoCheckpointing();

      // Initialize worker pool if parallel execution is enabled
      if (this._config.enableParallelExecution && !this._workerPool) {
        this._initializeWorkerPool();
      }

      this.emit('engine-initialized', {
        totalTasks: tasks.length,
        timestamp: new Date(),
      });
    } catch (error) {
      const errorCode =
        error instanceof TaskExecutionError ? error.code : ErrorCode.TASK_EXECUTION_FAILED;
      const errorMessage = ErrorMessageProvider.formatErrorMessage(errorCode, {
        error: error instanceof Error ? error.message : String(error),
      });

      this.emit('initialization-failed', {
        error: errorMessage,
        timestamp: new Date(),
      });

      throw error;
    }
  }

  /**
   * Execute all tasks
   */
  public async executeAllTasks(): Promise<ExecutionResult> {
    if (this._isExecuting) {
      throw new TaskExecutionError('Task execution already in progress', 'EXECUTION_IN_PROGRESS');
    }

    if (!this._executionState) {
      throw new TaskExecutionError(
        'Engine not initialized. Call initialize() first.',
        'ENGINE_NOT_INITIALIZED'
      );
    }

    this._isExecuting = true;
    this._startTime = Date.now();

    try {
      // Get execution order respecting dependencies
      const executionOrder = this._taskExecutor.getExecutionOrder(this._tasks);

      // Execute tasks sequentially
      for (const task of executionOrder) {
        // Check if execution was paused or stopped
        if (!this._isExecuting) {
          break;
        }

        // Wait if paused
        while (this._isPaused && this._isExecuting) {
          await this._delay(100);
        }

        // Execute task with retry logic
        await this._executeTaskWithRetry(task);
      }

      // Complete execution
      const result = this._taskExecutor.completeExecution();

      this._isExecuting = false;

      this.emit('execution-completed', {
        specId: this._config.specId,
        success: result.success,
        stats: this._calculateStats(),
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      this._isExecuting = false;

      this.emit('execution-failed', {
        specId: this._config.specId,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      throw error;
    }
  }

  /**
   * Execute a single task with retry logic
   */
  private async _executeTaskWithRetry(task: Task): Promise<void> {
    const maxRetries = this._config.maxRetries || 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this._executeTask(task);
        return; // Success
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt < maxRetries) {
          // Calculate exponential backoff
          const backoffMs = Math.pow(2, attempt - 1) * 1000;

          this.emit('task-retry', {
            taskId: task.id,
            attempt,
            maxRetries,
            backoffMs,
            error: lastError.message,
            timestamp: new Date(),
          });

          await this._delay(backoffMs);
        }
      }
    }

    // All retries exhausted
    throw new TaskExecutionError(
      task.id,
      `Failed after ${maxRetries} attempts: ${lastError?.message}`
    );
  }

  /**
   * Execute a single task
   */
  private async _executeTask(task: Task): Promise<void> {
    const startTime = Date.now();
    try {
      // Record task started
      this._recordHistoryEntry(task.id, 'started');

      // Update task status to in_progress
      this._progressTracker.startTask(task.id);
      await this._taskExecutor.updateTaskStatus(task.id, TaskStatus.IN_PROGRESS);

      // Build task context
      const context = await this._buildTaskContext(task);

      // Delegate task to agent (or worker pool if available)
      let result: TaskResult;

      if (this._workerPool && !this._workerPool.isShutdown()) {
        // Execute in worker pool
        result = await this._workerPool.executeTask(task.id, task, context);
      } else {
        // Execute on main thread
        result = await this._agentIntegration.delegateTask(
          task,
          context,
          this._config.taskTimeoutMs
        );
      }

      // Record task result
      this._taskResults.set(task.id, result);
      this._taskExecutor.recordTaskResult(result);

      // Update task status based on result
      const newStatus = result.success ? TaskStatus.COMPLETED : TaskStatus.FAILED;
      await this._taskExecutor.updateTaskStatus(task.id, newStatus);

      const duration = Date.now() - startTime;

      // Record performance metrics
      this._performanceMonitor.recordTaskDuration(duration);

      if (result.success) {
        this._progressTracker.completeTask(task.id);
        this._recordHistoryEntry(task.id, 'completed', duration);
      } else {
        this._progressTracker.failTask(task.id, new Error(result.error?.message || 'Task failed'));
        this._recordHistoryEntry(task.id, 'failed', duration, result.error?.message);
        this._performanceMonitor.recordTaskFailure();
      }
    } catch (error) {
      const taskError = error instanceof Error ? error : new Error(String(error));
      const duration = Date.now() - startTime;

      // Update task status to failed
      await this._taskExecutor.updateTaskStatus(task.id, TaskStatus.FAILED);
      this._progressTracker.failTask(task.id, taskError);
      this._recordHistoryEntry(task.id, 'failed', duration, taskError.message);

      // Record performance metrics
      this._performanceMonitor.recordTaskDuration(duration);
      this._performanceMonitor.recordTaskFailure();

      throw taskError;
    }
  }

  /**
   * Execute a single task by ID
   */
  public async executeSingleTask(taskId: string): Promise<TaskResult> {
    if (this._isExecuting) {
      throw new TaskExecutionError('Task execution already in progress', 'EXECUTION_IN_PROGRESS');
    }

    if (!this._executionState) {
      throw new TaskExecutionError(
        'Engine not initialized. Call initialize() first.',
        'ENGINE_NOT_INITIALIZED'
      );
    }

    // Find the task
    const task = this._tasks.find(t => t.id === taskId);
    if (!task) {
      throw new TaskExecutionError(`Task '${taskId}' not found`, 'TASK_NOT_FOUND');
    }

    this._isExecuting = true;
    this._startTime = Date.now();

    try {
      // Execute the single task with retry logic
      await this._executeTaskWithRetry(task);

      const result = this._taskResults.get(taskId);
      if (!result) {
        throw new TaskExecutionError(`No result for task '${taskId}'`, 'NO_RESULT');
      }

      this._isExecuting = false;

      this.emit('single-task-completed', {
        taskId,
        success: result.success,
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      this._isExecuting = false;

      this.emit('single-task-failed', {
        taskId,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      throw error;
    }
  }

  /**
   * Build task context from spec documents
   */
  private async _buildTaskContext(task: Task): Promise<TaskContext> {
    const specPath = this._config.specPath;

    try {
      // Read requirements document if it exists
      let requirements = '';
      const requirementsPath = path.join(specPath, 'requirements.md');
      try {
        requirements = await fs.readFile(requirementsPath, 'utf8');
      } catch {
        // Requirements may not exist for all workflow types
      }

      // Read design document if it exists
      let design = '';
      const designPath = path.join(specPath, 'design.md');
      try {
        design = await fs.readFile(designPath, 'utf8');
      } catch {
        // Design may not exist yet
      }

      // Read bugfix document if it exists
      let bugfix = '';
      const bugfixPath = path.join(specPath, 'bugfix.md');
      try {
        bugfix = await fs.readFile(bugfixPath, 'utf8');
      } catch {
        // Bugfix may not exist for non-bugfix workflows
      }

      // Get previous task results
      const previousTasks = Array.from(this._taskResults.values());

      return {
        requirements,
        design,
        bugfix,
        previousTasks,
        specPath,
      };
    } catch (error) {
      throw new TaskExecutionError(
        `Failed to build task context: ${error instanceof Error ? error.message : String(error)}`,
        'CONTEXT_BUILD_FAILED'
      );
    }
  }

  /**
   * Pause task execution
   */
  public pauseExecution(): void {
    if (!this._isExecuting) {
      throw new TaskExecutionError('No execution in progress', 'NO_EXECUTION_IN_PROGRESS');
    }

    this._isPaused = true;
    this._taskExecutor.pauseExecution();

    this.emit('execution-paused', {
      specId: this._config.specId,
      timestamp: new Date(),
    });
  }

  /**
   * Resume task execution
   */
  public resumeExecution(): void {
    if (!this._isExecuting) {
      throw new TaskExecutionError('No execution in progress', 'NO_EXECUTION_IN_PROGRESS');
    }

    this._isPaused = false;
    this._taskExecutor.resumeExecution();

    this.emit('execution-resumed', {
      specId: this._config.specId,
      timestamp: new Date(),
    });
  }

  /**
   * Stop task execution
   */
  public stopExecution(): void {
    if (!this._isExecuting) {
      throw new TaskExecutionError('No execution in progress', 'NO_EXECUTION_IN_PROGRESS');
    }

    this._isExecuting = false;
    this._taskExecutor.stopExecution();

    this.emit('execution-stopped', {
      specId: this._config.specId,
      timestamp: new Date(),
    });
  }

  /**
   * Get current execution progress
   */
  public getProgress() {
    return this._progressTracker.getProgress();
  }

  /**
   * Get performance metrics
   */
  public getPerformanceMetrics() {
    return this._performanceMonitor.getCurrentMetrics();
  }

  /**
   * Get performance metrics history
   */
  public getPerformanceMetricsHistory(limit: number = 100) {
    return this._performanceMonitor.getMetricsHistory(limit);
  }

  /**
   * Get workflow guidance
   */
  public getWorkflowGuidance() {
    return WorkflowGuidance.getWorkflowGuide(this._config.workflowType as any);
  }

  /**
   * Get error message
   */
  public getErrorMessage(errorCode: ErrorCode) {
    return ErrorMessageProvider.getDetailedMessage(errorCode);
  }

  /**
   * Get recovery checkpoint
   */
  public getLatestCheckpoint() {
    return this._stateRecoveryManager.getLatestCheckpoint();
  }

  /**
   * Recover from checkpoint
   */
  public async recoverFromLatest() {
    return this._stateRecoveryManager.recoverFromLatest();
  }

  /**
   * Get execution state
   */
  public getExecutionState(): ExecutionState | null {
    return this._executionState;
  }

  /**
   * Get task result
   */
  public getTaskResult(taskId: string): TaskResult | undefined {
    return this._taskResults.get(taskId);
  }

  /**
   * Get all task results
   */
  public getAllTaskResults(): TaskResult[] {
    return Array.from(this._taskResults.values());
  }

  /**
   * Calculate execution statistics
   */
  private _calculateStats(): ExecutionStats {
    if (!this._executionState) {
      return {
        totalTasks: 0,
        completedTasks: 0,
        failedTasks: 0,
        skippedTasks: 0,
        totalDuration: 0,
        averageTaskDuration: 0,
        successRate: 0,
      };
    }

    const totalTasks = this._executionState.totalTasks;
    const completedTasks = this._executionState.completedTasks.length;
    const failedTasks = this._executionState.failedTasks.length;
    const skippedTasks = totalTasks - completedTasks - failedTasks;
    const totalDuration = Date.now() - this._startTime;
    const averageTaskDuration = completedTasks > 0 ? totalDuration / completedTasks : 0;
    const successRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    return {
      totalTasks,
      completedTasks,
      failedTasks,
      skippedTasks,
      totalDuration,
      averageTaskDuration,
      successRate,
    };
  }

  /**
   * Check if execution is in progress
   */
  public isExecuting(): boolean {
    return this._isExecuting;
  }

  /**
   * Check if execution is paused
   */
  public isPaused(): boolean {
    return this._isPaused;
  }

  /**
   * Delay helper
   */
  private _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources
   */
  public async cleanup(): Promise<void> {
    if (this._isExecuting) {
      this.stopExecution();
    }

    // Shutdown worker pool
    if (this._workerPool) {
      this._workerPool.shutdown();
      this._workerPool = null;
    }

    // Stop performance monitoring
    this._performanceMonitor.stopMonitoring();

    // Stop automatic checkpointing
    this._stateRecoveryManager.stopAutoCheckpointing();

    // Cleanup network resilience manager
    this._networkResilienceManager.cleanup();

    // Cleanup state recovery manager
    await this._stateRecoveryManager.cleanup();

    this._taskResults.clear();
    this._retryCount.clear();
    this._progressTracker.reset();

    this.emit('engine-cleaned-up', {
      timestamp: new Date(),
    });
  }

  /**
   * Record execution history entry
   */
  private _recordHistoryEntry(
    taskId: string,
    status: 'started' | 'completed' | 'failed',
    duration?: number,
    error?: string
  ): void {
    const entry: ExecutionHistoryEntry = {
      timestamp: new Date(),
      taskId,
      status,
    };

    if (duration !== undefined) {
      entry.duration = duration;
    }

    if (error !== undefined) {
      entry.error = error;
    }

    this._executionHistory.push(entry);

    this.emit('history-entry-recorded', {
      taskId,
      status,
      timestamp: new Date(),
    });
  }

  /**
   * Get execution history
   */
  public getExecutionHistory(): ExecutionHistoryEntry[] {
    return [...this._executionHistory];
  }

  /**
   * Get execution history for a specific task
   */
  public getTaskExecutionHistory(taskId: string): ExecutionHistoryEntry[] {
    return this._executionHistory.filter(entry => entry.taskId === taskId);
  }

  /**
   * Clear execution history
   */
  public clearExecutionHistory(): void {
    this._executionHistory = [];
    this.emit('history-cleared', { timestamp: new Date() });
  }

  /**
   * Save execution history to file
   */
  public async saveExecutionHistory(filePath: string): Promise<void> {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });

      const historyData = {
        specId: this._config.specId,
        workflowType: this._config.workflowType,
        entries: this._executionHistory,
        timestamp: new Date().toISOString(),
      };

      await fs.writeFile(filePath, JSON.stringify(historyData, null, 2), 'utf8');

      this.emit('history-saved', {
        filePath,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new TaskExecutionError(
        'execution-history',
        `Failed to save execution history: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Load execution history from file
   */
  public async loadExecutionHistory(filePath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const historyData = JSON.parse(content);

      this._executionHistory = historyData.entries || [];

      this.emit('history-loaded', {
        filePath,
        entriesCount: this._executionHistory.length,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new TaskExecutionError(
        'execution-history',
        `Failed to load execution history: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
