/**
 * Error Message Provider - Provides detailed, helpful error messages
 * Implements NFR2 AC5: Provide detailed error messages
 */

import { ErrorCode } from './types';

/**
 * Error message with suggestions
 */
export interface DetailedErrorMessage {
  code: ErrorCode;
  title: string;
  message: string;
  suggestions: string[];
  documentation?: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
}

/**
 * Error Message Provider
 */
export class ErrorMessageProvider {
  private static readonly ERROR_MESSAGES: Record<ErrorCode, DetailedErrorMessage> = {
    WORKFLOW_NOT_FOUND: {
      code: ErrorCode.WORKFLOW_NOT_FOUND,
      title: 'Workflow Type Not Found',
      message: 'The specified workflow type does not exist or is not supported.',
      suggestions: [
        'Check that the workflow type is spelled correctly',
        'Use one of the supported workflow types: requirements-first, design-first, or bugfix',
        'Verify that the workflow type is passed as a string',
      ],
      documentation: 'https://docs.kenikoolforge.com/workflows',
      severity: 'error',
    },

    PHASE_VALIDATION_FAILED: {
      code: ErrorCode.PHASE_VALIDATION_FAILED,
      title: 'Phase Validation Failed',
      message: 'The current phase does not meet the requirements to proceed.',
      suggestions: [
        'Ensure all previous phases have been completed',
        'Check that all required documents exist',
        'Verify that the phase transition is valid for your workflow type',
        'Review the phase dependencies in your workflow',
      ],
      documentation: 'https://docs.kenikoolforge.com/phases',
      severity: 'error',
    },

    TASK_EXECUTION_FAILED: {
      code: ErrorCode.TASK_EXECUTION_FAILED,
      title: 'Task Execution Failed',
      message: 'The task could not be executed successfully.',
      suggestions: [
        'Check the task definition for errors',
        'Verify that all task dependencies are completed',
        'Review the execution logs for more details',
        'Try executing the task again',
        'Check your network connection if the task involves external services',
      ],
      documentation: 'https://docs.kenikoolforge.com/task-execution',
      severity: 'error',
    },

    AGENT_TIMEOUT: {
      code: ErrorCode.AGENT_TIMEOUT,
      title: 'Agent Execution Timeout',
      message: 'The AI agent took too long to complete the task.',
      suggestions: [
        'Try increasing the timeout value',
        'Break the task into smaller subtasks',
        'Check if the agent is overloaded with other tasks',
        'Verify your network connection',
        'Try again later when system resources are available',
      ],
      documentation: 'https://docs.kenikoolforge.com/timeouts',
      severity: 'warning',
    },

    VERSION_CONFLICT: {
      code: ErrorCode.VERSION_CONFLICT,
      title: 'Version Conflict',
      message: 'A conflict was detected between different versions of the spec.',
      suggestions: [
        'Review the version history to understand the conflict',
        'Manually merge the conflicting changes',
        'Use the version comparison tool to see differences',
        'Consider rolling back to a previous version',
      ],
      documentation: 'https://docs.kenikoolforge.com/versioning',
      severity: 'error',
    },

    INVALID_SPEC_FORMAT: {
      code: ErrorCode.INVALID_SPEC_FORMAT,
      title: 'Invalid Spec Format',
      message: 'The spec file does not follow the required format.',
      suggestions: [
        'Check that the spec file is valid markdown',
        'Verify that all required sections are present',
        'Use the spec validator to check for errors',
        'Review the spec format documentation',
        'Try regenerating the spec from scratch',
      ],
      documentation: 'https://docs.kenikoolforge.com/spec-format',
      severity: 'error',
    },

    APPROVAL_TIMEOUT: {
      code: ErrorCode.APPROVAL_TIMEOUT,
      title: 'Approval Request Timeout',
      message: 'The approval request was not responded to within the timeout period.',
      suggestions: [
        'Check if you missed the approval notification',
        'Try submitting the request again',
        'Increase the approval timeout if needed',
        'Check your notification settings',
      ],
      documentation: 'https://docs.kenikoolforge.com/approvals',
      severity: 'warning',
    },

    CONTEXT_ANALYSIS_FAILED: {
      code: ErrorCode.CONTEXT_ANALYSIS_FAILED,
      title: 'Context Analysis Failed',
      message: 'The system could not analyze the codebase context.',
      suggestions: [
        'Verify that the workspace path is correct',
        'Check that you have read permissions for the workspace',
        'Ensure the workspace contains valid code files',
        'Try analyzing a smaller subset of the codebase',
        'Check your system resources (disk space, memory)',
      ],
      documentation: 'https://docs.kenikoolforge.com/context-analysis',
      severity: 'error',
    },

    PROPERTY_TEST_FAILED: {
      code: ErrorCode.PROPERTY_TEST_FAILED,
      title: 'Property Test Failed',
      message: 'A property-based test failed, indicating a correctness issue.',
      suggestions: [
        'Review the failing test case and counterexample',
        'Check the implementation against the property specification',
        'Fix the implementation to satisfy the property',
        'Add additional validation or error handling',
        'Review the property definition to ensure it is correct',
      ],
      documentation: 'https://docs.kenikoolforge.com/property-testing',
      severity: 'error',
    },

    FILE_OPERATION_FAILED: {
      code: ErrorCode.FILE_OPERATION_FAILED,
      title: 'File Operation Failed',
      message: 'A file operation could not be completed.',
      suggestions: [
        'Check that the file path is correct',
        'Verify that you have the necessary permissions',
        'Ensure the file or directory exists',
        'Check your disk space',
        'Try the operation again',
      ],
      documentation: 'https://docs.kenikoolforge.com/file-operations',
      severity: 'error',
    },

    NETWORK_ERROR: {
      code: ErrorCode.NETWORK_ERROR,
      title: 'Network Error',
      message: 'A network error occurred while communicating with external services.',
      suggestions: [
        'Check your internet connection',
        'Verify that the external service is available',
        'Try again in a few moments',
        'Check your firewall and proxy settings',
        'Review the network error details for more information',
      ],
      documentation: 'https://docs.kenikoolforge.com/network-errors',
      severity: 'error',
    },

    INITIALIZATION_FAILED: {
      code: ErrorCode.INITIALIZATION_FAILED,
      title: 'Initialization Failed',
      message: 'The system could not initialize properly.',
      suggestions: [
        'Check that all required dependencies are installed',
        'Verify your configuration settings',
        'Check the system logs for more details',
        'Try restarting the application',
        'Contact support if the problem persists',
      ],
      documentation: 'https://docs.kenikoolforge.com/initialization',
      severity: 'critical',
    },

    UNKNOWN_ERROR: {
      code: ErrorCode.UNKNOWN_ERROR,
      title: 'Unknown Error',
      message: 'An unexpected error occurred.',
      suggestions: [
        'Check the error details and logs',
        'Try the operation again',
        'Restart the application',
        'Check for system updates',
        'Contact support if the problem persists',
      ],
      documentation: 'https://docs.kenikoolforge.com/errors',
      severity: 'error',
    },
  };

