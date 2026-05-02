/**
 * Error Recovery Manager - Handles errors and implements recovery strategies
 * Provides comprehensive error handling and recovery for spec execution system
 */

import { EventEmitter } from 'events';
import {
  AgentTimeoutError,
  ContextAnalysisError,
  FileOperationError,
  InvalidSpecFormatError,
  PhaseValidationError,
  PropertyTestError,
  SpecExecutionError,
  TaskExecutionError,
  VersionConflictError,
} from './errors';
import { ErrorCode, ExecutionError } from './types';

/**
 * Recovery action types
 */
export enum RecoveryAction {
  RETRY = 'retry',
  SKIP = 'skip',
  ABORT = 'abort',
  ROLLBACK = 'rollback',
  MANUAL_INTERVENTION = 'manual_intervention',
  RESTART_AGENT = 'restart_agent',
  RESOLVE_CONFLICT = 'resolve_conflict',
}

/**
 * Recovery strategy configuration
 */
export interface RecoveryStrategy {
  action: RecoveryAction;
  maxRetries?: number;
  retryDelayMs?: number;
  fallbackAction?: RecoveryAction;
  requiresUserConfirmation?: boolean;
}

/**
 * Recovery result
 */
export interface RecoveryResult {
  success: boolean;
  action: RecoveryAction;
  retriesAttempted: number;
  error?: Error;
  message: string;
}

/**
 * Error Recovery Manager for handling errors and implementing recovery strategies
 */
export class ErrorRecoveryManager extends EventEmitter {
  private _retryCount: Map<string, number>;
  private _errorLog: ExecutionError[];
  private _maxRetries: number;
  private _retryDelayMs: number;

  constructor(maxRetries: number = 3, retryDelayMs: number = 1000) {
    super();
    this._retryCount = new Map();
    this._errorLog = [];
    this._maxRetries = maxRetries;
    this._retryDelayMs = retryDelayMs;
  }

  /**
   * Handle error and determine recovery strategy
   *
   * Requirements: NFR2 - Reliability
   *
   * Analyzes error and returns appropriate recovery action
   */
  public async handleError(
    error: Error,
    context?: Record<string, unknown>
  ): Promise<RecoveryResult> {
    // Log error
    this._logError(error, context);

    // Emit error event
    this.emit('error-occurred', {
      error,
      context,
      timestamp: new Date(),
    });

    // Determine recovery strategy
    const strategy = this._determineRecoveryStrategy(error);

    // Execute recovery action
    const result = await this._executeRecoveryAction(error, strategy, context);

    // Emit recovery event
    this.emit('recovery-attempted', {
      error,
      strategy,
      result,
      timestamp: new Date(),
    });

    return result;
  }

  /**
   * Retry task execution
   *
   * Requirements: NFR2 - Error recovery strategies
   */
  public async retryTask(taskId: string, executor: () => Promise<void>): Promise<RecoveryResult> {
    const retryKey = `task-${taskId}`;
    const currentRetries = this._retryCount.get(retryKey) || 0;

    if (currentRetries >= this._maxRetries) {
      return {
        success: false,
        action: RecoveryAction.ABORT,
        retriesAttempted: currentRetries,
        message: `Maximum retries (${this._maxRetries}) exceeded for task ${taskId}`,
      };
    }

    try {
      // Increment retry count
      this._retryCount.set(retryKey, currentRetries + 1);

      // Wait before retry (exponential backoff)
      const delay = this._retryDelayMs * Math.pow(2, currentRetries);
      await this._delay(delay);

      // Execute task
      await executor();

      // Reset retry count on success
      this._retryCount.delete(retryKey);

      return {
        success: true,
        action: RecoveryAction.RETRY,
        retriesAttempted: currentRetries + 1,
        message: `Task ${taskId} succeeded after ${currentRetries + 1} retries`,
      };
    } catch (error) {
      return {
        success: false,
        action: RecoveryAction.RETRY,
        retriesAttempted: currentRetries + 1,
        error: error instanceof Error ? error : new Error(String(error)),
        message: `Task ${taskId} failed after ${currentRetries + 1} retries`,
      };
    }
  }

