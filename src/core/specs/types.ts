/**
 * Spec Execution System - Type Definitions
 * Comprehensive type definitions for workflow orchestration, task execution,
 * versioning, and refinement systems.
 */

// ============================================================================
// Workflow Types
// ============================================================================

export enum WorkflowType {
  REQUIREMENTS_FIRST = 'requirements-first',
  DESIGN_FIRST = 'design-first',
  BUGFIX = 'bugfix',
}

export enum PhaseType {
  REQUIREMENTS = 'requirements',
  DESIGN = 'design',
  TASKS = 'tasks',
  BUGFIX = 'bugfix',
}

export enum SpecStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ARCHIVED = 'archived',
}

// ============================================================================
// Spec Configuration & Instance
// ============================================================================

export interface SpecConfig {
  featureName: string;
  workflowType: WorkflowType;
  specPath: string;
  createdAt: Date;
  updatedAt: Date;
  description?: string;
  tags?: string[];
}

export interface SpecPhase {
  type: PhaseType;
  status: SpecStatus;
  startedAt?: Date;
  completedAt?: Date;
  approvedAt?: Date;
  approvedBy?: string;
}

export interface SpecInstance {
  id: string;
  config: SpecConfig;
  currentPhase: PhaseType;
  phases: SpecPhase[];
  status: SpecStatus;
  completedPhases: PhaseType[];
  failedPhases: PhaseType[];
}

// ============================================================================
// Task Types
// ============================================================================

export enum TaskStatus {
  NOT_STARTED = 'not_started',
  QUEUED = 'queued',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  SKIPPED = 'skipped',
}

export interface Task {
  id: string;
  description: string;
  status: TaskStatus;
  dependencies: string[];
  subtasks: Task[];
  estimatedEffort?: string;
  acceptanceCriteria?: string[];
  isOptional?: boolean;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: TaskError;
}

export interface TaskError {
  code: string;
  message: string;
  context?: Record<string, unknown>;
  timestamp: Date;
}

export interface TaskContext {
  requirements?: string;
  design?: string;
  bugfix?: string;
  previousTasks?: TaskResult[];
  specPath: string;
}

export interface TaskResult {
  taskId: string;
  success: boolean;
  output?: string;
  error?: TaskError;
  duration: number;
  timestamp: Date;
}

export interface ExecutionResult {
  success: boolean;
  completedTasks: number;
  failedTasks: number;
  skippedTasks: number;
  duration: number;
  errors: ExecutionError[];
  results: TaskResult[];
}

export interface ExecutionError {
  taskId: string;
  code: string;
  message: string;
  context?: Record<string, unknown>;
  timestamp: Date;
}

// ============================================================================
// Execution State
// ============================================================================

export enum ExecutionStatus {
  IDLE = 'idle',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  STOPPED = 'stopped',
}

export interface ExecutionState {
  specId: string;
  status: ExecutionStatus;
  currentTask: Task | null;
  completedTasks: Task[];
  failedTasks: Task[];
  startTime: Date;
  endTime?: Date;
  pausedAt?: Date;
  resumedAt?: Date;
  totalTasks: number;
  completionPercentage: number;
}

export interface ProgressUpdate {
  specId: string;
  currentTaskId: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
  estimatedTimeRemaining: number;
  timestamp: Date;
}

// ============================================================================
// Version Management
// ============================================================================

export interface Version {
  id: string;
  filePath: string;
  timestamp: Date;
  changeDescription: string;
  content: string;
  author: string;
  hash: string;
}

export interface VersionDiff {
  versionId1: string;
  versionId2: string;
  additions: DiffLine[];
  deletions: DiffLine[];
  modifications: DiffLine[];
  summary: string;
  changeCount: number;
}

export interface DiffLine {
  lineNumber: number;
  content: string;
  type: 'addition' | 'deletion' | 'modification';
}

export interface VersionHistory {
  filePath: string;
  versions: Version[];
  currentVersion: Version;
}

// ============================================================================
// Refinement & Impact Analysis
// ============================================================================

