/**
 * Webview-specific constants
 * These constants are used by the React webview and must be kept in sync with extension constants
 */

/**
 * Message types for webview-extension communication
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
  STREAM_CHUNK: 'streamChunk',
  STREAM_COMPLETE: 'streamComplete',
  ERROR: 'error',

  // Modern Tool Execution Status Events
  TOOL_STATUS_UPDATE: 'toolStatusUpdate',
  THINKING_STATUS: 'thinkingStatus',
  ACTION_ANNOUNCEMENT: 'actionAnnouncement',
  TOOL_PROGRESS: 'toolProgress',

  // Legacy tool events (kept for compatibility)
  TOOL_EXECUTION_START: 'toolExecutionStart',
  TOOL_EXECUTION_COMPLETE: 'toolExecutionComplete',

  // Webview to Extension
  GET_AVAILABLE_MODELS: 'getAvailableModels',
  SEND_MESSAGE: 'sendMessage',
  SWITCH_MODEL: 'switchModel',
  NEW_CONVERSATION: 'newConversation',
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
 * Default model to use when extension initializes
 * Using GPT OSS 120B for best overall performance with full tool calling support
 */
export const DEFAULT_MODEL = MODELS.GPT_OSS_120B;

/**
 * UI Configuration
 */
export const UI_CONFIG = {
  DEFAULT_THEME: 'auto',
  ANIMATIONS_ENABLED: true,
  MESSAGE_TIMEOUT: 300000, // 5 minutes (300 seconds)
  STREAMING_DELAY: 50, // milliseconds between tokens
} as const;
