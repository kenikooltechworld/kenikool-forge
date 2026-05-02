/**
 * Error Recovery Strategy for Context-Aware Agent System
 *
 * Handles error recovery for budget enforcement, checkpoint operations,
 * summary generation, and continuation processes.
 *
 * Requirements: 13.4, 13.5, 13.6
 */

import { CheckpointError, ContextBudgetError, ContinuationError, SummaryError } from './types';

export interface RecoveryAction {
  type: 'retry' | 'fallback' | 'abort' | 'notify';
  description: string;
  data?: any;
}

export interface RecoveryResult {
  success: boolean;
  action: RecoveryAction;
  message: string;
  retryable: boolean;
}

/**
 * Error recovery strategy for context management operations
 */
export class ErrorRecoveryStrategy {
  private readonly maxRetries: number = 3;
  private readonly retryDelay: number = 1000; // 1 second

  /**
   * Handle budget enforcement errors
   */
  public handleBudgetEnforcementError(error: ContextBudgetError): RecoveryResult {
    console.error('Budget enforcement error:', error.message, error.context);

    switch (error.code) {
      case 'BUDGET_CALCULATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Use default budget allocation',
            data: { workBudget: 0.85, summaryBudget: 0.05, breathingRoom: 0.1 },
          },
          message: 'Budget calculation failed, using default allocation',
          retryable: true,
        };

      case 'TOKEN_TRACKING_FAILED':
        return {
          success: false,
          action: {
            type: 'retry',
            description: 'Reset token counter and retry',
          },
          message: 'Token tracking failed, resetting counter',
          retryable: true,
        };

