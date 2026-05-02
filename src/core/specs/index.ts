/**
 * Spec Execution System - Main exports
 * Exports all core components for the spec execution system
 */

// Core orchestration
export { TaskExecutionEngine } from './TaskExecutionEngine';
export { WorkflowOrchestrator } from './WorkflowOrchestrator';

// Workflow implementations
export { BaseWorkflow } from './BaseWorkflow';
export { BugfixWorkflow } from './BugfixWorkflow';
export { DesignFirstWorkflow } from './DesignFirstWorkflow';
export { RequirementsFirstWorkflow } from './RequirementsFirstWorkflow';

// Task execution
export { AgentIntegration } from './AgentIntegration';
export { ProgressTracker } from './ProgressTracker';
export { TaskExecutor } from './TaskExecutor';

// Refinement and versioning
export { ImpactAnalyzer } from './ImpactAnalyzer';
export { RefinementEngine } from './RefinementEngine';
export { VersionManager } from './VersionManager';

// Context and patterns
export { ContextIntegrator } from './ContextIntegrator';
export { PropertyTestExecutor } from './PropertyTestExecutor';
export { PropertyTestGenerator } from './PropertyTestGenerator';

// Performance (NFR1)
export { PerformanceMonitor } from './PerformanceMonitor';
export { TaskWorker } from './TaskWorker';
export { WorkerPool } from './WorkerPool';

// Reliability (NFR2)
export { ErrorMessageProvider } from './ErrorMessageProvider';
export { InputValidator } from './InputValidator';
export { NetworkResilienceManager } from './NetworkResilienceManager';
export { StateRecoveryManager } from './StateRecoveryManager';

// Usability (NFR3)
export { WorkflowGuidance } from './WorkflowGuidance';

// Error handling
export {
  AgentTimeoutError,
  ApprovalTimeoutError,
  ContextAnalysisError,
  FileOperationError,
  InvalidSpecFormatError,
  PhaseValidationError,
  PropertyTestError,
  SpecExecutionError,
  TaskExecutionError,
  VersionConflictError,
  WorkflowNotFoundError,
  hasErrorCode,
  isSpecExecutionError,
} from './errors';

// Types
export type {
  CorrectnessProperty,
  ErrorCode,
  ExecutionResult,
  ExecutionState,
  ProgressUpdate,
  SpecConfig,
  SpecInstance,
  Task,
  TaskContext,
  TaskResult,
  TaskStatus,
  Version,
  VersionDiff,
  WorkflowType,
} from './types';
