/**
 * Spec Execution System - Error Classes
 * Comprehensive error handling for spec execution workflows
 */

import { ErrorCode } from './types';

/**
 * Base error class for spec execution system
 */
export class SpecExecutionError extends Error {
  constructor(
    message: string,
    public code: ErrorCode,
    public context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'SpecExecutionError';
    Object.setPrototypeOf(this, SpecExecutionError.prototype);
  }
}

/**
 * Error thrown when workflow type is not found or invalid
 */
export class WorkflowNotFoundError extends SpecExecutionError {
  constructor(workflowType: string, context?: Record<string, unknown>) {
    super(`Workflow type '${workflowType}' not found`, ErrorCode.WORKFLOW_NOT_FOUND, {
      workflowType,
      ...context,
    });
    Object.setPrototypeOf(this, WorkflowNotFoundError.prototype);
  }
}

/**
 * Error thrown when phase validation fails
 */
export class PhaseValidationError extends SpecExecutionError {
  constructor(phase: string, reason: string, context?: Record<string, unknown>) {
    super(`Phase validation failed for '${phase}': ${reason}`, ErrorCode.PHASE_VALIDATION_FAILED, {
      phase,
      reason,
      ...context,
    });
    Object.setPrototypeOf(this, PhaseValidationError.prototype);
  }
}

/**
 * Error thrown when task execution fails
 */
export class TaskExecutionError extends SpecExecutionError {
  constructor(taskId: string, reason: string, context?: Record<string, unknown>) {
    super(`Task execution failed for '${taskId}': ${reason}`, ErrorCode.TASK_EXECUTION_FAILED, {
      taskId,
      reason,
      ...context,
    });
    Object.setPrototypeOf(this, TaskExecutionError.prototype);
  }
}

/**
 * Error thrown when agent execution times out
 */
export class AgentTimeoutError extends SpecExecutionError {
  constructor(agentId: string, timeoutMs: number, context?: Record<string, unknown>) {
    super(`Agent '${agentId}' timed out after ${timeoutMs}ms`, ErrorCode.AGENT_TIMEOUT, {
      agentId,
      timeoutMs,
      ...context,
    });
    Object.setPrototypeOf(this, AgentTimeoutError.prototype);
  }
}

/**
 * Error thrown when version conflict occurs
 */
export class VersionConflictError extends SpecExecutionError {
  constructor(filePath: string, reason: string, context?: Record<string, unknown>) {
    super(`Version conflict for '${filePath}': ${reason}`, ErrorCode.VERSION_CONFLICT, {
      filePath,
      reason,
      ...context,
    });
    Object.setPrototypeOf(this, VersionConflictError.prototype);
  }
}

/**
 * Error thrown when spec format is invalid
 */
export class InvalidSpecFormatError extends SpecExecutionError {
  constructor(specPath: string, reason: string, context?: Record<string, unknown>) {
    super(`Invalid spec format for '${specPath}': ${reason}`, ErrorCode.INVALID_SPEC_FORMAT, {
      specPath,
      reason,
      ...context,
    });
    Object.setPrototypeOf(this, InvalidSpecFormatError.prototype);
  }
}

/**
 * Error thrown when approval request times out
 */
export class ApprovalTimeoutError extends SpecExecutionError {
  constructor(requestId: string, timeoutMs: number, context?: Record<string, unknown>) {
    super(
      `Approval request '${requestId}' timed out after ${timeoutMs}ms`,
      ErrorCode.APPROVAL_TIMEOUT,
      { requestId, timeoutMs, ...context }
    );
    Object.setPrototypeOf(this, ApprovalTimeoutError.prototype);
  }
}

/**
 * Error thrown when context analysis fails
 */
export class ContextAnalysisError extends SpecExecutionError {
  constructor(workspaceRoot: string, reason: string, context?: Record<string, unknown>) {
    super(
      `Context analysis failed for '${workspaceRoot}': ${reason}`,
      ErrorCode.CONTEXT_ANALYSIS_FAILED,
      { workspaceRoot, reason, ...context }
    );
    Object.setPrototypeOf(this, ContextAnalysisError.prototype);
  }
}

/**
 * Error thrown when property test fails
 */
export class PropertyTestError extends SpecExecutionError {
  constructor(
    propertyId: string,
    reason: string,
    failingExample?: unknown,
    context?: Record<string, unknown>
  ) {
    super(`Property test failed for '${propertyId}': ${reason}`, ErrorCode.PROPERTY_TEST_FAILED, {
      propertyId,
      reason,
      failingExample,
      ...context,
    });
    Object.setPrototypeOf(this, PropertyTestError.prototype);
  }
}

/**
 * Error thrown when file operation fails
 */
export class FileOperationError extends SpecExecutionError {
  constructor(
    filePath: string,
    operation: string,
    reason: string,
    context?: Record<string, unknown>
  ) {
    super(
      `File operation '${operation}' failed for '${filePath}': ${reason}`,
      ErrorCode.FILE_OPERATION_FAILED,
      { filePath, operation, reason, ...context }
    );
    Object.setPrototypeOf(this, FileOperationError.prototype);
  }
}

/**
 * Type guard to check if error is SpecExecutionError
 */
export function isSpecExecutionError(error: unknown): error is SpecExecutionError {
  return error instanceof SpecExecutionError;
}

/**
 * Type guard to check if error is a specific error code
 */
export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return isSpecExecutionError(error) && error.code === code;
}
