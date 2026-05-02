/**
 * Shared constants for Kenikool Forge
 * Centralized configuration to avoid hardcoding values throughout the codebase
 */

/**
 * Message Types for webview communication
 * Consolidated from both streaming and general communication needs
 */
export const MESSAGE_TYPES = {
  // Extension to Webview
  READY: 'ready',
  THEME_CHANGED: 'themeChanged',
  CONFIGURATION_CHANGED: 'configurationChanged',
  AVAILABLE_MODELS: 'availableModels',
  MODEL_SWITCHED: 'modelSwitched',
  MODEL_CONNECTION_STATUS: 'modelConnectionStatus',
  CONVERSATIONS_LOADED: 'conversationsLoaded',
  CONVERSATION_CREATED: 'conversationCreated',
  CONVERSATION_UPDATED: 'conversationUpdated',
  CONVERSATION_DELETED: 'conversationDeleted',
  CONVERSATION_SUMMARIZED: 'conversationSummarized',
  CONTEXT_USAGE_UPDATED: 'contextUsageUpdated',
  ERROR: 'error',

  // Streaming Events
  STREAM_CHUNK: 'stream_chunk',
  STREAM_COMPLETE: 'stream_complete',
  STREAM_CANCELLED: 'stream_cancelled',

  // Modern Tool Execution Status Events
  TOOL_STATUS_UPDATE: 'toolStatusUpdate',
  THINKING_STATUS: 'thinking_status',
  ACTION_ANNOUNCEMENT: 'actionAnnouncement',
  TOOL_PROGRESS: 'toolProgress',

  // Token Management Events
  TOKEN_WARNING: 'token_warning',
  TOKEN_USAGE_UPDATE: 'token_usage_update',
  TOKEN_LIMIT_REACHED: 'token_limit_reached',

  // Context Management Events
  CONTEXT_USAGE_UPDATE: 'context_usage_update',
  CONTEXT_THRESHOLD_REACHED: 'context_threshold_reached',
  CONTEXT_CRITICAL: 'context_critical',

  // Checkpoint and Summary Events
  CHECKPOINT_CREATED: 'checkpoint_created',
  SUMMARY_GENERATED: 'summary_generated',
  CONTINUATION_AVAILABLE: 'continuation_available',

  // Activity Stream Events
  ACTIVITY_UPDATE: 'activity_update',

  // Intelligent System Events
  INTELLIGENT_ANALYSIS: 'intelligentAnalysis',
  PERSONALIZED_SUGGESTIONS: 'personalizedSuggestions',
  CORRECTION_RECORDED: 'correctionRecorded',
  SATISFACTION_RECORDED: 'satisfactionRecorded',
  PERMISSION_PROCESSED: 'permissionProcessed',
  LEARNING_INSIGHTS: 'learningInsights',

  // Legacy tool events (kept for compatibility)
  TOOL_EXECUTION_START: 'toolExecutionStart',
  TOOL_EXECUTION_COMPLETE: 'toolExecutionComplete',

  // Webview to Extension
  GET_AVAILABLE_MODELS: 'getAvailableModels',
  SEND_MESSAGE: 'sendMessage',
  CONTINUE_RESPONSE: 'continueResponse',
  CANCEL_STREAMING: 'cancelStreaming',
  SWITCH_MODEL: 'switchModel',
  NEW_CONVERSATION: 'newConversation',
  SELECT_CONVERSATION: 'selectConversation',
  CLOSE_CONVERSATION: 'closeConversation',
  GET_CONTEXT_USAGE: 'getContextUsage',
  CREATE_TAB: 'createTab',
  SWITCH_TAB: 'switchTab',
  CLOSE_TAB: 'closeTab',

  // Intelligent System Requests
  INTELLIGENT_ANALYSIS_REQUEST: 'intelligentAnalysis',
  USER_CORRECTION: 'userCorrection',
  USER_SATISFACTION: 'userSatisfaction',
  PERMISSION_RESPONSE: 'permissionResponse',
  GET_LEARNING_INSIGHTS: 'getLearningInsights',

  // Spec Workflow Messages
  CREATE_SPEC_REQUEST: 'createSpecRequest',
  SPEC_CREATED: 'specCreated',
  SPEC_GENERATION_PROGRESS: 'specGenerationProgress',
  SPEC_GENERATION_ERROR: 'specGenerationError',
  GET_SPECS_LIST: 'getSpecsList',
  SPECS_LIST: 'specsList',
  EXECUTE_SPEC_TASKS: 'executeSpecTasks',
  SPEC_TASK_PROGRESS: 'specTaskProgress',
  DELETE_SPEC: 'deleteSpec',
  SPEC_DELETED: 'specDeleted',
  DUPLICATE_SPEC: 'duplicateSpec',
  SPEC_DUPLICATED: 'specDuplicated',
  OPEN_SPEC_DASHBOARD: 'openSpecDashboard',

  // Spec Editor Messages
  GET_SPEC_DOCUMENT: 'getSpecDocument',
  SPEC_DOCUMENT_CONTENT: 'specDocumentContent',
  SAVE_SPEC_DOCUMENT: 'saveSpecDocument',
  SPEC_DOCUMENT_SAVED: 'specDocumentSaved',
  VALIDATE_SPEC_DOCUMENT: 'validateSpecDocument',
  SPEC_DOCUMENT_VALIDATED: 'specDocumentValidated',

  // Execution Progress Messages
  GET_EXECUTION_PROGRESS: 'getExecutionProgress',
  EXECUTION_PROGRESS_UPDATE: 'executionProgressUpdate',
  PAUSE_EXECUTION: 'pauseExecution',
  RESUME_EXECUTION: 'resumeExecution',
  STOP_EXECUTION: 'stopExecution',
  EXECUTION_PAUSED: 'executionPaused',
  EXECUTION_RESUMED: 'executionResumed',
  EXECUTION_STOPPED: 'executionStopped',
} as const;

