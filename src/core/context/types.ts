/**
 * Core Type Definitions for Context-Aware Agent System
 *
 * This file defines all TypeScript interfaces and types for the context management system.
 * Following strict TypeScript mode - no 'any' types allowed.
 *
 * Type Organization:
 * 1. Budget-related types (BudgetAllocation, BudgetUsage)
 * 2. Checkpoint-related types (Checkpoint, CheckpointContext, FileModification, CommandExecution)
 * 3. Summary-related types (SummaryContent)
 * 4. Continuation-related types (ContinuationConfig, ContinuationState)
 * 5. Event-related types (ThresholdEvent, ThresholdCallback)
 * 6. Error-related types (ContextBudgetError, CheckpointError, SummaryError, ContinuationError)
 *
 * Design Principles:
 * - All types are immutable (readonly properties where appropriate)
 * - All types are fully documented with JSDoc
 * - No 'any' types - all types are explicit
 * - Discriminated unions for error types
 * - Strict null checking enabled
 *
 * Requirements: 15.5, 15.6
 */

/**
 * Budget Allocation Interface
 *
 * Defines how the context window is divided into work, summary, and breathing room budgets.
 * Calculated based on model-specific context window size.
 *
 * Budget Breakdown:
 * - workBudget (85%): Allocated for agent operations, tools, thinking
 * - summaryBudget (5%): Allocated for summary generation (85-90% range)
 * - breathingRoom (10%): Reserved as safety buffer (90-100% range)
 *
 * Thresholds:
 * - workThreshold (85%): When work must stop
 * - summaryThreshold (90%): When summary must complete
 * - criticalThreshold (95%): Critical limit (should never reach)
 *
 * @interface BudgetAllocation
 * @property workBudget - 85% of context window allocated for agent work (tools, thinking, execution)
 * @property summaryBudget - 5% of context window (85-90%) allocated for summary generation
 * @property breathingRoom - 10% of context window (90-100%) reserved as safety buffer
 * @property totalWindow - Total context window size in tokens
 * @property workThreshold - 85% threshold - when work must stop
 * @property summaryThreshold - 90% threshold - when summary must complete
 * @property criticalThreshold - 95% threshold - critical limit (should never reach)
 */
export interface BudgetAllocation {
  /** 85% of context window allocated for agent work (tools, thinking, execution) */
  workBudget: number;

  /** 5% of context window (85-90%) allocated for summary generation */
  summaryBudget: number;

  /** 10% of context window (90-100%) reserved as safety buffer */
  breathingRoom: number;

  /** Total context window size in tokens */
  totalWindow: number;

  /** 85% threshold - when work must stop */
  workThreshold: number;

  /** 90% threshold - when summary must complete */
  summaryThreshold: number;

  /** 95% threshold - critical limit (should never reach) */
  criticalThreshold: number;
}

/**
 * Budget Usage Interface
 *
 * Tracks real-time token usage against allocated budgets.
 * Updated continuously as tokens are consumed during agent execution.
 *
 * Usage Calculation:
 * - percentageUsed = (currentTokens / workBudget) * 100
 * - workBudgetRemaining = max(0, workBudget - currentTokens)
 * - canContinueWork = currentTokens < workThreshold (85%)
 * - canGenerateSummary = currentTokens >= workThreshold && currentTokens < summaryThreshold
 *
 * @interface BudgetUsage
 * @property currentTokens - Current total tokens used in conversation
 * @property workBudgetUsed - Tokens used from work budget
 * @property workBudgetRemaining - Tokens remaining in work budget
 * @property percentageUsed - Percentage of work budget used (0-100)
 * @property hasReachedWorkThreshold - Whether 85% work threshold has been reached
 * @property hasReachedSummaryThreshold - Whether 90% summary threshold has been reached
 * @property canContinueWork - Whether agent can continue work (under 85%)
 * @property canGenerateSummary - Whether summary generation can proceed (85-90% range)
 */
