/**
 * Progress Tracker - Tracks execution progress and provides real-time updates
 * Manages progress state, completion percentage, and time estimates
 */

import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';
import { ExecutionState, ProgressUpdate } from './types';

/**
 * Progress Tracker for monitoring execution progress
 */
export class ProgressTracker extends EventEmitter {
  private _executionState: ExecutionState | null = null;
  private _startTime: number = 0;
  private _taskStartTimes: Map<string, number> = new Map();
  private _taskDurations: Map<string, number> = new Map();
  private _progressHistory: ProgressUpdate[] = [];

  constructor() {
    super();
  }

  /**
   * Initialize progress tracking
   */
  public initialize(executionState: ExecutionState): void {
    this._executionState = executionState;
    this._startTime = Date.now();
    this._taskStartTimes.clear();
    this._taskDurations.clear();
    this._progressHistory = [];

    this.emit('progress-initialized', {
      totalTasks: executionState.totalTasks,
      timestamp: new Date(),
    });
  }

  /**
   * Start tracking a task
   */
  public startTask(taskId: string): void {
    if (!this._executionState) {
      throw new Error('Progress tracker not initialized');
    }

    this._taskStartTimes.set(taskId, Date.now());
    this._executionState.currentTask = {
      id: taskId,
      description: '',
      status: 'in_progress' as any,
      dependencies: [],
      subtasks: [],
      createdAt: new Date(),
    };

    this.emit('task-started', {
      taskId,
      timestamp: new Date(),
    });
  }

  /**
   * Complete a task
   */
  public completeTask(taskId: string): void {
    if (!this._executionState) {
      throw new Error('Progress tracker not initialized');
    }

    const startTime = this._taskStartTimes.get(taskId);
    if (startTime) {
      const duration = Date.now() - startTime;
      this._taskDurations.set(taskId, duration);
      this._taskStartTimes.delete(taskId);
    }

    this._updateProgress();

    this.emit('task-completed', {
      taskId,
      duration: this._taskDurations.get(taskId),
      timestamp: new Date(),
    });
  }

  /**
   * Fail a task
   */
  public failTask(taskId: string, error: Error): void {
    if (!this._executionState) {
      throw new Error('Progress tracker not initialized');
    }

    const startTime = this._taskStartTimes.get(taskId);
    if (startTime) {
      const duration = Date.now() - startTime;
      this._taskDurations.set(taskId, duration);
      this._taskStartTimes.delete(taskId);
    }

    this._updateProgress();

    this.emit('task-failed', {
      taskId,
      error: error.message,
      duration: this._taskDurations.get(taskId),
      timestamp: new Date(),
    });
  }

  /**
   * Update progress
   */
  private _updateProgress(): void {
    if (!this._executionState) return;

    const completed = this._executionState.completedTasks.length;
    const total = this._executionState.totalTasks;
    const percentage = Math.round((completed / total) * 100);

    this._executionState.completionPercentage = percentage;

    const estimatedTimeRemaining = this._estimateTimeRemaining(completed, total);

    const update: ProgressUpdate = {
      specId: this._executionState.specId,
      currentTaskId: this._executionState.currentTask?.id || '',
      completedCount: completed,
      totalCount: total,
      percentage,
      estimatedTimeRemaining,
      timestamp: new Date(),
    };

    this._progressHistory.push(update);

    this.emit('progress-updated', update);
  }

  /**
   * Estimate remaining time
   */
  private _estimateTimeRemaining(completed: number, total: number): number {
    if (completed === 0) {
      return 0;
    }

    const elapsedTime = Date.now() - this._startTime;
    const averageTimePerTask = elapsedTime / completed;
    const remainingTasks = total - completed;

    return Math.round(averageTimePerTask * remainingTasks);
  }

  /**
   * Get current progress
   */
  public getProgress(): ProgressUpdate | null {
    if (!this._executionState) return null;

    const completed = this._executionState.completedTasks.length;
    const total = this._executionState.totalTasks;
    const percentage = this._executionState.completionPercentage;
    const estimatedTimeRemaining = this._estimateTimeRemaining(completed, total);

    return {
      specId: this._executionState.specId,
      currentTaskId: this._executionState.currentTask?.id || '',
      completedCount: completed,
      totalCount: total,
      percentage,
      estimatedTimeRemaining,
      timestamp: new Date(),
    };
  }

  /**
   * Get progress history
   */
  public getProgressHistory(): ProgressUpdate[] {
    return [...this._progressHistory];
  }

  /**
   * Get task duration
   */
  public getTaskDuration(taskId: string): number | undefined {
    return this._taskDurations.get(taskId);
  }

  /**
   * Get average task duration
   */
  public getAverageTaskDuration(): number {
    if (this._taskDurations.size === 0) return 0;

    const total = Array.from(this._taskDurations.values()).reduce((a, b) => a + b, 0);
    return Math.round(total / this._taskDurations.size);
  }

  /**
   * Get total elapsed time
   */
  public getTotalElapsedTime(): number {
    return Date.now() - this._startTime;
  }

  /**
   * Get execution state
   */
  public getExecutionState(): ExecutionState | null {
    return this._executionState;
  }

  /**
   * Persist progress to file
   */
  public async persistProgress(filePath: string): Promise<void> {
    if (!this._executionState) {
      throw new Error('Progress tracker not initialized');
    }

    try {
      // Ensure directory exists
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });

      const progressData = {
        executionState: this._executionState,
        taskDurations: Object.fromEntries(this._taskDurations),
        progressHistory: this._progressHistory,
        totalElapsedTime: this.getTotalElapsedTime(),
        averageTaskDuration: this.getAverageTaskDuration(),
        timestamp: new Date().toISOString(),
      };

      await fs.writeFile(filePath, JSON.stringify(progressData, null, 2), 'utf8');

      this.emit('progress-persisted', {
        filePath,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new Error(
        `Failed to persist progress: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Load progress from file
   */
  public async loadProgress(filePath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const progressData = JSON.parse(content);

      // Restore execution state
      this._executionState = progressData.executionState;

      // Restore task durations
      this._taskDurations = new Map(
        Object.entries(progressData.taskDurations as Record<string, number>)
      );

      // Restore progress history
      this._progressHistory = progressData.progressHistory || [];

      // Restore start time based on elapsed time
      this._startTime = Date.now() - (progressData.totalElapsedTime || 0);

      this.emit('progress-loaded', {
        filePath,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new Error(
        `Failed to load progress: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Reset progress
   */
  public reset(): void {
    this._executionState = null;
    this._startTime = 0;
    this._taskStartTimes.clear();
    this._taskDurations.clear();
    this._progressHistory = [];

    this.emit('progress-reset', {
      timestamp: new Date(),
    });
  }
}