export interface RefinementResult {
  success: boolean;
  originalContent: string;
  refinedContent: string;
  changes: string[];
  highlights?: Array<{
    type: 'added' | 'removed' | 'modified';
    lineNumber: number;
    oldText?: string;
    newText?: string;
    context: string;
  }>;
  versionId: string;
  impact?: ImpactAnalysis;
  updateSuggestions?: UpdateSuggestion[];
  timestamp: Date;
}

export interface DocumentChanges {
  filePath: string;
  oldContent: string;
  newContent: string;
  changeType: 'requirements' | 'design' | 'tasks';
}

export interface ImpactAnalysis {
  changedDocument: string;
  affectedDocuments: string[];
  affectedComponents: AffectedComponent[];
  severity: 'low' | 'medium' | 'high';
  summary: string;
}

export interface AffectedComponent {
  name: string;
  type: 'requirement' | 'design-element' | 'task';
  reason: string;
  suggestedUpdate?: string;
}

export interface UpdateSuggestion {
  document: string;
  section: string;
  currentContent: string;
  suggestedContent: string;
  rationale: string;
  priority: 'low' | 'medium' | 'high';
}

// ============================================================================
// Context Integration
// ============================================================================

export interface CodebaseAnalysis {
  workspaceRoot: string;
  fileCount: number;
  directoryStructure: DirectoryNode;
  codePatterns: CodePattern[];
  architecture: ArchitectureInfo;
  technologyStack: TechnologyInfo[];
  timestamp: Date;
}

export interface DirectoryNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: DirectoryNode[];
  fileCount?: number;
}

export interface CodePattern {
  name: string;
  description: string;
  frequency: number;
  examples: string[];
}

export interface ArchitectureInfo {
  layers: string[];
  components: string[];
  patterns: string[];
  description: string;
}

export interface TechnologyInfo {
  name: string;
  version: string;
  category: 'language' | 'framework' | 'library' | 'tool';
}

export interface ExtractedRequirement {
  id: string;
  text: string;
  source: 'comment' | 'commit' | 'test' | 'documentation';
  sourceFile: string;
  confidence: number;
}

export interface PatternSuggestion {
  name: string;
  description: string;
  applicability: number;
  examples: string[];
  rationale: string;
}

// ============================================================================
// Property-Based Testing
// ============================================================================

export interface CorrectnessProperty {
  id: string;
  name: string;
  description: string;
  specification: string;
  testCode: string;
  expectedBehavior: string;
}

export interface PropertyTest {
  id: string;
  property: CorrectnessProperty;
  testCode: string;
  arbitraries: string[];
  predicate: string;
}

export interface PropertyTestResult {
  propertyId: string;
  passed: boolean;
  iterations: number;
  failingExample?: unknown;
  counterexample?: unknown;
  error?: string;
  duration: number;
}

// ============================================================================
// Workflow Results
// ============================================================================

export interface WorkflowResult {
  success: boolean;
  specId: string;
  phases: PhaseType[];
  completedPhases: PhaseType[];
  failedPhases: PhaseType[];
  errors: WorkflowError[];
  duration: number;
  timestamp: Date;
}

export interface WorkflowError {
  phase: PhaseType;
  code: string;
  message: string;
  context?: Record<string, unknown>;
}

// ============================================================================
// Approval & User Interaction
// ============================================================================

export interface ApprovalRequest {
  id: string;
  specId: string;
  phase: PhaseType;
  content: string;
  message: string;
  timestamp: Date;
  expiresAt: Date;
}

export interface ApprovalResponse {
  requestId: string;
  approved: boolean;
  feedback?: string;
  timestamp: Date;
}

// ============================================================================
// Error Types
// ============================================================================

export class SpecExecutionError extends Error {
  constructor(
    message: string,
    public code: ErrorCode,
    public context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'SpecExecutionError';
  }
}

export enum ErrorCode {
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
}

// ============================================================================
// Traceability
// ============================================================================

export interface TraceabilityLink {
  sourceId: string;
  sourceType: 'requirement' | 'design-element' | 'task';
  targetId: string;
  targetType: 'requirement' | 'design-element' | 'task';
  relationship: string;
}

export interface TraceabilityMatrix {
  links: TraceabilityLink[];
  requirements: Map<string, string>;
  designElements: Map<string, string>;
  tasks: Map<string, string>;
}
