# Spec Execution System - API Documentation

## Overview

The Spec Execution System provides a comprehensive API for creating, executing, and managing specs in Kenikool Forge. This document describes all public APIs and their usage.

## Table of Contents

1. [Core Components](#core-components)
2. [Task Execution](#task-execution)
3. [Performance Management](#performance-management)
4. [Reliability Features](#reliability-features)
5. [Usability Features](#usability-features)
6. [Error Handling](#error-handling)
7. [Examples](#examples)

## Core Components

### TaskExecutionEngine

Main orchestrator for task execution.

```typescript
class TaskExecutionEngine extends EventEmitter {
  constructor(config: TaskExecutionConfig, agentIntegration: AgentIntegration);

  // Initialization
  async initialize(): Promise<void>;

  // Execution
  async executeAllTasks(): Promise<ExecutionResult>;
  async executeSingleTask(taskId: string): Promise<TaskResult>;

  // Control
  pauseExecution(): void;
  resumeExecution(): void;
  stopExecution(): void;

  // Status
  getProgress(): ProgressUpdate | null;
  getExecutionState(): ExecutionState | null;
  getTaskResult(taskId: string): TaskResult | undefined;
  getAllTaskResults(): TaskResult[];

  // Performance
  getPerformanceMetrics(): PerformanceMetrics | null;
  getPerformanceMetricsHistory(limit?: number): PerformanceMetrics[];

  // Guidance
  getWorkflowGuidance(): WorkflowGuide;

  // Error Handling
  getErrorMessage(errorCode: ErrorCode): DetailedErrorMessage;

  // Recovery
  getLatestCheckpoint(): RecoveryCheckpoint | null;
  async recoverFromLatest(): Promise<RecoveryCheckpoint | null>;

  // Cleanup
  async cleanup(): Promise<void>;
}
```

### WorkflowOrchestrator

Manages workflow type selection and orchestration.

```typescript
class WorkflowOrchestrator {
  async selectWorkflowType(type: WorkflowType): Promise<BaseWorkflow>;
  async createSpec(config: SpecConfig): Promise<SpecInstance>;
  async executeWorkflow(specId: string): Promise<WorkflowResult>;
  getWorkflowStatus(specId: string): WorkflowStatus;
}
```

## Task Execution

### TaskExecutor

Parses and executes tasks from tasks.md.

```typescript
class TaskExecutor {
  async parseTasksFile(): Promise<Task[]>;
  validateTasks(tasks: Task[]): ValidationResult;
  getExecutionOrder(tasks: Task[]): Task[];
  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<void>;
  recordTaskResult(result: TaskResult): void;
}
```

### AgentIntegration

Integrates with the Agent System for task execution.

```typescript
class AgentIntegration {
  async delegateTask(task: Task, context: TaskContext, timeoutMs?: number): Promise<TaskResult>;

  monitorProgress(taskId: string): Observable<ProgressUpdate>;
}
```

## Performance Management

### PerformanceMonitor

Tracks performance metrics during execution.

```typescript
class PerformanceMonitor extends EventEmitter {
  startMonitoring(intervalMs?: number): void;
  stopMonitoring(): void;

  recordTaskDuration(duration: number): void;
  recordTaskFailure(): void;
  recordTaskRetry(retryCount: number): void;

  getCurrentMetrics(): PerformanceMetrics | null;
  getMetricsHistory(limit?: number): PerformanceMetrics[];
  getAverageMetrics(): Partial<PerformanceMetrics> | null;

  addThreshold(threshold: PerformanceThreshold): void;
  removeThreshold(name: string): void;

  reset(): void;
  cleanup(): void;
}
```

### WorkerPool

Manages background task execution with worker threads.

```typescript
class WorkerPool extends EventEmitter {
  constructor(workerScript: string, config?: WorkerPoolConfig);

  async executeTask(taskId: string, task: Task, context: any): Promise<TaskResult>;

  cancelTask(taskId: string): void;
  pauseTask(taskId: string): void;
  resumeTask(taskId: string): void;

  getStats(): WorkerPoolStats;
  shutdown(): void;
  isShutdown(): boolean;
}
```

## Reliability Features

### InputValidator

Validates all inputs before execution.

```typescript
class InputValidator {
  static validateWorkflowType(workflowType: unknown): ValidationResult;
  static validateSpecId(specId: unknown): ValidationResult;
  static validateSpecPath(specPath: unknown): ValidationResult;
  static validateTask(task: unknown): ValidationResult;
  static validateTaskList(tasks: unknown): ValidationResult;
  static validateFeatureName(featureName: unknown): ValidationResult;
  static validateTimeout(timeout: unknown): ValidationResult;
  static validateRetryCount(retryCount: unknown): ValidationResult;
  static validateJsonContent(content: unknown): ValidationResult;
  static validateMarkdownContent(content: unknown): ValidationResult;

  static validateSpecCreationInputs(inputs: {
    workflowType: unknown;
    featureName: unknown;
    specPath: unknown;
  }): ValidationResult;

  static validateTaskExecutionInputs(inputs: {
    specId: unknown;
    specPath: unknown;
    tasks: unknown;
    timeout: unknown;
    retryCount: unknown;
  }): ValidationResult;
}
```

### NetworkResilienceManager

Handles network failures gracefully.

```typescript
class NetworkResilienceManager extends EventEmitter {
  getNetworkStatus(): NetworkStatus;
  isOnline(): boolean;

  async executeWithRetry<T>(
    requestId: string,
    requestFn: () => Promise<T>,
    options?: NetworkRequestOptions
  ): Promise<T>;

  clearCache(): void;
  clearCacheEntry(key: string): void;
  getCacheStats(): CacheStats;
  getFailedRequests(): Map<string, number>;
  clearFailedRequests(): void;

  cleanup(): void;
}
```

### StateRecoveryManager

Maintains execution state across restarts.

```typescript
class StateRecoveryManager extends EventEmitter {
  startAutoCheckpointing(): void;
  stopAutoCheckpointing(): void;

  async createCheckpoint(
    executionState: ExecutionState,
    taskResults: Record<string, unknown>,
    metadata?: Record<string, unknown>
  ): Promise<RecoveryCheckpoint>;

  getLatestCheckpoint(): RecoveryCheckpoint | null;
  getCheckpoints(): RecoveryCheckpoint[];

  async recoverFromCheckpoint(checkpointId: string): Promise<RecoveryCheckpoint | null>;
  async recoverFromLatest(): Promise<RecoveryCheckpoint | null>;

  async listAvailableCheckpoints(): Promise<RecoveryCheckpoint[]>;
  async verifyCheckpointIntegrity(checkpointId: string): Promise<boolean>;

  async cleanupOldCheckpoints(maxAgeMs?: number): Promise<number>;
  getRecoveryStats(): RecoveryStats;

  async cleanup(): Promise<void>;
}
```

### ErrorMessageProvider

Provides detailed error messages.

```typescript
class ErrorMessageProvider {
  static getDetailedMessage(errorCode: ErrorCode): DetailedErrorMessage;
  static formatErrorMessage(
    errorCode: ErrorCode,
    additionalContext?: Record<string, unknown>
  ): string;

  static getUserFriendlyMessage(errorCode: ErrorCode): string;
  static getSuggestions(errorCode: ErrorCode): string[];
  static getSeverity(errorCode: ErrorCode): string;

  static createErrorResponse(
    errorCode: ErrorCode,
    additionalContext?: Record<string, unknown>
  ): ErrorResponse;

  static logError(
    errorCode: ErrorCode,
    error: Error,
    additionalContext?: Record<string, unknown>
  ): void;
}
```

## Usability Features

### WorkflowGuidance

Provides clear workflow guidance.

```typescript
class WorkflowGuidance {
  static getWorkflowGuide(workflowType: WorkflowType): WorkflowGuide;
  static getPhaseGuidance(workflowType: WorkflowType, phaseId: string): GuidanceStep | null;
  static getNextPhaseGuidance(
    workflowType: WorkflowType,
    currentPhaseId: string
  ): GuidanceStep | null;

  static getWorkflowOverview(workflowType: WorkflowType): string;
  static getBestPractices(workflowType: WorkflowType): string[];

  static getTroubleshootingHelp(workflowType: WorkflowType, issue: string): string | null;
  static getTroubleshootingTopics(workflowType: WorkflowType): string[];

  static formatGuidanceForDisplay(guidance: GuidanceStep): string;
}
```

### KeyboardShortcutsManager

Manages keyboard shortcuts.

```typescript
class KeyboardShortcutsManager extends EventEmitter {
  registerShortcut(shortcut: KeyboardShortcut): void;
  unregisterShortcut(id: string): void;

  getShortcut(id: string): KeyboardShortcut | undefined;
  getAllShortcuts(): KeyboardShortcut[];
  getShortcutsByCategory(category: string): KeyboardShortcut[];
  getCategories(): string[];

  enable(): void;
  disable(): void;
  isEnabled(): boolean;

  formatShortcutForDisplay(shortcut: KeyboardShortcut): string;
  getPlatform(): string;
}
```

### UndoRedoManager

Manages undo and redo operations.

```typescript
class UndoRedoManager extends EventEmitter {
  async executeAction(action: Action): Promise<void>;
  async undo(): Promise<void>;
  async redo(): Promise<void>;

  canUndo(): boolean;
  canRedo(): boolean;

  getUndoStackSize(): number;
  getRedoStackSize(): number;

  getLastUndoableAction(): Action | null;
  getLastRedoableAction(): Action | null;

  getUndoHistory(): Action[];
  getRedoHistory(): Action[];

  clearUndoStack(): void;
  clearRedoStack(): void;
  clearAll(): void;

  getState(): ManagerState;

  async executeBatchActions(actions: Action[]): Promise<void>;
  isExecuting(): boolean;
}
```

## Error Handling

### Error Codes

```typescript
enum ErrorCode {
  WORKFLOW_NOT_FOUND = 'WORKFLOW_NOT_FOUND',
  PHASE_VALIDATION_FAILED = 'PHASE_VALIDATION_FAILED',
  TASK_EXECUTION_FAILED = 'TASK_EXECUTION_FAILED',
  AGENT_TIMEOUT = 'AGENT_TIMEOUT',
  VERSION_CONFLICT = 'VERSION_CONFLICT',
  INVALID_SPEC_FORMAT = 'INVALID_SPEC_FORMAT',
  APPROVAL_TIMEOUT = 'APPROVAL_TIMEOUT',
  CONTEXT_ANALYSIS_FAILED = 'CONTEXT_ANALYSIS_FAILED',
  PROPERTY_TEST_FAILED = 'PROPERTY_TEST_FAILED',
  FILE_OPERATION_FAILED = 'FILE_OPERATION_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  INITIALIZATION_FAILED = 'INITIALIZATION_FAILED',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}
```

### Error Classes

```typescript
class SpecExecutionError extends Error {
  code: ErrorCode
  context?: Record<string, unknown>
}

class WorkflowNotFoundError extends SpecExecutionError
class PhaseValidationError extends SpecExecutionError
class TaskExecutionError extends SpecExecutionError
class AgentTimeoutError extends SpecExecutionError
class VersionConflictError extends SpecExecutionError
class InvalidSpecFormatError extends SpecExecutionError
class ApprovalTimeoutError extends SpecExecutionError
class ContextAnalysisError extends SpecExecutionError
class PropertyTestError extends SpecExecutionError
class FileOperationError extends SpecExecutionError
```

## Examples

### Basic Task Execution

```typescript
import { TaskExecutionEngine } from '@/core/specs';

// Create engine
const engine = new TaskExecutionEngine(
  {
    specPath: '/path/to/spec',
    specId: 'my-spec',
    workflowType: 'requirements-first',
  },
  agentIntegration
);

// Initialize
await engine.initialize();

// Execute all tasks
const result = await engine.executeAllTasks();

// Get progress
const progress = engine.getProgress();
console.log(`${progress.completedCount}/${progress.totalCount} tasks completed`);

// Cleanup
await engine.cleanup();
```

### Performance Monitoring

```typescript
// Get current metrics
const metrics = engine.getPerformanceMetrics();
console.log(`Memory: ${metrics.memoryUsage.percentageUsed}%`);
console.log(`Success Rate: ${metrics.taskMetrics.successRate}%`);

// Get metrics history
const history = engine.getPerformanceMetricsHistory(100);
```

### Error Handling

```typescript
try {
  await engine.executeAllTasks();
} catch (error) {
  if (error instanceof SpecExecutionError) {
    const message = ErrorMessageProvider.getDetailedMessage(error.code);
    console.log(`Error: ${message.title}`);
    console.log(`Suggestions: ${message.suggestions.join(', ')}`);
  }
}
```

### Workflow Guidance

```typescript
// Get workflow guide
const guide = engine.getWorkflowGuidance();
console.log(`Workflow: ${guide.title}`);
console.log(`Overview: ${guide.overview}`);

// Get phase guidance
const phase = guide.phases[0];
console.log(`Phase: ${phase.title}`);
console.log(`Instructions: ${phase.instructions.join('\n')}`);
```

### Undo/Redo

```typescript
import { UndoRedoManager } from '@/webview/services';

const undoRedo = new UndoRedoManager();

// Execute action
await undoRedo.executeAction({
  id: 'action-1',
  name: 'Create Spec',
  timestamp: new Date(),
  execute: async () => {
    /* ... */
  },
  undo: async () => {
    /* ... */
  },
});

// Undo
if (undoRedo.canUndo()) {
  await undoRedo.undo();
}

// Redo
if (undoRedo.canRedo()) {
  await undoRedo.redo();
}
```

## Best Practices

1. **Always initialize before use**: Call `initialize()` before executing tasks
2. **Handle errors properly**: Use `ErrorMessageProvider` for user-friendly messages
3. **Monitor performance**: Check metrics regularly during execution
4. **Use recovery**: Implement checkpoint recovery for long-running operations
5. **Validate inputs**: Use `InputValidator` for all user inputs
6. **Clean up resources**: Always call `cleanup()` when done
7. **Follow workflow guidance**: Use `WorkflowGuidance` to guide users

## See Also

- [Design Document](./design.md)
- [Requirements Document](./requirements.md)
- [Type Definitions](./types.ts)
