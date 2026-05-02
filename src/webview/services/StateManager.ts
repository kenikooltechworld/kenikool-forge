import { StateCreator, create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { DEFAULT_MODEL } from '../constants';

// Core application state interfaces
export interface UIState {
  theme: 'light' | 'dark' | 'auto';
  sidebarVisible: boolean;
  panelVisible: boolean;
  activeView: string;
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  tabs: any[];
  activeTabId: string | null;
  // Modern streaming UX state
  toolStatuses: ToolStatusItem[];
  announcements: ActionAnnouncementItem[];
  thinkingState: ThinkingState;
  toolProgress?: ToolProgressItem | undefined;
}

// Modern streaming UX interfaces
export interface ToolStatusItem {
  toolName: string;
  status: 'starting' | 'in_progress' | 'completed' | 'error';
  announcement: string;
  progress?: number;
  metadata?: {
    filePath?: string;
    operation?: string;
    duration?: number;
    error?: string;
  };
}

export interface ActionAnnouncementItem {
  id: string;
  type: 'tool_execution' | 'file_operation' | 'analysis' | 'generation';
  title: string;
  description?: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface ThinkingState {
  isThinking: boolean;
  message?: string;
  stage?: 'analyzing' | 'planning' | 'executing' | 'reviewing';
}

export interface ToolProgressItem {
  toolName: string;
  currentStep: number;
  totalSteps: number;
  stepDescription: string;
  overallProgress: number;
}

export interface ConversationState {
  conversations: Record<string, Conversation>; // Changed from Map to Record
  activeConversationId: string | null;
  isStreaming: boolean;
  streamingMessageId: string | null;
  contextUsage: Record<string, ContextUsageInfo>; // Added for context tracking
}

// Added for context usage tracking (Requirement 3.4, 3.5, 7.1-7.7)
export interface ContextUsageInfo {
  promptCount: number;
  maxPrompts: number;
  promptPercentage: number;
  estimatedTokens: number;
  maxTokens: number;
  tokenPercentage: number;
  warningLevel: 'safe' | 'warning' | 'critical';
}

export interface ModelState {
  availableModels: ModelInfo[];
  activeModel: string | null;
  modelStatus: Record<string, ModelStatus>;
  isConnecting: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt: Date; // Added for Requirement 8.1
  model: string;
  promptCount: number; // Added for Requirement 4.1
  estimatedTokens: number; // Added for Requirement 8.1
  summary?: string; // Added for Requirement 8.1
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
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
  tool_name?: string; // For tool role messages (AI context only, not displayed)
  // For assistant messages with inline tool execution boxes
  toolCalls?: ToolCall[];
}

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  contextWindow: number;
  maxTokens: number;
}

export interface ModelStatus {
  status: 'available' | 'loading' | 'error' | 'offline';
  lastChecked: Date;
  error?: string;
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  persistent?: boolean;
}

// Combined application state
export interface AppState {
  ui: UIState;
  conversations: ConversationState;
  models: ModelState;
}

// State actions interface
export interface AppActions {
  // UI actions
  setTheme: (theme: UIState['theme']) => void;
  toggleSidebar: () => void;
  togglePanel: () => void;
  setActiveView: (view: string) => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Conversation actions
  createConversation: (model: string) => string;
  setActiveConversation: (id: string | null) => void;
  addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => void;
  updateMessage: (conversationId: string, messageId: string, content: string) => void;
  deleteMessage: (conversationId: string, messageId: string) => void;
  deleteConversation: (id: string) => void;
  setStreaming: (isStreaming: boolean, messageId?: string) => void;
  updateContextUsage: (conversationId: string, usage: ContextUsageInfo) => void; // Added for context tracking

  // Model actions
  setAvailableModels: (models: ModelInfo[]) => void;
  setActiveModel: (modelId: string | null) => void;
  updateModelStatus: (modelId: string, status: ModelStatus) => void;
  setConnecting: (connecting: boolean) => void;

  // Tab actions
  setTabs: (tabs: any[], activeTabId: string | null) => void;
  setActiveTabId: (tabId: string | null) => void;

  // Modern streaming UX actions
  addToolStatus: (toolStatus: ToolStatusItem) => void;
  updateToolStatus: (toolName: string, updates: Partial<ToolStatusItem>) => void;
  clearToolStatuses: () => void;
  addAnnouncement: (announcement: ActionAnnouncementItem) => void;
  updateAnnouncement: (id: string, updates: Partial<ActionAnnouncementItem>) => void;
  removeAnnouncement: (id: string) => void;
  clearAnnouncements: () => void;
  setThinkingState: (thinkingState: ThinkingState) => void;
  setToolProgress: (progress: ToolProgressItem | undefined) => void;
}

// Complete store interface
export interface AppStore extends AppState, AppActions {}

export class StateManager {
  private static instance: StateManager;
  private store: any; // Using any to avoid complex Zustand typing issues

  private constructor() {
    this.store = this.createStore();
  }

  public static getInstance(): StateManager {
    if (!StateManager.instance) {
      StateManager.instance = new StateManager();
    }
    return StateManager.instance;
  }

  public getStore() {
    return this.store;
  }

  private createStore() {
    const stateCreator: StateCreator<
      AppStore,
      [
        ['zustand/devtools', never],
        ['zustand/immer', never],
        ['zustand/subscribeWithSelector', never],
      ],
      [],
      AppStore
    > = (set, get) => ({
      // Initial state
      ui: {
        theme: 'auto',
        sidebarVisible: true,
        panelVisible: false,
        activeView: 'chat',
        notifications: [],
        isLoading: false,
        error: null,
        tabs: [],
        activeTabId: null,
        // Modern streaming UX state
        toolStatuses: [],
        announcements: [],
        thinkingState: {
          isThinking: false,
        },
        toolProgress: undefined,
      },
      conversations: {
        conversations: {},
        activeConversationId: null,
        isStreaming: false,
        streamingMessageId: null,
        contextUsage: {}, // Initialize context usage tracking
      },
      models: {
        availableModels: [],
        activeModel: DEFAULT_MODEL,
        modelStatus: {},
        isConnecting: false,
      },

      // UI actions
      setTheme: theme =>
        set(state => {
          state.ui.theme = theme;
        }),

      toggleSidebar: () =>
        set(state => {
          state.ui.sidebarVisible = !state.ui.sidebarVisible;
        }),

      togglePanel: () =>
        set(state => {
          state.ui.panelVisible = !state.ui.panelVisible;
        }),

      setActiveView: view =>
        set(state => {
          state.ui.activeView = view;
        }),

      addNotification: notification =>
        set(state => {
          const newNotification: Notification = {
            ...notification,
            id: `notification-${Date.now()}-${Math.random()}`,
            timestamp: new Date(),
          };
          state.ui.notifications.push(newNotification);
        }),

      removeNotification: id =>
        set(state => {
          state.ui.notifications = state.ui.notifications.filter((n: Notification) => n.id !== id);
        }),

      setLoading: loading =>
        set(state => {
          state.ui.isLoading = loading;
        }),

      setError: error =>
        set(state => {
          state.ui.error = error;
        }),

      // Conversation actions
      createConversation: model => {
        const id = `conversation-${Date.now()}-${Math.random()}`;
        const now = new Date();

        set(state => {
          state.conversations.conversations[id] = {
            id,
            title: 'New Conversation',
            messages: [],
            createdAt: now,
            updatedAt: now,
            lastMessageAt: now, // Initialize lastMessageAt
            model,
            promptCount: 0, // Initialize prompt counter
            estimatedTokens: 0, // Initialize token counter
            summary: '', // Initialize summary as empty string
          };
          state.conversations.activeConversationId = id;
        });

        return id;
      },

      setActiveConversation: id =>
        set(state => {
          state.conversations.activeConversationId = id;
        }),

      addMessage: (conversationId, message) =>
        set(state => {
          const conversation = state.conversations.conversations[conversationId];
          if (conversation) {
            const now = new Date();
            const newMessage = {
              ...message,
              id: `message-${Date.now()}-${Math.random()}`,
              timestamp: now,
            };

            conversation.messages.push(newMessage);
            conversation.updatedAt = now;
            conversation.lastMessageAt = now; // Update lastMessageAt

            // Update prompt count for user messages
            if (message.role === 'user') {
              conversation.promptCount += 1;

              // Generate title from first user message
              if (conversation.promptCount === 1 && conversation.title === 'New Conversation') {
                const titleContent = message.content.substring(0, 50);
                conversation.title =
                  titleContent.length === 50 ? `${titleContent}...` : titleContent;
              }
            }

            // Simple token estimation (4 chars per token)
            conversation.estimatedTokens += Math.ceil(message.content.length / 4);
          }
        }),

      updateMessage: (conversationId, messageId, content) =>
        set(state => {
          const conversation = state.conversations.conversations[conversationId];
          if (conversation) {
            const message = conversation.messages.find((m: Message) => m.id === messageId);
            if (message) {
              message.content = content;
              message.timestamp = new Date(); // Update timestamp when edited
              conversation.updatedAt = new Date();
            }
          }
        }),

      deleteMessage: (conversationId, messageId) =>
        set(state => {
          const conversation = state.conversations.conversations[conversationId];
          if (conversation) {
            conversation.messages = conversation.messages.filter(
              (m: Message) => m.id !== messageId
            );
            conversation.updatedAt = new Date();
          }
        }),

      deleteConversation: id =>
        set(state => {
          delete state.conversations.conversations[id];
          if (state.conversations.activeConversationId === id) {
            state.conversations.activeConversationId = null;
          }
        }),

      setStreaming: (isStreaming, messageId) =>
        set(state => {
          state.conversations.isStreaming = isStreaming;
          state.conversations.streamingMessageId = messageId || null;
        }),

      // Model actions
      setAvailableModels: models =>
        set(state => {
          state.models.availableModels = models;
        }),

      setActiveModel: modelId =>
        set(state => {
          state.models.activeModel = modelId;
        }),

      updateModelStatus: (modelId, status) =>
        set(state => {
          state.models.modelStatus[modelId] = status;
        }),

      setConnecting: connecting =>
        set(state => {
          state.models.isConnecting = connecting;
        }),

      // Context usage tracking
      updateContextUsage: (conversationId, usage) =>
        set(state => {
          state.conversations.contextUsage[conversationId] = usage;
        }),

      // Tab actions
      setTabs: (tabs, activeTabId) =>
        set(state => {
          state.ui.tabs = tabs;
          state.ui.activeTabId = activeTabId;
        }),

      setActiveTabId: tabId =>
        set(state => {
          state.ui.activeTabId = tabId;
        }),

      // Modern streaming UX actions
      addToolStatus: toolStatus =>
        set(state => {
          state.ui.toolStatuses.push(toolStatus);
        }),

      updateToolStatus: (toolName, updates) =>
        set(state => {
          const toolStatus = state.ui.toolStatuses.find(ts => ts.toolName === toolName);
          if (toolStatus) {
            Object.assign(toolStatus, updates);
          }
        }),

      clearToolStatuses: () =>
        set(state => {
          state.ui.toolStatuses = [];
        }),

      addAnnouncement: announcement =>
        set(state => {
          state.ui.announcements.push(announcement);
        }),

      updateAnnouncement: (id, updates) =>
        set(state => {
          const announcement = state.ui.announcements.find(a => a.id === id);
          if (announcement) {
            Object.assign(announcement, updates);
          }
        }),

      removeAnnouncement: id =>
        set(state => {
          state.ui.announcements = state.ui.announcements.filter(a => a.id !== id);
        }),

      clearAnnouncements: () =>
        set(state => {
          state.ui.announcements = [];
        }),

      setThinkingState: thinkingState =>
        set(state => {
          state.ui.thinkingState = thinkingState;
        }),

      setToolProgress: progress =>
        set(state => {
          state.ui.toolProgress = progress ?? undefined;
        }),
    });

    const store = create<AppStore>()(
      devtools(subscribeWithSelector(immer(stateCreator)), {
        name: 'kenikool-forge-store',
        enabled: process.env.NODE_ENV === 'development',
      })
    );

    return store;
  }

  public subscribe<T>(
    selector: (state: AppStore) => T,
    callback: (value: T, previousValue: T) => void
  ) {
    return this.store.subscribe(selector, callback);
  }

  public getState(): AppStore {
    return this.store.getState();
  }

  public setState(partial: Partial<AppStore> | ((state: AppStore) => void)): void {
    this.store.setState(partial);
  }
}