export interface BudgetUsage {
  /** Current total tokens used in conversation */
  currentTokens: number;

  /** Tokens used from work budget */
  workBudgetUsed: number;

  /** Tokens remaining in work budget */
  workBudgetRemaining: number;

  /** Percentage of work budget used (0-100) */
  percentageUsed: number;

  /** Whether 85% work threshold has been reached */
  hasReachedWorkThreshold: boolean;

  /** Whether 90% summary threshold has been reached */
  hasReachedSummaryThreshold: boolean;

  /** Whether agent can continue work (under 85%) */
  canContinueWork: boolean;

  /** Whether summary generation can proceed (85-90% range) */
  canGenerateSummary: boolean;
}

/**
 * File Modification Record
 *
 * Tracks changes made to files during agent execution.
 * Used to document what files were created, modified, or deleted.
 *
 * @interface FileModification
 * @property path - Relative path to the modified file
 * @property operation - Type of operation performed (created, modified, or deleted)
 * @property summary - Brief description of the changes made
 * @property linesChanged - Number of lines changed (optional)
 * @property timestamp - When the modification occurred
 */
export interface FileModification {
  /** Relative path to the modified file */
  path: string;

  /** Type of operation performed */
  operation: 'created' | 'modified' | 'deleted';

  /** Brief description of the changes */
  summary: string;

  /** Number of lines changed (optional) */
  linesChanged?: number;

  /** Timestamp of the modification */
  timestamp: Date;
}

/**
 * Command Execution Record
 *
 * Tracks commands executed during agent execution.
 * Used to document what commands were run and their results.
 *
 * @interface CommandExecution
 * @property command - The command that was executed
 * @property result - Output/result from the command
 * @property success - Whether the command succeeded
 * @property timestamp - When the command was executed
 * @property duration - How long the command took to execute (milliseconds)
 */
export interface CommandExecution {
  /** The command that was executed */
  command: string;

  /** Output/result from the command */
  result: string;

  /** Whether the command succeeded */
  success: boolean;

  /** Timestamp of execution */
  timestamp: Date;

  /** Duration of execution in milliseconds */
  duration: number;
}

/**
 * Checkpoint Interface
 *
 * Complete snapshot of conversation state at 85% threshold for continuation.
 * Contains all necessary context to resume work in a new conversation.
 *
 * Checkpoint Contents:
 * - Task context: Description, goals, completed/pending subtasks
 * - Execution state: Files modified, commands executed
 * - Context preservation: Key decisions, findings, blockers
 * - Metadata: Timestamps, model info, completion percentage
 *
 * Checkpoint Lifecycle:
 * 1. Created when 85% threshold is reached
 * 2. Serialized and stored in ConversationTabSystem
 * 3. Restored in new conversation for continuation
 * 4. Cleaned up after continuation completes
 *
 * @interface Checkpoint
 * @property id - Unique identifier for this checkpoint (UUID)
 * @property timestamp - When checkpoint was created
 * @property conversationId - ID of the conversation this checkpoint belongs to
 * @property taskDescription - Description of the current task being executed
 * @property taskGoals - List of task goals and objectives
 * @property completedSubtasks - List of subtasks that have been completed
 * @property pendingSubtasks - List of subtasks that are still pending
 * @property filesModified - List of files that were modified during execution
 * @property commandsExecuted - List of commands that were executed
 * @property keyDecisions - Important decisions made during execution
 * @property importantFindings - Important findings or discoveries
 * @property blockers - Current blockers or issues
 * @property tokenUsageAtCheckpoint - Token usage at the time of checkpoint creation
 * @property modelUsed - Model that was being used
 * @property estimatedCompletionPercentage - Estimated percentage of task completion (0-100)
 */
export interface Checkpoint {
  /** Unique identifier for this checkpoint */
  id: string;

  /** Timestamp when checkpoint was created */
  timestamp: Date;

  /** ID of the conversation this checkpoint belongs to */
  conversationId: string;