  /**
   * Restart agent
   *
   * Requirements: NFR2 - Agent restart logic
   */
  public async restartAgent(
    agentId: string,
    restartFn: () => Promise<void>
  ): Promise<RecoveryResult> {
    try {
      this.emit('agent-restarting', {
        agentId,
        timestamp: new Date(),
      });

      await restartFn();

      this.emit('agent-restarted', {
        agentId,
        timestamp: new Date(),
      });

      return {
        success: true,
        action: RecoveryAction.RESTART_AGENT,
        retriesAttempted: 0,
        message: `Agent ${agentId} restarted successfully`,
      };
    } catch (error) {
      return {
        success: false,
        action: RecoveryAction.RESTART_AGENT,
        retriesAttempted: 0,
        error: error instanceof Error ? error : new Error(String(error)),
        message: `Failed to restart agent ${agentId}`,
      };
    }
  }

  /**
   * Resolve version conflict
   *
   * Requirements: NFR2 - Version conflict resolution
   */
  public async resolveVersionConflict(
    filePath: string,
    resolveFn: () => Promise<void>
  ): Promise<RecoveryResult> {
    try {
      this.emit('conflict-resolving', {
        filePath,
        timestamp: new Date(),
      });

      await resolveFn();

      this.emit('conflict-resolved', {
        filePath,
        timestamp: new Date(),
      });

      return {
        success: true,
        action: RecoveryAction.RESOLVE_CONFLICT,
        retriesAttempted: 0,
        message: `Version conflict resolved for ${filePath}`,
      };
    } catch (error) {
      return {
        success: false,
        action: RecoveryAction.RESOLVE_CONFLICT,
        retriesAttempted: 0,
        error: error instanceof Error ? error : new Error(String(error)),
        message: `Failed to resolve version conflict for ${filePath}`,
      };
    }
  }

  /**
   * Recover execution state
   *
   * Requirements: NFR2 - State recovery
   */
  public async recoverState(
    stateId: string,
    recoverFn: () => Promise<void>
  ): Promise<RecoveryResult> {
    try {
      this.emit('state-recovering', {
        stateId,
        timestamp: new Date(),
      });

      await recoverFn();

      this.emit('state-recovered', {
        stateId,
        timestamp: new Date(),
      });

      return {
        success: true,
        action: RecoveryAction.ROLLBACK,
        retriesAttempted: 0,
        message: `State ${stateId} recovered successfully`,
      };
    } catch (error) {
      return {
        success: false,
        action: RecoveryAction.ROLLBACK,
        retriesAttempted: 0,
        error: error instanceof Error ? error : new Error(String(error)),
        message: `Failed to recover state ${stateId}`,
      };
    }
  }

  /**
   * Get error log
   */
  public getErrorLog(): ExecutionError[] {
    return [...this._errorLog];
  }

  /**
   * Clear error log
   */
  public clearErrorLog(): void {
    this._errorLog = [];
    this._retryCount.clear();
  }

  /**
   * Get retry count for a specific key
   */
  public getRetryCount(key: string): number {
    return this._retryCount.get(key) || 0;
  }

