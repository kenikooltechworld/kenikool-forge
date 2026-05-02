/**
 * Worker Pool Manager - Manages a pool of Web Workers for task execution
 * Distributes tasks across workers to maximize performance
 * Implements NFR1: Background thread processing with worker pool
 */

import { EventEmitter } from 'events';
import { WorkerMessage, WorkerResponse } from './TaskWorker';
import { Task, TaskResult } from './types';

/**
 * Worker pool configuration
 */
export interface WorkerPoolConfig {
  workerCount?: number;
  maxQueueSize?: number;
  taskTimeoutMs?: number;
}

/**
 * Worker instance
 */
interface WorkerInstance {
  id: number;
  worker: Worker;
  isAvailable: boolean;
  currentTaskId?: string;
  tasksCompleted: number;
  totalDuration: number;
}

/**
 * Queued task
 */
interface QueuedTask {
  taskId: string;
  task: Task;
  context: any;
  resolve: (result: TaskResult) => void;
  reject: (error: Error) => void;
  timeout?: NodeJS.Timeout;
}

/**
 * Worker Pool Manager
 */
export class WorkerPool extends EventEmitter {
  private _workers: WorkerInstance[] = [];
  private _taskQueue: QueuedTask[] = [];
  private _activeTasksMap: Map<string, QueuedTask> = new Map();
  private _config: Required<WorkerPoolConfig>;
  private _isShutdown: boolean = false;
  private _workerScript: string;

  constructor(workerScript: string, config: WorkerPoolConfig = {}) {
    super();

    this._workerScript = workerScript;
    this._config = {
      workerCount: navigator.hardwareConcurrency || 4,
      maxQueueSize: 1000,
      taskTimeoutMs: 300000, // 5 minutes
      ...config,
    };

    this._initializeWorkers();
  }

  /**
   * Initialize worker pool
   */
  private _initializeWorkers(): void {
    for (let i = 0; i < this._config.workerCount; i++) {
      this._createWorker(i);
    }

    this.emit('pool-initialized', {
      workerCount: this._config.workerCount,
      timestamp: new Date(),
    });
  }

