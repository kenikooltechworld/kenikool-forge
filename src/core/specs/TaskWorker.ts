/**
 * Task Worker - Web Worker for background task execution
 * Executes tasks in a separate thread to prevent UI blocking
 * Implements NFR1: Background thread processing
 */

import { Task, TaskResult, TaskStatus } from './types';

/**
 * Worker message types
 */
export interface WorkerMessage {
  type: 'execute' | 'cancel' | 'pause' | 'resume';
  taskId?: string;
  task?: Task;
  context?: any;
}

/**
 * Worker response types
 */
export interface WorkerResponse {
  type: 'started' | 'progress' | 'completed' | 'failed' | 'cancelled';
  taskId: string;
  result?: TaskResult;
  error?: string;
  progress?: number;
}

/**
 * Task execution context
 */
interface ExecutionContext {
  taskId: string;
  task: Task;
  context: any;
  startTime: number;
  isPaused: boolean;
}

/**
 * Active executions map
 */
const activeExecutions = new Map<string, ExecutionContext>();

/**
 * Handle incoming messages from main thread
 */
self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  const { type, taskId, task, context } = event.data;

  try {
    switch (type) {
      case 'execute':
        if (!taskId || !task) {
          throw new Error('Missing taskId or task in execute message');
        }
        await executeTask(taskId, task, context);
        break;

      case 'cancel':
        if (!taskId) {
          throw new Error('Missing taskId in cancel message');
        }
        cancelTask(taskId);
        break;

      case 'pause':
        if (!taskId) {
          throw new Error('Missing taskId in pause message');
        }
        pauseTask(taskId);
        break;

      case 'resume':
        if (!taskId) {
          throw new Error('Missing taskId in resume message');
        }
        resumeTask(taskId);
        break;

      default:
        throw new Error(`Unknown message type: ${type}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    self.postMessage({
      type: 'failed',
      taskId: taskId || 'unknown',
      error: errorMessage,
    } as WorkerResponse);
  }
};

/**
 * Execute a task in the worker thread
 */
async function executeTask(taskId: string, task: Task, context: any): Promise<void> {
  const startTime = Date.now();

  // Create execution context
  const executionContext: ExecutionContext = {
    taskId,
    task,
    context,
    startTime,
    isPaused: false,
  };

  activeExecutions.set(taskId, executionContext);

  try {
    // Send started message
    self.postMessage({
      type: 'started',
      taskId,
    } as WorkerResponse);

    // Simulate task execution with progress updates
    // In a real implementation, this would delegate to the actual task executor
    const result = await simulateTaskExecution(taskId, task, executionContext);

    // Send completed message
    self.postMessage({
      type: 'completed',
      taskId,
      result,
    } as WorkerResponse);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Send failed message
    self.postMessage({
      type: 'failed',
      taskId,
      error: errorMessage,
    } as WorkerResponse);
  } finally {
    activeExecutions.delete(taskId);
  }
}

/**
 * Simulate task execution with progress updates
 * In production, this would call the actual task implementation
 */
async function simulateTaskExecution(
  taskId: string,
  task: Task,
  context: ExecutionContext
): Promise<TaskResult> {
  // Simulate work with progress updates
  const steps = 10;
  const stepDuration = 100; // 100ms per step

  for (let i = 0; i < steps; i++) {
    // Check if task was cancelled
    if (!activeExecutions.has(taskId)) {
      throw new Error('Task cancelled');
    }

    // Wait if paused
    while (context.isPaused && activeExecutions.has(taskId)) {
      await delay(100);
    }

    // Send progress update
    self.postMessage({
      type: 'progress',
      taskId,
      progress: Math.round(((i + 1) / steps) * 100),
    } as WorkerResponse);

    // Simulate work
    await delay(stepDuration);
  }

  // Return successful result
  return {
    taskId,
    success: true,
    status: TaskStatus.COMPLETED,
    duration: Date.now() - context.startTime,
    output: `Task ${taskId} completed successfully`,
  };
}

/**
 * Cancel a task
 */
function cancelTask(taskId: string): void {
  activeExecutions.delete(taskId);

  self.postMessage({
    type: 'cancelled',
    taskId,
  } as WorkerResponse);
}

/**
 * Pause a task
 */
function pauseTask(taskId: string): void {
  const execution = activeExecutions.get(taskId);
  if (execution) {
    execution.isPaused = true;
  }
}

/**
 * Resume a task
 */
function resumeTask(taskId: string): void {
  const execution = activeExecutions.get(taskId);
  if (execution) {
    execution.isPaused = false;
  }
}

/**
 * Delay helper
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Export for TypeScript
export {};