  // Task Context
  /** Description of the current task being executed */
  taskDescription: string;

  /** List of task goals and objectives */
  taskGoals: string[];

  /** List of subtasks that have been completed */
  completedSubtasks: string[];

  /** List of subtasks that are still pending */
  pendingSubtasks: string[];

  // Execution State
  /** List of files that were modified during execution */
  filesModified: FileModification[];

  /** List of commands that were executed */
  commandsExecuted: CommandExecution[];

  // Context Preservation
  /** Important decisions made during execution */
  keyDecisions: string[];

  /** Important findings or discoveries */
  importantFindings: string[];

  /** Current blockers or issues */
  blockers: string[];

  // Metadata
  /** Token usage at the time of checkpoint creation */
  tokenUsageAtCheckpoint: number;

  /** Model that was being used */
  modelUsed: string;

  /** Estimated percentage of task completion (0-100) */
  estimatedCompletionPercentage: number;
}

/**
 * Checkpoint Context Interface
 *
 * Context information extracted from conversation for checkpoint creation.
 * Used as input to createCheckpoint() method.
 *
 * @interface CheckpointContext
 * @property taskDescription - Description of the current task
 * @property taskGoals - List of task goals
 * @property completedSubtasks - Completed subtasks
 * @property pendingSubtasks - Pending subtasks
 * @property filesModified - Files modified during execution
 * @property commandsExecuted - Commands executed during execution
 * @property keyDecisions - Key decisions made
 * @property importantFindings - Important findings
 * @property blockers - Current blockers
 */
export interface CheckpointContext {
  /** Description of the current task */
  taskDescription: string;

  /** List of task goals */
  taskGoals: string[];

  /** Completed subtasks */
  completedSubtasks: string[];

  /** Pending subtasks */
  pendingSubtasks: string[];

  /** Files modified during execution */
  filesModified: Array<{
    path: string;
    operation: string;
    summary: string;
  }>;

  /** Commands executed during execution */
  commandsExecuted: Array<{
    command: string;
    result: string;
    timestamp: Date;
  }>;

  /** Key decisions made */
  keyDecisions: string[];

  /** Important findings */
  importantFindings: string[];

  /** Current blockers */
  blockers: string[];
}

/**
 * Summary Content Interface
 *
 * Structured content for comprehensive summaries.
 * Extracted from checkpoint and conversation messages.
 *
 * Content Organization:
 * - Tasks: Completed and pending tasks
 * - Files: Modified files with descriptions
 * - Commands: Executed commands
 * - Issues: Errors and warnings
 * - Findings: Key findings and discoveries
 * - Next Steps: Recommended next steps
 * - Metadata: Completion percentage and continuation status
 *
 * @interface SummaryContent
 * @property completedTasks - List of tasks that were completed
 * @property pendingTasks - List of tasks that are still pending
 * @property filesModified - Files that were modified with descriptions
 * @property commandsExecuted - Commands that were executed
 * @property errors - Errors encountered during execution
 * @property warnings - Warnings generated during execution
 * @property keyFindings - Key findings or discoveries
 * @property nextSteps - Recommended next steps
 * @property estimatedCompletion - Estimated completion percentage (0-100)
 * @property canContinue - Whether the task can continue in a new conversation
 */
export interface SummaryContent {
  /** List of tasks that were completed */
  completedTasks: string[];

  /** List of tasks that are still pending */
  pendingTasks: string[];

  /** Files that were modified with descriptions */
  filesModified: Array<{
    path: string;
    operation: string;
    description: string;
  }>;

  /** Commands that were executed */
  commandsExecuted: string[];

  /** Errors encountered during execution */
  errors: string[];

  /** Warnings generated during execution */
  warnings: string[];

  /** Key findings or discoveries */
  keyFindings: string[];

  /** Recommended next steps */
  nextSteps: string[];

  /** Estimated completion percentage (0-100) */
  estimatedCompletion: number;