  /**
   * Create a single worker
   */
  private _createWorker(id: number): void {
    try {
      const worker = new Worker(this._workerScript, { type: 'module' });

      const workerInstance: WorkerInstance = {
        id,
        worker,
        isAvailable: true,
        tasksCompleted: 0,
        totalDuration: 0,
      };

      // Set up message handler
      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        this._handleWorkerMessage(workerInstance, event.data);
      };

      // Set up error handler
      worker.onerror = (error: ErrorEvent) => {
        this._handleWorkerError(workerInstance, error);
      };

      this._workers.push(workerInstance);

      this.emit('worker-created', {
        workerId: id,
        timestamp: new Date(),
      });
    } catch (error) {
      this.emit('worker-creation-failed', {
        workerId: id,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });
    }
  }

  /**
   * Execute a task using the worker pool
   */
  public async executeTask(taskId: string, task: Task, context: any): Promise<TaskResult> {
    if (this._isShutdown) {
      throw new Error('Worker pool is shut down');
    }

    if (this._taskQueue.length >= this._config.maxQueueSize) {
      throw new Error('Task queue is full');
    }

    return new Promise((resolve, reject) => {
      const queuedTask: QueuedTask = {
        taskId,
        task,
        context,
        resolve,
        reject,
      };

      // Store in active tasks map
      this._activeTasksMap.set(taskId, queuedTask);

      // Set timeout for task
      queuedTask.timeout = setTimeout(() => {
        this._activeTasksMap.delete(taskId);
        reject(new Error(`Task ${taskId} timed out after ${this._config.taskTimeoutMs}ms`));
      }, this._config.taskTimeoutMs);

      // Try to execute immediately or queue
      this._tryExecuteTask(queuedTask);
    });
  }

  /**
   * Try to execute a task or queue it
   */
  private _tryExecuteTask(queuedTask: QueuedTask): void {
    // Find available worker
    const availableWorker = this._workers.find(w => w.isAvailable);

    if (availableWorker) {
      this._assignTaskToWorker(availableWorker, queuedTask);
    } else {
      // Queue the task
      this._taskQueue.push(queuedTask);

      this.emit('task-queued', {
        taskId: queuedTask.taskId,
        queueSize: this._taskQueue.length,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Assign a task to a worker
   */
  private _assignTaskToWorker(worker: WorkerInstance, queuedTask: QueuedTask): void {
    worker.isAvailable = false;
    worker.currentTaskId = queuedTask.taskId;

    const message: WorkerMessage = {
      type: 'execute',
      taskId: queuedTask.taskId,
      task: queuedTask.task,
      context: queuedTask.context,
    };

    worker.worker.postMessage(message);

    this.emit('task-assigned', {
      taskId: queuedTask.taskId,
      workerId: worker.id,
      timestamp: new Date(),
    });
  }

  /**
   * Handle worker message
   */
  private _handleWorkerMessage(worker: WorkerInstance, response: WorkerResponse): void {
    const queuedTask = this._activeTasksMap.get(response.taskId);

    if (!queuedTask) {
      console.warn(`Received message for unknown task: ${response.taskId}`);
      return;
    }

    switch (response.type) {
      case 'started':
        this.emit('task-started', {
          taskId: response.taskId,
          workerId: worker.id,
          timestamp: new Date(),
        });
        break;

      case 'progress':
        this.emit('task-progress', {
          taskId: response.taskId,
          progress: response.progress,
          timestamp: new Date(),
        });
        break;

      case 'completed':
        this._completeTask(worker, queuedTask, response.result!);
        break;

      case 'failed':
        this._failTask(worker, queuedTask, new Error(response.error || 'Task failed'));
        break;

      case 'cancelled':
        this._cancelTask(worker, queuedTask);
        break;
    }
  }

  /**
   * Complete a task
   */
  private _completeTask(worker: WorkerInstance, queuedTask: QueuedTask, result: TaskResult): void {
    // Clear timeout
    if (queuedTask.timeout) {
      clearTimeout(queuedTask.timeout);
    }

    // Update worker stats
    worker.tasksCompleted++;
    worker.totalDuration += result.duration || 0;

    // Remove from active tasks
    this._activeTasksMap.delete(queuedTask.taskId);

    // Resolve promise
    queuedTask.resolve(result);

    this.emit('task-completed', {
      taskId: queuedTask.taskId,
      workerId: worker.id,
      duration: result.duration,
      timestamp: new Date(),
    });

    // Process next queued task
    this._processNextQueuedTask(worker);
  }

  /**
   * Fail a task
   */
  private _failTask(worker: WorkerInstance, queuedTask: QueuedTask, error: Error): void {
    // Clear timeout
    if (queuedTask.timeout) {
      clearTimeout(queuedTask.timeout);
    }

    // Remove from active tasks
    this._activeTasksMap.delete(queuedTask.taskId);

    // Reject promise
    queuedTask.reject(error);

    this.emit('task-failed', {
      taskId: queuedTask.taskId,
      workerId: worker.id,
      error: error.message,
      timestamp: new Date(),
    });

    // Process next queued task
    this._processNextQueuedTask(worker);
  }

  /**
   * Cancel a task
   */
  private _cancelTask(worker: WorkerInstance, queuedTask: QueuedTask): void {
    // Clear timeout
    if (queuedTask.timeout) {
      clearTimeout(queuedTask.timeout);
    }

    // Remove from active tasks
    this._activeTasksMap.delete(queuedTask.taskId);

    // Reject promise
    queuedTask.reject(new Error('Task cancelled'));

    this.emit('task-cancelled', {
      taskId: queuedTask.taskId,
      workerId: worker.id,
      timestamp: new Date(),
    });

    // Process next queued task
    this._processNextQueuedTask(worker);
  }

  /**
   * Process next queued task
   */
  private _processNextQueuedTask(worker: WorkerInstance): void {
    worker.isAvailable = true;
    worker.currentTaskId = undefined;

    if (this._taskQueue.length > 0) {
      const nextTask = this._taskQueue.shift();
      if (nextTask) {
        this._assignTaskToWorker(worker, nextTask);
      }
    }
  }

  /**
   * Handle worker error
   */
  private _handleWorkerError(worker: WorkerInstance, error: ErrorEvent): void {
    console.error(`Worker ${worker.id} error:`, error);

    // Fail current task if any
    if (worker.currentTaskId) {
      const queuedTask = this._activeTasksMap.get(worker.currentTaskId);
      if (queuedTask) {
        this._failTask(worker, queuedTask, new Error(error.message || 'Worker error'));
      }
    }

    // Recreate worker
    this._recreateWorker(worker);
  }

  /**
   * Recreate a failed worker
   */
  private _recreateWorker(worker: WorkerInstance): void {
    // Terminate old worker
    worker.worker.terminate();

    // Remove from workers array
    const index = this._workers.indexOf(worker);
    if (index > -1) {
      this._workers.splice(index, 1);
    }

    // Create new worker
    this._createWorker(worker.id);

    this.emit('worker-recreated', {
      workerId: worker.id,
      timestamp: new Date(),
    });
  }

  /**
   * Cancel a task
   */
  public cancelTask(taskId: string): void {
    const queuedTask = this._activeTasksMap.get(taskId);
    if (!queuedTask) {
      return;
    }

    // Find worker executing this task
    const worker = this._workers.find(w => w.currentTaskId === taskId);
    if (worker) {
      worker.worker.postMessage({
        type: 'cancel',
        taskId,
      } as WorkerMessage);
    }
  }

  /**
   * Pause a task
   */
  public pauseTask(taskId: string): void {
    const worker = this._workers.find(w => w.currentTaskId === taskId);
    if (worker) {
      worker.worker.postMessage({
        type: 'pause',
        taskId,
      } as WorkerMessage);
    }
  }

  /**
   * Resume a task
   */
  public resumeTask(taskId: string): void {
    const worker = this._workers.find(w => w.currentTaskId === taskId);
    if (worker) {
      worker.worker.postMessage({
        type: 'resume',
        taskId,
      } as WorkerMessage);
    }
  }

  /**
   * Get pool statistics
   */
  public getStats() {
    const totalTasksCompleted = this._workers.reduce((sum, w) => sum + w.tasksCompleted, 0);
    const totalDuration = this._workers.reduce((sum, w) => sum + w.totalDuration, 0);
    const averageTaskDuration = totalTasksCompleted > 0 ? totalDuration / totalTasksCompleted : 0;

    return {
      workerCount: this._workers.length,
      availableWorkers: this._workers.filter(w => w.isAvailable).length,
      queueSize: this._taskQueue.length,
      activeTasksCount: this._activeTasksMap.size,
      totalTasksCompleted,
      averageTaskDuration,
      workerStats: this._workers.map(w => ({
        workerId: w.id,
        isAvailable: w.isAvailable,
        tasksCompleted: w.tasksCompleted,
        averageDuration: w.tasksCompleted > 0 ? w.totalDuration / w.tasksCompleted : 0,
      })),
    };
  }

  /**
   * Shutdown the worker pool
   */
  public shutdown(): void {
    if (this._isShutdown) {
      return;
    }

    this._isShutdown = true;

    // Terminate all workers
    this._workers.forEach(worker => {
      worker.worker.terminate();
    });

    // Clear queues
    this._taskQueue = [];
    this._activeTasksMap.clear();

    // Reject all pending tasks
    this._activeTasksMap.forEach(task => {
      if (task.timeout) {
        clearTimeout(task.timeout);
      }
      task.reject(new Error('Worker pool shut down'));
    });

    this.emit('pool-shutdown', {
      timestamp: new Date(),
    });
  }

  /**
   * Check if pool is shutdown
   */
  public isShutdown(): boolean {
    return this._isShutdown;
  }
}
