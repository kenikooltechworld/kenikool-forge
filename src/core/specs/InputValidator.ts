/**
 * Input Validator - Validates all inputs before execution
 * Implements NFR2 AC1: Validate all inputs before execution
 */

import { WorkflowType } from './types';

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Input Validator
 */
export class InputValidator {
  /**
   * Validate workflow type
   */
  public static validateWorkflowType(workflowType: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!workflowType) {
      errors.push('Workflow type is required');
      return { valid: false, errors, warnings };
    }

    const validTypes: WorkflowType[] = ['requirements-first', 'design-first', 'bugfix'];
    if (!validTypes.includes(workflowType as WorkflowType)) {
      errors.push(
        `Invalid workflow type: ${workflowType}. Must be one of: ${validTypes.join(', ')}`
      );
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate spec ID
   */
  public static validateSpecId(specId: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!specId) {
      errors.push('Spec ID is required');
      return { valid: false, errors, warnings };
    }

    if (typeof specId !== 'string') {
      errors.push(`Spec ID must be a string, got ${typeof specId}`);
      return { valid: false, errors, warnings };
    }

    if (specId.length === 0) {
      errors.push('Spec ID cannot be empty');
    }

    if (specId.length > 255) {
      errors.push('Spec ID cannot exceed 255 characters');
    }

    // Check for valid characters (alphanumeric, hyphens, underscores)
    if (!/^[a-zA-Z0-9_-]+$/.test(specId)) {
      errors.push('Spec ID can only contain alphanumeric characters, hyphens, and underscores');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate spec path
   */
  public static validateSpecPath(specPath: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!specPath) {
      errors.push('Spec path is required');
      return { valid: false, errors, warnings };
    }

    if (typeof specPath !== 'string') {
      errors.push(`Spec path must be a string, got ${typeof specPath}`);
      return { valid: false, errors, warnings };
    }

    if (specPath.length === 0) {
      errors.push('Spec path cannot be empty');
    }

    // Check for path traversal attempts
    if (specPath.includes('..')) {
      errors.push('Spec path cannot contain ".." (path traversal not allowed)');
    }

    if (specPath.includes('~')) {
      warnings.push('Spec path contains "~" which may not be expanded correctly');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate task
   */
  public static validateTask(task: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!task || typeof task !== 'object') {
      errors.push('Task must be an object');
      return { valid: false, errors, warnings };
    }

    const t = task as Record<string, unknown>;

    // Validate task ID
    if (!t.id || typeof t.id !== 'string') {
      errors.push('Task ID is required and must be a string');
    } else if (t.id.length === 0) {
      errors.push('Task ID cannot be empty');
    }

    // Validate task description
    if (!t.description || typeof t.description !== 'string') {
      errors.push('Task description is required and must be a string');
    } else if (t.description.length === 0) {
      errors.push('Task description cannot be empty');
    }

    // Validate task status
    const validStatuses = [
      'not_started',
      'queued',
      'in_progress',
      'completed',
      'failed',
      'skipped',
    ];
    if (t.status && !validStatuses.includes(t.status as string)) {
      errors.push(`Invalid task status: ${t.status}`);
    }

    // Validate dependencies
    if (t.dependencies && !Array.isArray(t.dependencies)) {
      errors.push('Task dependencies must be an array');
    }

    // Validate subtasks
    if (t.subtasks && !Array.isArray(t.subtasks)) {
      errors.push('Task subtasks must be an array');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate task list
   */
  public static validateTaskList(tasks: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!Array.isArray(tasks)) {
      errors.push('Tasks must be an array');
      return { valid: false, errors, warnings };
    }

    if (tasks.length === 0) {
      errors.push('Task list cannot be empty');
      return { valid: false, errors, warnings };
    }

    if (tasks.length > 10000) {
      errors.push('Task list cannot exceed 10000 tasks');
    }

    // Validate each task
    const taskIds = new Set<string>();
    tasks.forEach((task, index) => {
      const validation = this.validateTask(task);
      if (!validation.valid) {
        errors.push(`Task ${index}: ${validation.errors.join(', ')}`);
      }

      // Check for duplicate IDs
      const taskId = (task as Record<string, unknown>).id as string;
      if (taskId && taskIds.has(taskId)) {
        errors.push(`Duplicate task ID: ${taskId}`);
      }
      if (taskId) {
        taskIds.add(taskId);
      }
    });

    // Validate dependencies
    tasks.forEach((task, index) => {
      const t = task as Record<string, unknown>;
      const dependencies = t.dependencies as string[] | undefined;

      if (dependencies) {
        dependencies.forEach(depId => {
          if (!taskIds.has(depId)) {
            errors.push(`Task ${index}: Dependency '${depId}' not found`);
          }
        });
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate feature name
   */
  public static validateFeatureName(featureName: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!featureName) {
      errors.push('Feature name is required');
      return { valid: false, errors, warnings };
    }

    if (typeof featureName !== 'string') {
      errors.push(`Feature name must be a string, got ${typeof featureName}`);
      return { valid: false, errors, warnings };
    }

    if (featureName.length === 0) {
      errors.push('Feature name cannot be empty');
    }

    if (featureName.length > 100) {
      errors.push('Feature name cannot exceed 100 characters');
    }

    // Check for valid kebab-case format
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(featureName)) {
      errors.push('Feature name must be in kebab-case (lowercase with hyphens)');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate timeout value
   */
  public static validateTimeout(timeout: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (timeout === null || timeout === undefined) {
      errors.push('Timeout is required');
      return { valid: false, errors, warnings };
    }

    if (typeof timeout !== 'number') {
      errors.push(`Timeout must be a number, got ${typeof timeout}`);
      return { valid: false, errors, warnings };
    }

    if (timeout < 0) {
      errors.push('Timeout cannot be negative');
    }

    if (timeout > 3600000) {
      // 1 hour
      warnings.push('Timeout exceeds 1 hour, which may be too long');
    }

    if (timeout < 1000) {
      // 1 second
      warnings.push('Timeout is less than 1 second, which may be too short');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate retry count
   */
  public static validateRetryCount(retryCount: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (retryCount === null || retryCount === undefined) {
      errors.push('Retry count is required');
      return { valid: false, errors, warnings };
    }

    if (typeof retryCount !== 'number') {
      errors.push(`Retry count must be a number, got ${typeof retryCount}`);
      return { valid: false, errors, warnings };
    }

    if (!Number.isInteger(retryCount)) {
      errors.push('Retry count must be an integer');
    }

    if (retryCount < 0) {
      errors.push('Retry count cannot be negative');
    }

    if (retryCount > 10) {
      warnings.push('Retry count exceeds 10, which may cause excessive retries');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate JSON content
   */
  public static validateJsonContent(content: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof content !== 'string') {
      errors.push(`Content must be a string, got ${typeof content}`);
      return { valid: false, errors, warnings };
    }

    if (content.length === 0) {
      errors.push('Content cannot be empty');
      return { valid: false, errors, warnings };
    }

    try {
      JSON.parse(content);
    } catch (error) {
      errors.push(`Invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate markdown content
   */
  public static validateMarkdownContent(content: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof content !== 'string') {
      errors.push(`Content must be a string, got ${typeof content}`);
      return { valid: false, errors, warnings };
    }

    if (content.length === 0) {
      errors.push('Content cannot be empty');
      return { valid: false, errors, warnings };
    }

    if (content.length > 1000000) {
      // 1MB
      errors.push('Content exceeds 1MB limit');
    }

    // Check for basic markdown structure
    if (!content.includes('#')) {
      warnings.push('Content does not contain any markdown headers');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate all inputs for spec creation
   */
  public static validateSpecCreationInputs(inputs: {
    workflowType: unknown;
    featureName: unknown;
    specPath: unknown;
  }): ValidationResult {
    const allErrors: string[] = [];
    const allWarnings: string[] = [];

    const workflowValidation = this.validateWorkflowType(inputs.workflowType);
    allErrors.push(...workflowValidation.errors);
    allWarnings.push(...workflowValidation.warnings);

    const featureValidation = this.validateFeatureName(inputs.featureName);
    allErrors.push(...featureValidation.errors);
    allWarnings.push(...featureValidation.warnings);

    const pathValidation = this.validateSpecPath(inputs.specPath);
    allErrors.push(...pathValidation.errors);
    allWarnings.push(...pathValidation.warnings);

    return {
      valid: allErrors.length === 0,
      errors: allErrors,
      warnings: allWarnings,
    };
  }

  /**
   * Validate all inputs for task execution
   */
  public static validateTaskExecutionInputs(inputs: {
    specId: unknown;
    specPath: unknown;
    tasks: unknown;
    timeout: unknown;
    retryCount: unknown;
  }): ValidationResult {
    const allErrors: string[] = [];
    const allWarnings: string[] = [];

    const specIdValidation = this.validateSpecId(inputs.specId);
    allErrors.push(...specIdValidation.errors);
    allWarnings.push(...specIdValidation.warnings);

    const pathValidation = this.validateSpecPath(inputs.specPath);
    allErrors.push(...pathValidation.errors);
    allWarnings.push(...pathValidation.warnings);

    const tasksValidation = this.validateTaskList(inputs.tasks);
    allErrors.push(...tasksValidation.errors);
    allWarnings.push(...tasksValidation.warnings);

    const timeoutValidation = this.validateTimeout(inputs.timeout);
    allErrors.push(...timeoutValidation.errors);
    allWarnings.push(...timeoutValidation.warnings);

    const retryValidation = this.validateRetryCount(inputs.retryCount);
    allErrors.push(...retryValidation.errors);
    allWarnings.push(...retryValidation.warnings);

    return {
      valid: allErrors.length === 0,
      errors: allErrors,
      warnings: allWarnings,
    };
  }
}
