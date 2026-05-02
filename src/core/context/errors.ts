/**
 * Error Classes for Context Management System
 *
 * Defines base error classes and specific error types for context management operations.
 * Following OOP principles with proper error hierarchy.
 *
 * Requirements: 15.5, 15.6
 */

/**
 * Base Error Class for Context Management
 * All context management errors extend from this base class
 */
export class ContextManagementError extends Error {
  /** Error code for programmatic error handling */
  public readonly code: string;

  /** Additional context data about the error */
  public readonly context?: Record<string, unknown>;

  /** Timestamp when error occurred */
  public readonly timestamp: Date;

  constructor(message: string, code: string, context?: Record<string, unknown>) {
    super(message);
    this.name = 'ContextManagementError';
    this.code = code;
    this.context = context;
    this.timestamp = new Date();

    // Maintains proper stack trace for where error was thrown (V8 engines)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Budget Enforcement Error
 * Thrown when an operation would exceed allocated budget limits
 */
export class BudgetEnforcementError extends ContextManagementError {
  /** The budget limit that would be exceeded */
  public readonly budgetLimit: number;

  /** The amount that was attempted */
  public readonly attemptedAmount: number;

  constructor(
    message: string,
    budgetLimit: number,
    attemptedAmount: number,
    context?: Record<string, unknown>
  ) {
    super(message, 'BUDGET_ENFORCEMENT_ERROR', {
      ...context,
      budgetLimit,
      attemptedAmount,
    });
    this.name = 'BudgetEnforcementError';
    this.budgetLimit = budgetLimit;
    this.attemptedAmount = attemptedAmount;
  }
}

/**
 * Checkpoint Creation Error
 * Thrown when checkpoint creation fails
 */
export class CheckpointCreationError extends ContextManagementError {
  /** The conversation ID for which checkpoint creation failed */
  public readonly conversationId: string;

  /** The underlying error that caused the failure */
  public readonly cause?: Error;

  constructor(
    message: string,
    conversationId: string,
    cause?: Error,
    context?: Record<string, unknown>
  ) {
    super(message, 'CHECKPOINT_CREATION_ERROR', {
      ...context,
      conversationId,
      causeMessage: cause?.message,
    });
    this.name = 'CheckpointCreationError';
    this.conversationId = conversationId;
    this.cause = cause;
  }
}

/**
 * Checkpoint Restoration Error
 * Thrown when checkpoint restoration fails
 */
export class CheckpointRestorationError extends ContextManagementError {
  /** The checkpoint ID that failed to restore */
  public readonly checkpointId: string;

  /** The underlying error that caused the failure */
  public readonly cause?: Error;

  constructor(
    message: string,
    checkpointId: string,
    cause?: Error,
    context?: Record<string, unknown>
  ) {
    super(message, 'CHECKPOINT_RESTORATION_ERROR', {
      ...context,
      checkpointId,
      causeMessage: cause?.message,
    });
    this.name = 'CheckpointRestorationError';
    this.conversationId = checkpointId;
    this.cause = cause;
  }
}

/**
 * Checkpoint Validation Error
 * Thrown when checkpoint data fails validation
 */
export class CheckpointValidationError extends ContextManagementError {
  /** The checkpoint ID that failed validation */
  public readonly checkpointId: string;

  /** List of validation errors */
  public readonly validationErrors: string[];

  constructor(
    message: string,
    checkpointId: string,
    validationErrors: string[],
    context?: Record<string, unknown>
  ) {
    super(message, 'CHECKPOINT_VALIDATION_ERROR', {
      ...context,
      checkpointId,
      validationErrors,
    });
    this.name = 'CheckpointValidationError';
    this.checkpointId = checkpointId;
    this.validationErrors = validationErrors;
  }
}

/**
 * Summary Generation Error
 * Thrown when summary generation fails
 */
export class SummaryGenerationError extends ContextManagementError {
  /** The checkpoint ID for which summary generation failed */
  public readonly checkpointId: string;

  /** The underlying error that caused the failure */
  public readonly cause?: Error;

  constructor(
    message: string,
    checkpointId: string,
    cause?: Error,
    context?: Record<string, unknown>
  ) {
    super(message, 'SUMMARY_GENERATION_ERROR', {
      ...context,
      checkpointId,
      causeMessage: cause?.message,
    });
    this.name = 'SummaryGenerationError';
    this.checkpointId = checkpointId;
    this.cause = cause;
  }
}

/**
 * Summary Budget Exceeded Error
 * Thrown when a summary exceeds the allocated 5% budget
 */
export class SummaryBudgetExceededError extends ContextManagementError {
  /** The allocated summary budget in tokens */
  public readonly allocatedBudget: number;

  /** The actual summary size in tokens */
  public readonly actualSize: number;

  constructor(
    message: string,
    allocatedBudget: number,
    actualSize: number,
    context?: Record<string, unknown>
  ) {
    super(message, 'SUMMARY_BUDGET_EXCEEDED_ERROR', {
      ...context,
      allocatedBudget,
      actualSize,
    });
    this.name = 'SummaryBudgetExceededError';
    this.allocatedBudget = allocatedBudget;
    this.actualSize = actualSize;
  }
}

/**
 * Continuation Error
 * Thrown when continuation process fails
 */
export class ContinuationError extends ContextManagementError {
  /** The checkpoint ID that was being continued from */
  public readonly checkpointId: string;

  /** The underlying error that caused the failure */
  public readonly cause?: Error;

  constructor(
    message: string,
    checkpointId: string,
    cause?: Error,
    context?: Record<string, unknown>
  ) {
    super(message, 'CONTINUATION_ERROR', {
      ...context,
      checkpointId,
      causeMessage: cause?.message,
    });
    this.name = 'ContinuationError';
    this.checkpointId = checkpointId;
    this.cause = cause;
  }
}

/**
 * Model Switch Error
 * Thrown when model switching during context management fails
 */
export class ModelSwitchError extends ContextManagementError {
  /** The model ID that was being switched from */
  public readonly fromModel: string;

  /** The model ID that was being switched to */
  public readonly toModel: string;

  constructor(
    message: string,
    fromModel: string,
    toModel: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'MODEL_SWITCH_ERROR', {
      ...context,
      fromModel,
      toModel,
    });
    this.name = 'ModelSwitchError';
    this.fromModel = fromModel;
    this.toModel = toModel;
  }
}

/**
 * Token Counting Error
 * Thrown when token counting operations fail
 */
export class TokenCountingError extends ContextManagementError {
  /** The text that failed to be counted */
  public readonly textSample: string;