/**
 * Available AI Models
 * Only includes models with full native tool calling support
 */
export const MODELS = {
  QWEN3_CODER: 'qwen3-coder:480b-cloud',
  GPT_OSS_20B: 'gpt-oss:20b-cloud',
  GPT_OSS_120B: 'gpt-oss:120b-cloud',
} as const;

/**
 * Model Context Window Configurations
 * Uses 85% of context window, reserves 15% as breathing room
 */
export const MODEL_CONTEXT_CONFIGS = {
  [MODELS.QWEN3_CODER]: {
    contextWindow: 262000,
    usableContext: Math.floor(262000 * 0.85), // 222,700 tokens
    maxUserPrompt: Math.floor(262000 * 0.85 * 0.6), // 133,620 tokens
    maxAIResponse: Math.floor(262000 * 0.85 * 0.4), // 89,080 tokens
    maxPrompts: 400,
    keepRecentMessages: 15,
  },
  [MODELS.GPT_OSS_120B]: {
    contextWindow: 128000,
    usableContext: Math.floor(128000 * 0.85), // 108,800 tokens
    maxUserPrompt: Math.floor(128000 * 0.85 * 0.6), // 65,280 tokens
    maxAIResponse: Math.floor(128000 * 0.85 * 0.4), // 43,520 tokens
    maxPrompts: 300,
    keepRecentMessages: 12,
  },
  [MODELS.GPT_OSS_20B]: {
    contextWindow: 128000,
    usableContext: Math.floor(128000 * 0.85), // 108,800 tokens
    maxUserPrompt: Math.floor(128000 * 0.85 * 0.6), // 65,280 tokens
    maxAIResponse: Math.floor(128000 * 0.85 * 0.4), // 43,520 tokens
    maxPrompts: 300,
    keepRecentMessages: 12,
  },
} as const;

/**
 * Get context configuration for a model
 */
export function getModelContextConfig(modelId: string) {
  return (
    MODEL_CONTEXT_CONFIGS[modelId as keyof typeof MODEL_CONTEXT_CONFIGS] || {
      contextWindow: 128000,
      usableContext: Math.floor(128000 * 0.85),
      maxUserPrompt: Math.floor(128000 * 0.85 * 0.6),
      maxAIResponse: Math.floor(128000 * 0.85 * 0.4),
      maxPrompts: 250,
      keepRecentMessages: 10,
    }
  );
}

/**
 * Default model to use when extension initializes
 * Using GPT OSS 120B for best overall performance with full tool calling support
 */
export const DEFAULT_MODEL = MODELS.GPT_OSS_120B;

/**
 * All available model IDs as an array
 */