  /** Whether the task can continue in a new conversation */
  canContinue: boolean;
}

/**
 * Continuation Configuration Interface
 *
 * Configuration for manual and autopilot continuation modes.
 *
 * Modes:
 * - manual: Requires user input to continue (default)
 * - autopilot: Automatically continues without user intervention
 *
 * @interface ContinuationConfig
 * @property mode - Continuation mode: manual requires user input, autopilot is automatic
 * @property maxContinuations - Maximum number of continuations allowed in autopilot mode
 * @property autoCreateTab - Whether to automatically create a new tab for continuation
 */
export interface ContinuationConfig {
  /** Continuation mode: manual requires user input, autopilot is automatic */
  mode: 'manual' | 'autopilot';

  /** Maximum number of continuations allowed in autopilot mode */
  maxContinuations?: number;

  /** Whether to automatically create a new tab for continuation */
  autoCreateTab: boolean;
}

/**
 * Continuation State Interface
 *
 * Tracks the state of ongoing continuation across conversation chunks.
 *
 * State Lifecycle:
 * 1. Created when first continuation is initiated
 * 2. Updated with each subsequent continuation
 * 3. Tracks continuation chain for debugging
 * 4. Accumulates total tokens used
 *
 * @interface ContinuationState
 * @property isInContinuation - Whether currently in a continuation
 * @property continuationCount - Number of continuations that have occurred
 * @property originalConversationId - ID of the original conversation that started the chain
 * @property currentConversationId - ID of the current conversation in the chain
 * @property checkpointChain - Chain of checkpoint IDs in continuation order
 * @property mode - Current continuation mode
 * @property startTime - Timestamp when continuation chain started
 * @property totalTokensUsed - Total tokens used across all continuations
 */
export interface ContinuationState {
  /** Whether currently in a continuation */
  isInContinuation: boolean;

  /** Number of continuations that have occurred */
  continuationCount: number;

  /** ID of the original conversation that started the chain */
  originalConversationId: string;

  /** ID of the current conversation in the chain */
  currentConversationId: string;

  /** Chain of checkpoint IDs in continuation order */
  checkpointChain: string[];

  /** Current continuation mode */
  mode: 'manual' | 'autopilot';

  /** Timestamp when continuation chain started */
  startTime: Date;

  /** Total tokens used across all continuations */
  totalTokensUsed: number;
}

/**
 * Threshold Event Type
 *
 * Types of threshold events that can be triggered during budget tracking.
 *
 * Events:
 * - work-threshold: Triggered when 85% threshold is reached
 * - summary-threshold: Triggered when 90% threshold is reached
 * - breathing-room-breach: Triggered when breathing room is breached (90%+)
 *
 * @type ThresholdEvent
 */
export type ThresholdEvent = 'work-threshold' | 'summary-threshold' | 'breathing-room-breach';

/**
 * Threshold Callback Type
 *
 * Callback function signature for threshold events.
 * Called when a threshold is reached with current budget usage.
 *
 * @type ThresholdCallback
 * @param usage - Current budget usage at threshold
 */
export type ThresholdCallback = (usage: BudgetUsage) => void;

/**
 * Error Type Aliases for Context Management
 *
 * Discriminated union types for different error categories.
 * Used by ErrorRecoveryStrategy for error handling.
 *
 * @type ContextBudgetError - Budget management errors
 * @type CheckpointError - Checkpoint operation errors
 * @type SummaryError - Summary generation errors
 * @type ContinuationError - Continuation process errors
 */
export type ContextBudgetError = {
  code: string;
  message: string;
  context?: Record<string, unknown>;
};

export type CheckpointError = {
  code: string;
  message: string;
  context?: Record<string, unknown>;
};

export type SummaryError = {
  code: string;
  message: string;
  context?: Record<string, unknown>;
};

export type ContinuationError = {
  code: string;
  message: string;
  context?: Record<string, unknown>;
};
