/**
 * Task Executor - Parses and executes tasks from tasks.md
 * Handles task parsing, execution, status tracking, and rollback
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import { InvalidSpecFormatError, TaskExecutionError } from './errors';
import {
  ExecutionResult,
  ExecutionState,
  ExecutionStatus,
  Task,
  TaskResult,
  TaskStatus,
} from './types';

/**
 * Task Executor for parsing and executing tasks from tasks.md
 */
export class TaskExecutor extends EventEmitter {
  private _tasksPath: string;
  private _executionState: ExecutionState | null = null;
  private _taskResults: Map<string, TaskResult> = new Map();
  private _taskArtifacts: Map<string, string[]> = new Map(); // Track artifacts created by each task

  constructor(tasksPath: string) {
    super();
    this._tasksPath = tasksPath;
  }

  /**
   * Parse tasks.md file and extract task list
   */
  public async parseTasksFile(): Promise<Task[]> {
    try {
      const content = await fs.readFile(this._tasksPath, 'utf8');
      return this._parseTasksContent(content);
    } catch (error) {
      throw new InvalidSpecFormatError(
        this._tasksPath,
        `Failed to parse tasks file: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Parse tasks content from markdown
   */
  private _parseTasksContent(content: string): Task[] {
    const tasks: Task[] = [];
    const lines = content.split('\n');
    const taskStack: Task[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Match task format: - [ ] 1.2 Task description or - [x] 1.2 Task description
      const taskMatch = line.match(/^(-\s*\[([ x-])\](\*)?)\s+(\d+(?:\.\d+)*)\s+(.+)$/);

      if (taskMatch) {
        const [, , status, isOptional, id, description] = taskMatch;

        const task: Task = {
          id,
          description,
          status: this._parseTaskStatus(status),
          dependencies: this._extractDependencies(id),
          subtasks: [],
          isOptional: !!isOptional,
          createdAt: new Date(),
        };

        // Determine nesting level
        const indentLevel = this._getIndentLevel(line);

        // Add to appropriate parent or root
        if (indentLevel === 0) {
          tasks.push(task);
          taskStack.length = 0;
          taskStack.push(task);
        } else {
          // Find parent task
          while (taskStack.length > indentLevel) {
            taskStack.pop();
          }

          if (taskStack.length > 0) {
            const parent = taskStack[taskStack.length - 1];
            parent.subtasks.push(task);
            taskStack.push(task);
          }
        }
      }
    }

    return tasks;
  }

  /**
   * Parse task status from checkbox
   */
  private _parseTaskStatus(status: string): TaskStatus {
    switch (status) {
      case ' ':
        return TaskStatus.NOT_STARTED;
      case 'x':
        return TaskStatus.COMPLETED;
      case '-':
        return TaskStatus.IN_PROGRESS;
      default:
        return TaskStatus.NOT_STARTED;
    }
  }

  /**
   * Get indent level of a line
   */
  private _getIndentLevel(line: string): number {
    const match = line.match(/^(\s*)-/);
    if (!match) return 0;
    return Math.floor(match[1].length / 2);
  }

  /**
   * Extract dependencies from task ID
   */
  private _extractDependencies(taskId: string): string[] {
    // Task dependencies are implicit based on numbering
    // e.g., task 2.1 depends on task 2, task 2 depends on task 1
    const parts = taskId.split('.');
    const dependencies: string[] = [];

    if (parts.length > 1) {
      // Subtask depends on parent task
      dependencies.push(parts.slice(0, -1).join('.'));
    }

    return dependencies;
  }

  /**
   * Build task dependency graph
   */
  public buildDependencyGraph(tasks: Task[]): Map<string, string[]> {
    const graph = new Map<string, string[]>();

    const traverse = (task: Task) => {
      graph.set(task.id, task.dependencies);

      for (const subtask of task.subtasks) {
        traverse(subtask);
      }
    };

    for (const task of tasks) {
      traverse(task);
    }

    return graph;
  }

  /**
   * Get execution order respecting dependencies
   */
  public getExecutionOrder(tasks: Task[]): Task[] {
    const ordered: Task[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (task: Task) => {
      if (visited.has(task.id)) return;
      if (visiting.has(task.id)) {
        throw new TaskExecutionError(task.id, 'Circular dependency detected in task graph');
      }

      visiting.add(task.id);

      // Visit dependencies first
      for (const depId of task.dependencies) {
        const depTask = this._findTaskById(tasks, depId);
        if (depTask) {
          visit(depTask);
        }
      }

      visiting.delete(task.id);
      visited.add(task.id);
      ordered.push(task);

      // Visit subtasks
      for (const subtask of task.subtasks) {
        visit(subtask);
      }
    };

    for (const task of tasks) {
      visit(task);
    }

    return ordered;
  }

  /**
   * Find task by ID
   */
  private _findTaskById(tasks: Task[], id: string): Task | undefined {
    for (const task of tasks) {
      if (task.id === id) return task;

      const found = this._findTaskById(task.subtasks, id);
      if (found) return found;
    }

    return undefined;
  }

  /**
   * Validate task format
   */
  public validateTasks(tasks: Task[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const validate = (task: Task, parentId?: string) => {
      // Check task ID format
      if (!task.id.match(/^\d+(?:\.\d+)*$/)) {
        errors.push(`Invalid task ID format: ${task.id}`);
      }

      // Check task description
      if (!task.description || task.description.trim().length === 0) {
        errors.push(`Task ${task.id} has empty description`);
      }

      // Validate subtasks
      for (const subtask of task.subtasks) {
        validate(subtask, task.id);
      }
    };

    for (const task of tasks) {
      validate(task);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Initialize execution state
   */
  public initializeExecution(specId: string, tasks: Task[]): ExecutionState {
    this._executionState = {
      specId,
      status: ExecutionStatus.IDLE,
      currentTask: null,
      completedTasks: [],
      failedTasks: [],
      startTime: new Date(),
      totalTasks: this._countTasks(tasks),
      completionPercentage: 0,
    };

    return this._executionState;
  }

  /**
   * Count total tasks (including subtasks)
   */
  private _countTasks(tasks: Task[]): number {
    let count = 0;

    const traverse = (task: Task) => {
      count++;
      for (const subtask of task.subtasks) {
        traverse(subtask);
      }
    };

    for (const task of tasks) {
      traverse(task);
    }

    return count;
  }

  /**
   * Update task status
   */
  public async updateTaskStatus(
    taskId: string,
    status: TaskStatus,
    tasksPath?: string
  ): Promise<void> {
    try {
      const filePath = tasksPath || this._tasksPath;
      let content = await fs.readFile(filePath, 'utf8');

      // Replace task status in content
      const statusChar = this._statusToChar(status);
      const pattern = new RegExp(
        `(^|\\n)(-\\s*)\\[([ x-])\\](\\*)?\\s+(${taskId.replace(/\./g, '\\.')})\\s+`,
        'gm'
      );

      content = content.replace(pattern, `$1$2[${statusChar}]$4 $5 `);

      await fs.writeFile(filePath, content, 'utf8');

      this.emit('task-status-updated', { taskId, status, timestamp: new Date() });
    } catch (error) {
      throw new TaskExecutionError(
        taskId,
        `Failed to update task status: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Convert status to checkbox character
   */
  private _statusToChar(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.NOT_STARTED:
        return ' ';
      case TaskStatus.COMPLETED:
        return 'x';
      case TaskStatus.IN_PROGRESS:
        return '-';
      case TaskStatus.QUEUED:
        return '~';
      default:
        return ' ';
    }
  }

  /**
   * Record task result
   */
  public recordTaskResult(result: TaskResult): void {
    this._taskResults.set(result.taskId, result);

    if (this._executionState) {
      if (result.success) {
        this._executionState.completedTasks.push({
          id: result.taskId,
          description: '',
          status: TaskStatus.COMPLETED,
          dependencies: [],
          subtasks: [],
          createdAt: new Date(),
        });
      } else {
        this._executionState.failedTasks.push({
          id: result.taskId,
          description: '',
          status: TaskStatus.FAILED,
          dependencies: [],
          subtasks: [],
          createdAt: new Date(),
          error: result.error,
        });
      }

      // Update completion percentage
      const completed = this._executionState.completedTasks.length;
      this._executionState.completionPercentage = Math.round(
        (completed / this._executionState.totalTasks) * 100
      );
    }

    this.emit('task-result-recorded', result);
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
   * Pause execution
   */
  public pauseExecution(): void {
    if (this._executionState) {
      this._executionState.status = ExecutionStatus.PAUSED;
      this._executionState.pausedAt = new Date();
      this.emit('execution-paused', { timestamp: new Date() });
    }
  }

  /**
   * Resume execution
   */
  public resumeExecution(): void {
    if (this._executionState) {
      this._executionState.status = ExecutionStatus.RUNNING;
      this._executionState.resumedAt = new Date();
      this.emit('execution-resumed', { timestamp: new Date() });
    }
  }

  /**
   * Stop execution
   */
  public stopExecution(): void {
    if (this._executionState) {
      this._executionState.status = ExecutionStatus.STOPPED;
      this._executionState.endTime = new Date();
      this.emit('execution-stopped', { timestamp: new Date() });
    }
  }

  /**
   * Complete execution
   */
  public completeExecution(): ExecutionResult {
    if (!this._executionState) {
      throw new TaskExecutionError('execution', 'No execution state available');
    }

    this._executionState.status = ExecutionStatus.COMPLETED;
    this._executionState.endTime = new Date();

    const results = this.getAllTaskResults();
    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    const executionResult: ExecutionResult = {
      success: failureCount === 0,
      completedTasks: successCount,
      failedTasks: failureCount,
      skippedTasks: 0,
      duration: this._executionState.endTime.getTime() - this._executionState.startTime.getTime(),
      errors: results
        .filter(r => r.error)
        .map(r => ({
          taskId: r.taskId,
          code: r.error?.code || 'UNKNOWN',
          message: r.error?.message || 'Unknown error',
          timestamp: r.error?.timestamp || new Date(),
        })),
      results,
    };

    this.emit('execution-completed', executionResult);

    return executionResult;
  }

  /**
   * Rollback task
   */
  public async rollbackTask(taskId: string, tasksPath?: string): Promise<void> {
    try {
      // Reset task status to NOT_STARTED
      await this.updateTaskStatus(taskId, TaskStatus.NOT_STARTED, tasksPath);

      // Remove task result
      this._taskResults.delete(taskId);

      // Clean up artifacts created by this task
      await this._cleanupArtifacts(taskId);

      // Update execution state
      if (this._executionState) {
        this._executionState.completedTasks = this._executionState.completedTasks.filter(
          t => t.id !== taskId
        );
        this._executionState.failedTasks = this._executionState.failedTasks.filter(
          t => t.id !== taskId
        );
      }

      this.emit('task-rolled-back', { taskId, timestamp: new Date() });
    } catch (error) {
      throw new TaskExecutionError(
        taskId,
        `Failed to rollback task: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Track artifact created by a task
   */
  public trackArtifact(taskId: string, artifactPath: string): void {
    if (!this._taskArtifacts.has(taskId)) {
      this._taskArtifacts.set(taskId, []);
    }

    const artifacts = this._taskArtifacts.get(taskId)!;
    if (!artifacts.includes(artifactPath)) {
      artifacts.push(artifactPath);
    }

    this.emit('artifact-tracked', { taskId, artifactPath, timestamp: new Date() });
  }

  /**
   * Get artifacts created by a task
   */
  public getTaskArtifacts(taskId: string): string[] {
    return this._taskArtifacts.get(taskId) || [];
  }

  /**
   * Clean up artifacts created by a task
   */
  private async _cleanupArtifacts(taskId: string): Promise<void> {
    const artifacts = this._taskArtifacts.get(taskId) || [];

    for (const artifactPath of artifacts) {
      try {
        await fs.unlink(artifactPath);
        this.emit('artifact-cleaned', { taskId, artifactPath, timestamp: new Date() });
      } catch (error) {
        // Log but don't fail if artifact cleanup fails
        console.warn(`Failed to clean up artifact ${artifactPath}:`, error);
      }
    }

    this._taskArtifacts.delete(taskId);
  }
}