  /**
   * Get detailed error message
   */
  public static getDetailedMessage(errorCode: ErrorCode): DetailedErrorMessage {
    return (
      this.ERROR_MESSAGES[errorCode] || {
        code: ErrorCode.UNKNOWN_ERROR,
        title: 'Unknown Error',
        message: `An error occurred with code: ${errorCode}`,
        suggestions: ['Check the error code and documentation', 'Contact support for assistance'],
        severity: 'error',
      }
    );
  }

  /**
   * Format error message for display
   */
  public static formatErrorMessage(
    errorCode: ErrorCode,
    additionalContext?: Record<string, unknown>
  ): string {
    const message = this.getDetailedMessage(errorCode);

    let formatted = `${message.title}\n\n${message.message}`;

    if (additionalContext && Object.keys(additionalContext).length > 0) {
      formatted += '\n\nContext:\n';
      Object.entries(additionalContext).forEach(([key, value]) => {
        formatted += `  ${key}: ${JSON.stringify(value)}\n`;
      });
    }

    if (message.suggestions.length > 0) {
      formatted += '\n\nSuggestions:\n';
      message.suggestions.forEach((suggestion, index) => {
        formatted += `  ${index + 1}. ${suggestion}\n`;
      });
    }

    if (message.documentation) {
      formatted += `\nDocumentation: ${message.documentation}`;
    }

    return formatted;
  }

  /**
   * Get user-friendly error message
   */
  public static getUserFriendlyMessage(errorCode: ErrorCode): string {
    const message = this.getDetailedMessage(errorCode);
    return `${message.title}: ${message.message}`;
  }

  /**
   * Get error suggestions
   */
  public static getSuggestions(errorCode: ErrorCode): string[] {
    const message = this.getDetailedMessage(errorCode);
    return message.suggestions;
  }

  /**
   * Get error severity
   */
  public static getSeverity(errorCode: ErrorCode): string {
    const message = this.getDetailedMessage(errorCode);
    return message.severity;
  }

  /**
   * Create error response object
   */
  public static createErrorResponse(
    errorCode: ErrorCode,
    additionalContext?: Record<string, unknown>
  ) {
    const message = this.getDetailedMessage(errorCode);

    return {
      success: false,
      error: {
        code: errorCode,
        title: message.title,
        message: message.message,
        suggestions: message.suggestions,
        severity: message.severity,
        context: additionalContext,
        documentation: message.documentation,
        timestamp: new Date().toISOString(),
      },
    };
  }

  /**
   * Log error with context
   */
  public static logError(
    errorCode: ErrorCode,
    error: Error,
    additionalContext?: Record<string, unknown>
  ): void {
    const message = this.getDetailedMessage(errorCode);

    const logEntry = {
      timestamp: new Date().toISOString(),
      errorCode,
      title: message.title,
      message: message.message,
      originalError: error.message,
      stack: error.stack,
      severity: message.severity,
      context: additionalContext,
    };

    // Log based on severity
    switch (message.severity) {
      case 'critical':
        console.error('[CRITICAL]', logEntry);
        break;
      case 'error':
        console.error('[ERROR]', logEntry);
        break;
      case 'warning':
        console.warn('[WARNING]', logEntry);
        break;
      case 'info':
        console.info('[INFO]', logEntry);
        break;
    }
  }
}
