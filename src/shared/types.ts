/**
 * Shared type definitions for Kenikool Forge
 */

export interface ExtensionConfiguration {
  ollama: {
    endpoint: string;
    defaultModel: ModelId;
    apiKey?: string;
    timeout?: number;
    retryAttempts?: number;
  };
  ui: {
    theme: 'auto' | 'light' | 'dark';
    animations: boolean;
  };
  features: {
    autopilot: boolean;
  };
}

export type ModelId = 'qwen3-coder:480b-cloud' | 'gpt-oss:20b-cloud' | 'gpt-oss:120b-cloud';

export interface WebviewMessage {
  type: string;
  payload?: unknown;
}

export interface ThemeInfo {
  kind: 'light' | 'dark' | 'high-contrast';
  colors: {
    background: string;
    foreground: string;
    primary: string;
    secondary: string;
  };
}

export interface ExtensionState {
  isActivated: boolean;
  webviewVisible: boolean;
  currentTheme: ThemeInfo;
  configuration: ExtensionConfiguration;
}

export interface CommandInfo {
  id: string;
  title: string;
  category: string;
  handler: () => Promise<void> | void;
}

export interface ProviderInfo {
  type: 'completion' | 'hover' | 'diagnostic' | 'treeView';
  id: string;
  provider: unknown;
}

// Ollama Client Types
export interface ModelConnection {
  id: string;
  modelId: ModelId;
  endpoint: string;
  status: ConnectionStatus;
  lastActivity: Date;
  metrics: ConnectionMetrics;
}

export interface ConnectionMetrics {
  latency: number;
  successRate: number;
  tokensPerSecond: number;
  lastError?: string;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface CompletionRequest {
  messages: Message[];
  model: ModelId;
  stream: boolean;
  tools?: Tool[];
  temperature?: number;
  maxTokens?: number;
}

export interface CompletionChunk {
  id: string;
  model: ModelId;
  delta: {
    content?: string;
    thinking?: string; // NEW: Chain-of-thought reasoning for gpt-oss models
    toolCalls?: OllamaToolCall[];
    finishReason?: string;
  };
  metadata: ChunkMetadata;
}

export interface ChunkMetadata {
  timestamp: Date;
  chunkIndex: number;
  totalChunks?: number;
}

export interface ModelStatus {
  modelId: ModelId;
  status: 'available' | 'loading' | 'offline' | 'error';
  health: HealthStatus;
  capabilities: ModelCapability[];
}

export interface HealthStatus {
  uptime: number;
  responseTime: number;
  errorRate: number;
  lastChecked: Date;
}

export interface ModelCapability {
  type: 'code-generation' | 'reasoning' | 'analysis' | 'debugging';
  level: 'basic' | 'intermediate' | 'advanced';
}

export interface ModelInfo {
  id: ModelId;
  name: string;
  description: string;
  contextWindow: number;
  maxTokens: number;
  capabilities: ModelCapability[];
  recommendedUse: string[];
  performance?: ModelPerformanceMetrics;
  resourceUsage?: ModelResourceUsage;
  limitations?: ModelLimitations;
  documentation?: ModelDocumentation;
}

export interface ModelPerformanceMetrics {
  speed: number; // 1-5 rating
  quality: number; // 1-5 rating
  averageResponseTime: number; // in milliseconds
  successRate: number; // 0-1
}

export interface ModelResourceUsage {
  memory?: number; // in MB
  gpu?: number; // percentage 0-100
}

export interface ModelLimitations {
  maxContextWindow: number;
  maxTokensPerRequest: number;
  rateLimit?: string;
  constraints: string[];
}

export interface ModelDocumentation {
  docsUrl?: string;
  helpUrl?: string;
  benchmarkUrl?: string;
}

// Message Role Enum (following AIML pattern)
export enum MessageRole {
  User = 'user',
  Assistant = 'assistant',
  System = 'system',
  Tool = 'tool',
  ToolExecution = 'tool_execution',
}

// Tool Execution Step (structured data for tool execution messages)
export interface ToolExecutionStep {
  text: string;
  completed: boolean;
}

// Tool Call interface for inline tool execution display
export interface ToolCall {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  parameters: Record<string, any>;
  result?: any;
  error?: string;
  startTime?: number;
  endTime?: number;
}

export interface Message {
  id: string;
  role: MessageRole | 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  thinking?: string; // NEW: Chain-of-thought reasoning for gpt-oss models
  timestamp: string; // ISO string for serialization
  metadata?: Record<string, any>;
  tool_name?: string; // For tool role messages (AI context only, not displayed)
  // For assistant messages with inline tool execution boxes
  toolCalls?: ToolCall[];
}

export interface MessageMetadata {
  toolCalls?: ToolCall[];
  reasoning?: string;
  citations?: Citation[];
}

export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameterSchema;
}

export interface ToolParameterSchema {
  type: 'object';
  properties: Record<string, ToolParameter>;
  required?: string[];
}