      case 'THRESHOLD_DETECTION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Use manual threshold checking',
          },
          message: 'Threshold detection failed, switching to manual mode',
          retryable: false,
        };

      case 'MODEL_SWITCH_FAILED':
        return {
          success: false,
          action: {
            type: 'abort',
            description: 'Cannot switch models, continue with current',
          },
          message: 'Model switch failed, continuing with current model',
          retryable: false,
        };

      default:
        return {
          success: false,
          action: {
            type: 'notify',
            description: 'Unknown budget error occurred',
          },
          message: `Unknown budget error: ${error.message}`,
          retryable: false,
        };
    }
  }

  /**
   * Handle checkpoint operation errors
   */
  public handleCheckpointError(error: CheckpointError): RecoveryResult {
    console.error('Checkpoint error:', error.message, error.context);

    switch (error.code) {
      case 'CHECKPOINT_CREATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Create minimal checkpoint with basic context',
            data: {
              minimal: true,
              includeOnlyEssentials: true,
            },
          },
          message: 'Checkpoint creation failed, creating minimal checkpoint',
          retryable: true,
        };

      case 'CHECKPOINT_SERIALIZATION_FAILED':
        return {
          success: false,
          action: {
            type: 'retry',
            description: 'Retry serialization with simplified data',
          },
          message: 'Checkpoint serialization failed, retrying with simplified data',
          retryable: true,
        };

      case 'CHECKPOINT_STORAGE_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Store checkpoint in memory only',
          },
          message: 'Checkpoint storage failed, keeping in memory only',
          retryable: true,
        };

      case 'CHECKPOINT_RESTORATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Continue without checkpoint restoration',
          },
          message: 'Checkpoint restoration failed, starting fresh conversation',
          retryable: false,
        };

      case 'CHECKPOINT_VALIDATION_FAILED':
        return {
          success: false,
          action: {
            type: 'retry',
            description: 'Retry with relaxed validation',
          },
          message: 'Checkpoint validation failed, retrying with relaxed rules',
          retryable: true,
        };

      default:
        return {
          success: false,
          action: {
            type: 'notify',
            description: 'Unknown checkpoint error occurred',
          },
          message: `Unknown checkpoint error: ${error.message}`,
          retryable: false,
        };
    }
  }

  /**
   * Handle summary generation errors
   */
  public handleSummaryError(error: SummaryError): RecoveryResult {
    console.error('Summary error:', error.message, error.context);

    switch (error.code) {
      case 'SUMMARY_GENERATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Generate basic summary with key points only',
            data: {
              includeOnlyKeyPoints: true,
              skipDetailedAnalysis: true,
            },
          },
          message: 'Summary generation failed, creating basic summary',
          retryable: true,
        };

      case 'SUMMARY_BUDGET_EXCEEDED':
        return {
          success: false,
          action: {
            type: 'retry',
            description: 'Truncate summary to fit budget',
          },
          message: 'Summary exceeded budget, truncating content',
          retryable: true,
        };

      case 'SUMMARY_FORMATTING_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Use plain text format instead of markdown',
          },
          message: 'Summary formatting failed, using plain text',
          retryable: true,
        };

      case 'SUMMARY_CONTENT_EXTRACTION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Create summary from message history only',
          },
          message: 'Content extraction failed, using message history',
          retryable: true,
        };

      default:
        return {
          success: false,
          action: {
            type: 'notify',
            description: 'Unknown summary error occurred',
          },
          message: `Unknown summary error: ${error.message}`,
          retryable: false,
        };
    }
  }

  /**
   * Handle continuation process errors
   */
  public handleContinuationError(error: ContinuationError): RecoveryResult {
    console.error('Continuation error:', error.message, error.context);

    switch (error.code) {
      case 'CONTINUATION_SETUP_FAILED':
        return {
          success: false,
          action: {
            type: 'retry',
            description: 'Retry continuation setup with fresh state',
          },
          message: 'Continuation setup failed, retrying with fresh state',
          retryable: true,
        };

      case 'CONVERSATION_CREATION_FAILED':
        return {
          success: false,
          action: {
            type: 'notify',
            description: 'Cannot create new conversation for continuation',
          },
          message: 'Failed to create new conversation, manual intervention required',
          retryable: false,
        };

      case 'CONTEXT_RESTORATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Continue with partial context restoration',
          },
          message: 'Context restoration failed, continuing with partial context',
          retryable: true,
        };

      case 'AUTOPILOT_CONTINUATION_FAILED':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Switch to manual continuation mode',
          },
          message: 'Autopilot continuation failed, switching to manual mode',
          retryable: false,
        };

      case 'CONTINUATION_CHAIN_BROKEN':
        return {
          success: false,
          action: {
            type: 'fallback',
            description: 'Start new continuation chain',
          },
          message: 'Continuation chain broken, starting new chain',
          retryable: true,
        };

      default:
        return {
          success: false,
          action: {
            type: 'notify',
            description: 'Unknown continuation error occurred',
          },
          message: `Unknown continuation error: ${error.message}`,
          retryable: false,
        };
    }
  }

  /**
   * Execute recovery action with retry logic
   */
  public async executeRecovery(
    recoveryResult: RecoveryResult,
    retryFunction?: () => Promise<any>
  ): Promise<boolean> {
    const { action, retryable } = recoveryResult;

    switch (action.type) {
      case 'retry':
        if (retryable && retryFunction) {
          return this.executeWithRetry(retryFunction);
        }
        return false;

      case 'fallback':
        // Fallback actions are considered successful if they provide alternative behavior
        console.log('Executing fallback action:', action.description);
        return true;

      case 'abort':
        console.log('Aborting operation:', action.description);
        return false;

      case 'notify':
        console.log('Notifying user of error:', action.description);
        return false;

      default:
        return false;
    }
  }

  /**
   * Execute function with retry logic
   */
  private async executeWithRetry(fn: () => Promise<any>): Promise<boolean> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await fn();
        return true;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.warn(`Retry attempt ${attempt}/${this.maxRetries} failed:`, lastError.message);

        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * attempt); // Exponential backoff
        }
      }
    }

    console.error(`All ${this.maxRetries} retry attempts failed:`, lastError?.message);
    return false;
  }

  /**
   * Delay execution for specified milliseconds
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Log recovery action for monitoring and debugging
   */
  public logRecoveryAction(error: Error, recoveryResult: RecoveryResult): void {
    const logData = {
      timestamp: new Date().toISOString(),
      errorType: error.constructor.name,
      errorMessage: error.message,
      recoveryAction: recoveryResult.action.type,
      recoveryDescription: recoveryResult.action.description,
      success: recoveryResult.success,
      retryable: recoveryResult.retryable,
    };

    console.log('Recovery action executed:', JSON.stringify(logData, null, 2));
  }
}