  /**
   * Determine recovery strategy based on error type
   */
  private _determineRecoveryStrategy(error: Error): RecoveryStrategy {
    if (error instanceof TaskExecutionError) {
      return {
        action: RecoveryAction.RETRY,
        maxRetries: this._maxRetries,
        retryDelayMs: this._retryDelayMs,
        fallbackAction: RecoveryAction.SKIP,
      };
    }

    if (error instanceof AgentTimeoutError) {
      return {
        action: RecoveryAction.RESTART_AGENT,
        maxRetries: 2,
        retryDelayMs: 2000,
        fallbackAction: RecoveryAction.ABORT,
      };
    }

    if (error instanceof VersionConflictError) {
      return {
        action: RecoveryAction.RESOLVE_CONFLICT,
        requiresUserConfirmation: true,
        fallbackAction: RecoveryAction.ABORT,
      };
    }

    if (error instanceof PhaseValidationError) {
      return {
        action: RecoveryAction.ROLLBACK,
        requiresUserConfirmation: true,
        fallbackAction: RecoveryAction.ABORT,
      };
    }

    if (error instanceof FileOperationError) {
      return {
        action: RecoveryAction.RETRY,
        maxRetries: 2,
        retryDelayMs: 500,
        fallbackAction: RecoveryAction.ABORT,
      };
    }

    if (error instanceof InvalidSpecFormatError) {
      return {
        action: RecoveryAction.MANUAL_INTERVENTION,
        requiresUserConfirmation: true,
      };
    }

    if (error instanceof ContextAnalysisError) {
      return {
        action: RecoveryAction.SKIP,
        fallbackAction: RecoveryAction.ABORT,
      };
    }

    if (error instanceof PropertyTestError) {
      return {
        action: RecoveryAction.MANUAL_INTERVENTION,
        requiresUserConfirmation: true,
      };
    }

    // Default strategy for unknown errors
    return {
      action: RecoveryAction.ABORT,
      requiresUserConfirmation: true,
    };
  }

  /**
   * Execute recovery action
   */
  private async _executeRecoveryAction(
    error: Error,
    strategy: RecoveryStrategy,
    context?: Record<string, unknown>
  ): Promise<RecoveryResult> {
    switch (strategy.action) {
      case RecoveryAction.RETRY:
        return {
          success: false,
          action: RecoveryAction.RETRY,
          retriesAttempted: 0,
          message: 'Retry action requires external executor',
        };

      case RecoveryAction.SKIP:
        return {
          success: true,
          action: RecoveryAction.SKIP,
          retriesAttempted: 0,
          message: 'Error skipped, continuing execution',
        };

      case RecoveryAction.ABORT:
        return {
          success: false,
          action: RecoveryAction.ABORT,
          retriesAttempted: 0,
          error,
          message: 'Execution aborted due to unrecoverable error',
        };

      case RecoveryAction.ROLLBACK:
        return {
          success: false,
          action: RecoveryAction.ROLLBACK,
          retriesAttempted: 0,
          message: 'Rollback action requires external executor',
        };

      case RecoveryAction.MANUAL_INTERVENTION:
        return {
          success: false,
          action: RecoveryAction.MANUAL_INTERVENTION,
          retriesAttempted: 0,
          message: 'Manual intervention required',
        };

      case RecoveryAction.RESTART_AGENT:
        return {
          success: false,
          action: RecoveryAction.RESTART_AGENT,
          retriesAttempted: 0,
          message: 'Agent restart action requires external executor',
        };

      case RecoveryAction.RESOLVE_CONFLICT:
        return {
          success: false,
          action: RecoveryAction.RESOLVE_CONFLICT,
          retriesAttempted: 0,
          message: 'Conflict resolution requires external executor',
        };

      default:
        return {
          success: false,
          action: RecoveryAction.ABORT,
          retriesAttempted: 0,
          error,
          message: 'Unknown recovery action',
        };
    }
  }

  /**
   * Log error to error log
   */
  private _logError(error: Error, context?: Record<string, unknown>): void {
    const executionError: ExecutionError = {
      taskId: (context?.taskId as string) || 'unknown',
      code: error instanceof SpecExecutionError ? error.code : ErrorCode.FILE_OPERATION_FAILED,
      message: error.message,
      context,
      timestamp: new Date(),
    };

    this._errorLog.push(executionError);

    // Limit error log size
    if (this._errorLog.length > 100) {
      this._errorLog.shift();
    }
  }

  /**
   * Delay execution
   */
  private async _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