  /** The underlying error that caused the failure */
  public readonly cause?: Error;

  constructor(
    message: string,
    textSample: string,
    cause?: Error,
    context?: Record<string, unknown>
  ) {
    super(message, 'TOKEN_COUNTING_ERROR', {
      ...context,
      textSample: textSample.substring(0, 100), // Only store first 100 chars
      causeMessage: cause?.message,
    });
    this.name = 'TokenCountingError';
    this.textSample = textSample.substring(0, 100);
    this.cause = cause;
  }
}

/**
 * Breathing Room Breach Error
 * Thrown when token usage breaches the 10% breathing room buffer
 */
export class BreathingRoomBreachError extends ContextManagementError {
  /** The breathing room threshold that was breached */
  public readonly breathingRoomThreshold: number;

  /** The actual token count that breached the threshold */
  public readonly actualTokenCount: number;

  constructor(
    message: string,
    breathingRoomThreshold: number,
    actualTokenCount: number,
    context?: Record<string, unknown>
  ) {
    super(message, 'BREATHING_ROOM_BREACH_ERROR', {
      ...context,
      breathingRoomThreshold,
      actualTokenCount,
    });
    this.name = 'BreathingRoomBreachError';
    this.breathingRoomThreshold = breathingRoomThreshold;
    this.actualTokenCount = actualTokenCount;
  }
}