export const AVAILABLE_MODELS = Object.values(MODELS);

/**
 * Model display names
 */
export const MODEL_NAMES = {
  [MODELS.QWEN3_CODER]: 'Qwen3 Coder',
  [MODELS.GPT_OSS_20B]: 'GPT OSS 20B',
  [MODELS.GPT_OSS_120B]: 'GPT OSS 120B',
} as const;

/**
 * Model descriptions
 */
export const MODEL_DESCRIPTIONS = {
  [MODELS.QWEN3_CODER]:
    'Specialized code generation and analysis model optimized for programming tasks',
  [MODELS.GPT_OSS_20B]: 'Lightweight general reasoning model for quick responses',
  [MODELS.GPT_OSS_120B]: 'General reasoning and problem-solving model for complex tasks',
} as const;

/**
 * Model specializations and use cases
 */
export const MODEL_USE_CASES = {
  [MODELS.QWEN3_CODER]: ['code-generation', 'debugging', 'refactoring', 'code-review'],
  [MODELS.GPT_OSS_20B]: ['quick-questions', 'simple-tasks', 'general-chat'],
  [MODELS.GPT_OSS_120B]: ['architecture', 'problem-solving', 'documentation', 'planning'],
} as const;

/**
 * All models now support full native tool calling
 * This array is kept for future reference but is currently empty
 */
export const LIMITED_TOOL_CALLING_MODELS = [] as const;

/**
 * Ollama Configuration
 */
export const OLLAMA_CONFIG = {
  DEFAULT_ENDPOINT: 'http://localhost:11434',
  CONNECTION_TIMEOUT: 30000, // 30 seconds
  REQUEST_TIMEOUT: 60000, // 60 seconds
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000, // 1 second
} as const;

/**
 * UI Configuration
 */
export const UI_CONFIG = {
  DEFAULT_THEME: 'auto',
  ANIMATIONS_ENABLED: true,
  MESSAGE_TIMEOUT: 30000, // 30 seconds
  STREAMING_DELAY: 50, // milliseconds between tokens
} as const;

/**
 * Feature Flags
 */
export const FEATURES = {
  AUTOPILOT_ENABLED: false,
} as const;

/**
 * Extension Configuration Keys
 */
export const CONFIG_KEYS = {
  OLLAMA_ENDPOINT: 'kenikool-forge.ollama.endpoint',
  OLLAMA_DEFAULT_MODEL: 'kenikool-forge.ollama.defaultModel',
  UI_THEME: 'kenikool-forge.ui.theme',
  UI_ANIMATIONS: 'kenikool-forge.ui.animations',
  FEATURES_AUTOPILOT: 'kenikool-forge.features.autopilot',
} as const;

/**
 * Command IDs
 */
export const COMMANDS = {
  OPEN_CHAT: 'kenikool-forge.openChat',
  NEW_CONVERSATION: 'kenikool-forge.newConversation',
  SELECT_MODEL: 'kenikool-forge.selectModel',
  ASK_AI: 'kenikool-forge.askAI',
  SHOW_SETTINGS: 'kenikool-forge.showSettings',
  TOGGLE_AUTOPILOT: 'kenikool-forge.toggleAutopilot',
  // Spec Workflow Commands
  CREATE_SPEC: 'kenikool-forge.createSpec',
  GENERATE_REQUIREMENTS: 'kenikool-forge.generateRequirements',
  GENERATE_DESIGN: 'kenikool-forge.generateDesign',
  GENERATE_TASKS: 'kenikool-forge.generateTasks',
  LIST_SPECS: 'kenikool-forge.listSpecs',
  VALIDATE_REQUIREMENTS: 'kenikool-forge.validateRequirements',
  OPEN_SPEC_DASHBOARD: 'kenikool-forge.openSpecDashboard',
} as const;

/**
 * View IDs
 */
export const VIEWS = {
  CHAT_VIEW: 'kenikool-forge.chatView',
  ACTIVITY_VIEW: 'kenikool-forge.activityView',
} as const;

/**
 * Storage Keys
 */
export const STORAGE_KEYS = {
  CONVERSATIONS: 'conversations',
  ACTIVE_CONVERSATION_ID: 'activeConversationId',
  LAST_USED_MODEL: 'lastUsedModel',
} as const;