export interface ToolParameter {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  items?: ToolParameter;
  properties?: Record<string, ToolParameter>;
}

// Ollama API tool call format (for API requests)
export interface OllamaToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface Citation {
  source: string;
  text: string;
  relevance: number;
}

export interface StreamError {
  type: 'connection' | 'model' | 'timeout' | 'rate-limit';
  message: string;
  recoverable: boolean;
  retryAfter?: number;
}

// Tool System Types
export type ToolCategory =
  | 'file'
  | 'code-analysis'
  | 'terminal'
  | 'search'
  | 'git'
  | 'diagnostic'
  | 'permission';

export type ToolPermissionLevel = 'safe' | 'moderate' | 'destructive';

export interface ToolDefinition {
  name: string;
  description: string;
  category: ToolCategory;
  permissionLevel: ToolPermissionLevel;
  parameters: ToolParameterSchema;
  handler: (args: Record<string, unknown>) => Promise<ToolExecutionResult>;
}

export interface ToolExecutionResult {
  success: boolean;
  data?: unknown;
  error?: string;
  metadata?: ToolExecutionMetadata;
}

export interface ToolExecutionMetadata {
  executionTime: number;
  timestamp: Date;
  toolName: string;
  category: ToolCategory;
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
}

export interface ToolExecutionRequest {
  toolName: string;
  arguments: Record<string, unknown>;
  conversationId?: string;
  userId?: string;
}

export interface ToolExecutionLog {
  id: string;
  toolName: string;
  category: ToolCategory;
  arguments: Record<string, unknown>;
  result: ToolExecutionResult;
  timestamp: Date;
  userId?: string | undefined;
  approved: boolean;
}

export interface PermissionPolicy {
  toolName: string;
  requiresConfirmation: boolean;
  allowedPaths?: string[];
  deniedPaths?: string[];
  maxExecutionsPerMinute?: number;
}

export interface ToolCallResponse {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: Record<string, unknown>;
  };
}

// File Tool Types
export interface FileReadOptions {
  path: string;
  encoding?: string;
  maxSize?: number;
}

export interface FileWriteOptions {
  path: string;
  content: string;
  encoding?: string;
  createBackup?: boolean;
}

export interface FileListOptions {
  path: string;
  recursive?: boolean;
  pattern?: string;
  maxDepth?: number;
}

export interface FileWatchOptions {
  path: string;
  events?: ('create' | 'change' | 'delete')[];
  recursive?: boolean;
}

// Code Analysis Tool Types
export interface ASTParseOptions {
  filePath: string;
  language: string;
  includeComments?: boolean;
}

export interface SymbolSearchOptions {
  query: string;
  symbolType?: 'function' | 'class' | 'variable' | 'interface' | 'type';
  scope?: 'workspace' | 'file';
  filePath?: string;
}

export interface CodeMetricsOptions {
  filePath: string;
  metrics?: ('complexity' | 'lines' | 'maintainability')[];
}

// Terminal Tool Types
export interface TerminalExecuteOptions {
  command: string;
  cwd?: string;
  timeout?: number;
  env?: Record<string, string>;
  captureOutput?: boolean;
}

export interface TerminalExecuteResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTime: number;
}

// Search Tool Types
export interface WorkspaceSearchOptions {
  query: string;
  filePattern?: string;
  excludePattern?: string;
  caseSensitive?: boolean;
  isRegex?: boolean;
  maxResults?: number;
}

export interface WorkspaceSearchResult {
  filePath: string;
  line: number;
  column: number;
  match: string;
  context: string;
}

export interface FindReplaceOptions {
  find: string;
  replace: string;
  filePattern?: string;
  excludePattern?: string;
  caseSensitive?: boolean;
  isRegex?: boolean;
  dryRun?: boolean;
}

// Git Tool Types
export interface GitStatusOptions {
  path?: string;
  includeUntracked?: boolean;
}

export interface GitDiffOptions {
  path?: string;
  staged?: boolean;
  commit?: string;
}

export interface GitCommitOptions {
  message: string;
  files?: string[];
  amend?: boolean;
}

export interface GitBranchOptions {
  action: 'list' | 'create' | 'delete' | 'switch';
  branchName?: string;
  force?: boolean;
}

// Diagnostic Tool Types
export interface DiagnosticOptions {
  filePath?: string;
  severity?: 'error' | 'warning' | 'info' | 'hint';
}

export interface DiagnosticInfo {
  filePath: string;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info' | 'hint';
  message: string;
  source?: string | undefined;
  code?: string | number | undefined;
}

// Modern Streaming UX Types
export type ToolStatusType = 'starting' | 'in_progress' | 'completed' | 'error';

export interface ToolStatusUpdate {
  toolName: string;
  status: ToolStatusType;
  announcement: string;
  progress?: number; // 0-100 percentage
  metadata?: {
    filePath?: string;
    operation?: string;
    duration?: number;
    error?: string;
  };
}

