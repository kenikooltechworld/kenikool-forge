/**
 * Context Management System - Public API
 *
 * Central export point for all context management components.
 * This file provides a clean public API for the context management system.
 *
 * Requirements: 15.5, 15.6
 */

// Type Definitions
export type {
  BudgetAllocation,
  BudgetUsage,
  Checkpoint,
  CheckpointContext,
  CommandExecution,
  ContinuationConfig,
  ContinuationState,
  FileModification,
  SummaryContent,
  ThresholdCallback,
  ThresholdEvent,
} from './types';

// Error Classes
export {
  BreathingRoomBreachError,
  BudgetEnforcementError,
  CheckpointCreationError,
  CheckpointRestorationError,
  CheckpointValidationError,
  ContextManagementError,
  ContinuationError,
  ModelSwitchError,
  SummaryBudgetExceededError,
  SummaryGenerationError,
  TokenCountingError,
} from './errors';

// Core Classes
export { CheckpointManager } from './CheckpointManager';
export { ContextBudgetManager } from './ContextBudgetManager';
export { ContinuationManager } from './ContinuationManager';
export { SummaryGenerator } from './SummaryGenerator';