export interface ThinkingStatus {
  isThinking: boolean;
  message?: string;
  stage?: 'analyzing' | 'planning' | 'executing' | 'reviewing';
}

export interface ActionAnnouncement {
  id: string;
  type: 'tool_execution' | 'file_operation' | 'analysis' | 'generation';
  title: string;
  description?: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface ToolProgress {
  toolName: string;
  currentStep: number;
  totalSteps: number;
  stepDescription: string;
  overallProgress: number; // 0-100
}

// Token Management Types
export interface TokenUsage {
  current: number;
  limit: number;
  percentage: number;
  warningLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

export interface TokenWarning {
  level: 'warning' | 'critical';
  percentage: number;
  tokensRemaining: number;
  message: string;
}

export interface TokenManagementState {
  usage: TokenUsage;
  warnings: TokenWarning[];
  isTruncated: boolean;
  canContinue: boolean;
}

// Context-Aware Agent System Types
export interface ContextUsage {
  currentTokens: number;
  workBudgetUsed: number;
  workBudgetRemaining: number;
  percentageUsed: number;
  hasReachedWorkThreshold: boolean;
  hasReachedSummaryThreshold: boolean;
  canContinueWork: boolean;
  canGenerateSummary: boolean;
}

// Intelligent Prompt Analysis Types
export enum PromptCategory {
  QUESTION = 'question', // "What is...?", "How does...?"
  PLANNING = 'planning', // "I want to build...", "Let's design..."
  INSTRUCTION = 'instruction', // "Create...", "Implement..."
  DEBUGGING = 'debugging', // "This isn't working...", "Fix..."
  REVIEW = 'review', // "Check this code...", "Analyze..."
  EXPLANATION = 'explanation', // "Explain how...", "Show me..."
  COMPARISON = 'comparison', // "Compare...", "What's better..."
  EXPLORATION = 'exploration', // "Show me options...", "What if..."
  CORRECTION = 'correction', // "That's wrong...", "Actually..."
  CONTINUATION = 'continuation', // "Continue...", "Next step..."
}

export enum PromptComplexity {
  SIMPLE = 'simple', // Single concept, quick answer
  MEDIUM = 'medium', // Multi-step, explanation needed
  COMPLEX = 'complex', // Architecture, planning, multiple files
}

export enum ResponseApproach {
  ANSWER_FIRST = 'answer-first',
  COLLABORATIVE_PLANNING = 'collaborative-planning',
  CONFIRM_BEFORE_ACTION = 'confirm-before-action',
  EXPLAIN_THEN_SUGGEST = 'explain-then-suggest',
  REQUEST_CLARIFICATION = 'request-clarification',
}

export interface PromptAnalysis {
  category: PromptCategory;
  complexity: PromptComplexity;
  intent: string;
  confidence: number;
  keywords: string[];
  context: {
    hasCodeContext: boolean;
    hasFileContext: boolean;
    hasErrorContext: boolean;
    workspaceType?: string;
  };
  suggestedModel: ModelId;
  suggestedTools: string[];
}

export interface ResponsePlan {
  approach: ResponseApproach;
  primaryResponse: string;
  followUpOptions: string[];
  suggestedActions: ActionSuggestion[];
  requiresPermission: boolean;
  model: ModelId;
  tools: string[];
  systemMessage: string;
}

export interface ActionSuggestion {
  id: string;
  type: string;
  title: string;
  description: string;
  priority: 'immediate' | 'follow-up' | 'optional';
  requiresPermission: boolean;
  estimatedImpact: 'low' | 'medium' | 'high';
  alternatives?: string[];
}

export interface UserCorrection {
  type: 'category' | 'approach' | 'model' | 'tools' | 'response';
  originalValue: any;
  correctedValue: any;
  feedback: string;
  timestamp: Date;
}

export interface LearningEvent {
  id: string;
  prompt: string;
  analysis: PromptAnalysis;
  responsePlan: ResponsePlan;
  userCorrection?: UserCorrection;
  userSatisfaction?: number; // 1-5 rating
  context: {
    conversationId: string;
    messageCount: number;
    workspaceContext: string;
  };
  timestamp: Date;
}

export interface UserPreferences {
  preferredModels: Record<PromptCategory, ModelId>;
  communicationStyle: 'concise' | 'detailed' | 'interactive';
  workflowPatterns: string[];
  toolUsagePatterns: Record<string, number>;
  responseApproachPreferences: Record<PromptCategory, ResponseApproach>;
  learningHistory: LearningEvent[];
}

export interface PermissionRequest {
  id: string;
  action: ActionSuggestion;
  context: string;
  reasoning: string;
  alternatives: string[];
  recommendation: string;
  timestamp: Date;
}

export interface PermissionResponse {
  requestId: string;
  approved: boolean;
  selectedAlternative?: string;
  userFeedback?: string;
  timestamp: Date;
}
