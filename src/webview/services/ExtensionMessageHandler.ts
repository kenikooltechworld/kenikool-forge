/**
 * Extension Message Handler Service
 * Handles all messages from the extension and updates the store
 */

import { ThemeInfo, WebviewMessage } from '../../shared/types';
import { AppInitializer } from './AppInitializer';
import { StateManager } from './StateManager';

export class ExtensionMessageHandler {
  private static instance: ExtensionMessageHandler;
  private stateManager: StateManager;
  private appInitializer: AppInitializer;

  private constructor() {
    this.stateManager = StateManager.getInstance();
    this.appInitializer = AppInitializer.getInstance();
  }

  public static getInstance(): ExtensionMessageHandler {
    if (!ExtensionMessageHandler.instance) {
      ExtensionMessageHandler.instance = new ExtensionMessageHandler();
    }
    return ExtensionMessageHandler.instance;
  }

  public handle(message: WebviewMessage): void {
    try {
      console.log('Received message from extension:', message.type);
      // Get the store hook (with all actions)
      const store = this.stateManager.getStore();

      switch (message.type) {
        case 'themeChanged':
          this.handleThemeChanged(message, store);
          break;

        case 'configurationChanged':
          console.log('Configuration changed:', message.payload);
          break;

        case 'modelSwitched':
          this.handleModelSwitched(message, store);
          break;

        case 'modelConnectionStatus':
          this.handleModelConnectionStatus(message, store);
          break;

        case 'availableModels':
          this.handleAvailableModels(message, store);
          break;

        case 'modelHealthChecked':
          this.handleModelHealthChecked(message, store);
          break;

        case 'conversationCreated':
          this.handleConversationCreated(message, store);
          break;

        case 'conversationUpdated':
          this.handleConversationUpdated(message, store);
          break;

        case 'conversationDeleted':
          this.handleConversationDeleted(message, store);
          break;

        case 'contextUsageUpdated':
          this.handleContextUsageUpdated(message, store);
          break;

        case 'conversationSummarized':
          this.handleConversationSummarized(message, store);
          break;

        case 'loadedMessages':
          this.handleLoadedMessages(message, store);
          break;

        case 'tabsUpdate':
          this.handleTabsUpdate(message, store);
          break;

        case 'streamChunk':
        case 'stream_chunk':
          // Streaming messages are handled by ChatInterface directly via window.addEventListener
          break;

        case 'streamComplete':
        case 'stream_complete':
          // Streaming completion is handled by ChatInterface directly via window.addEventListener
          break;

        case 'stream_cancelled':
          // Cancellation handled by ChatInterface directly
          break;

        case 'tokenUsageUpdate':
        case 'token_usage_update':
          this.handleTokenUsageUpdate(message, store);
          break;

        case 'toolStatusUpdate':
        case 'tool_status_update':
          this.handleToolStatusUpdate(message, store);
          break;

        case 'thinkingStatus':
        case 'thinking_status':
        case 'thinkingStateUpdate':
          this.handleThinkingStatus(message, store);
          break;

        case 'actionAnnouncement':
        case 'action_announcement':
          this.handleActionAnnouncement(message, store);
          break;

        case 'toolProgress':
        case 'tool_progress':
          this.handleToolProgress(message, store);
          break;

        case 'activity_update':
        case 'activityUpdate':
          // Activity updates are informational — no store update needed
          break;

        case 'error':
          this.handleError(message, store);
          break;

        default:
          console.log('Unhandled message type:', message.type);
      }
    } catch (error) {
      console.error('Error handling extension message:', error);
    }
  }

  private handleThemeChanged(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const newTheme = message.payload as ThemeInfo;
        const themeMapping: Record<string, 'light' | 'dark' | 'auto'> = {
          'vscode-dark': 'dark',
          'vscode-light': 'light',
          'vscode-high-contrast': 'dark',
          'vscode-high-contrast-light': 'light',
        };
        const mappedTheme = themeMapping[newTheme.kind] || 'auto';
        store.getState().setTheme(mappedTheme);
        this.appInitializer.applyTheme(newTheme);
      }
    } catch (error) {
      console.error('Error handling theme change:', error);
    }
  }

  private handleModelSwitched(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { modelId, modelInfo } = message.payload as any;
        console.log(`Active model changed to: ${modelId}`);
        store.getState().setActiveModel(modelId);
        if (modelInfo) {
          store.getState().addNotification({
            type: 'info',
            title: 'Model Switched',
            message: `Now using ${modelId} for AI assistance`,
          });
        }
      }
    } catch (error) {
      console.error('Error handling model switch:', error);
    }
  }

  private handleModelConnectionStatus(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { modelId, status } = message.payload as any;
        console.log(`Model ${modelId} connection status: ${status}`);
        store.getState().updateModelStatus(modelId, {
          status: status === 'connected' ? 'available' : 'error',
          lastChecked: new Date(),
        });
      }
    } catch (error) {
      console.error('Error handling model connection status:', error);
    }
  }

  private handleAvailableModels(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && Array.isArray(message.payload)) {
        const models = message.payload as any[];
        console.log('Available models received:', models.length);
        store.getState().setAvailableModels(models);
      }
    } catch (error) {
      console.error('Error handling available models:', error);
    }
  }

  private handleModelHealthChecked(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { modelId, health } = message.payload as any;
        console.log(`Model health check for ${modelId}:`, health);
        store.getState().updateModelStatus(modelId, {
          status: health.isHealthy ? 'available' : 'error',
          lastChecked: new Date(),
          error: health.error,
        });
        if (!health.isHealthy) {
          store.getState().addNotification({
            type: 'warning',
            title: 'Model Health Check',
            message: `${modelId}: ${health.error || 'Model is not healthy'}`,
          });
        }
      }
    } catch (error) {
      console.error('Error handling model health check:', error);
    }
  }

  private handleConversationCreated(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { conversation, activeConversationId } = message.payload as any;
        store.setState((state: any) => {
          state.conversations.conversations[conversation.id] = {
            ...conversation,
            createdAt: new Date(conversation.createdAt),
            updatedAt: new Date(conversation.updatedAt),
            lastMessageAt: new Date(conversation.lastMessageAt),
          };
          state.conversations.activeConversationId = activeConversationId;
        });
      }
    } catch (error) {
      console.error('Error handling conversation created:', error);
    }
  }

  private handleConversationUpdated(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { conversation, activeConversationId } = message.payload as any;
        store.setState((state: any) => {
          state.conversations.conversations[conversation.id] = {
            ...conversation,
            createdAt: new Date(conversation.createdAt),
            updatedAt: new Date(conversation.updatedAt),
            lastMessageAt: new Date(conversation.lastMessageAt),
          };
          if (activeConversationId) {
            state.conversations.activeConversationId = activeConversationId;
          }
        });
        if (activeConversationId) {
          this.appInitializer.announceToScreenReader(
            `Switched to conversation: ${conversation.title}`
          );
        }
      }
    } catch (error) {
      console.error('Error handling conversation updated:', error);
    }
  }

  private handleConversationDeleted(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { conversationId, activeConversationId } = message.payload as any;
        store.setState((state: any) => {
          delete state.conversations.conversations[conversationId];
          if (activeConversationId) {
            state.conversations.activeConversationId = activeConversationId;
          } else {
            state.conversations.activeConversationId = null;
          }
        });
      }
    } catch (error) {
      console.error('Error handling conversation deleted:', error);
    }
  }

  private handleContextUsageUpdated(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { conversationId, usage } = message.payload as any;
        store.getState().updateContextUsage(conversationId, usage);
      }
    } catch (error) {
      console.error('Error handling context usage updated:', error);
    }
  }

  private handleConversationSummarized(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        store.getState().addNotification({
          type: 'info',
          title: 'Conversation Summarized',
          message:
            'Your conversation has been summarized to preserve context. Recent messages are kept in full.',
        });
      }
    } catch (error) {
      console.error('Error handling conversation summarized:', error);
    }
  }

  private handleLoadedMessages(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { messages } = message.payload as any;
        console.log('Loaded messages for active tab:', messages.length);

        // CRITICAL FIX: Clear streaming state when messages are loaded.
        // This handles the case where stream_complete fired but isStreaming
        // was never cleared (e.g. after a tab switch).
        store.setState((state: any) => {
          state.conversations.isStreaming = false;
          state.conversations.streamingMessageId = null;
        });

        // CRITICAL FIX: Clear all conversations and create one for the active tab
        // This ensures the UI only shows messages for the current tab
        store.setState((state: any) => {
          const activeTabId = state.ui.activeTabId;
          if (activeTabId) {
            // Clear all conversations first to ensure isolation
            state.conversations.conversations = {};

            // Create conversation for active tab with loaded messages
            state.conversations.conversations[activeTabId] = {
              id: activeTabId,
              title: 'Active Tab',
              messages: messages.map((msg: any) => ({
                ...msg,
                timestamp: new Date(msg.timestamp),
              })),
              createdAt: new Date(),
              updatedAt: new Date(),
              lastMessageAt: new Date(),
              model: 'gpt-oss:120b-cloud',
              promptCount: messages.filter((m: any) => m.role === 'user').length,
              estimatedTokens: messages.reduce(
                (total: number, msg: any) => total + Math.ceil(msg.content.length / 4),
                0
              ),
            };
            state.conversations.activeConversationId = activeTabId;

            console.log(
              `Set active conversation to tab ${activeTabId} with ${messages.length} messages`
            );
          }
        });
      }
    } catch (error) {
      console.error('Error handling loaded messages:', error);
    }
  }

  private handleTabsUpdate(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const { tabs, activeTabId } = message.payload as any;
        console.log('Updating tabs in store:', tabs.length, 'tabs, active:', activeTabId);

        // Update UI tabs using setState to properly notify Zustand subscribers
        store.setState((state: any) => {
          state.ui.tabs = tabs;
          state.ui.activeTabId = activeTabId;
        });

        // Also sync the active tab's messages into the conversations store
        // so the UI updates immediately without needing a tab switch
        if (activeTabId && Array.isArray(tabs)) {
          const activeTab = tabs.find((t: any) => t.id === activeTabId);
          if (activeTab && Array.isArray(activeTab.messages)) {
            store.setState((state: any) => {
              // CRITICAL: Always update the conversation with the latest messages from the tab
              // This ensures the UI shows the most recent state from the extension
              state.conversations.conversations[activeTabId] = {
                id: activeTabId,
                title: activeTab.title || 'Chat',
                messages: activeTab.messages.map((msg: any) => ({
                  ...msg,
                  timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
                })),
                createdAt: state.conversations.conversations[activeTabId]?.createdAt ?? new Date(),
                updatedAt: new Date(),
                lastMessageAt: new Date(),
                model: activeTab.model || 'gpt-oss:120b-cloud',
                promptCount: activeTab.promptCount ?? 0,
                estimatedTokens: activeTab.estimatedTokens ?? 0,
              };
              state.conversations.activeConversationId = activeTabId;

              // Clear streaming state when new messages arrive from the extension
              // This handles the case where stream_complete was missed
              const lastMsg = activeTab.messages[activeTab.messages.length - 1];
              if (lastMsg && lastMsg.role === 'assistant') {
                state.conversations.isStreaming = false;
                state.conversations.streamingMessageId = null;
              }
            });
          }
        }
      }
    } catch (error) {
      console.error('Error updating tabs in store:', error);
    }
  }

  private handleError(message: WebviewMessage, store: any): void {
    try {
      console.error('Error from extension:', message.payload);
      if (message.payload && typeof message.payload === 'object') {
        const { message: errorMessage } = message.payload as any;
        store.getState().addNotification({
          type: 'error',
          title: 'Error',
          message: errorMessage || 'An unknown error occurred',
        });
      }
    } catch (error) {
      console.error('Error handling error message:', error);
    }
  }

  private handleToolStatusUpdate(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const toolStatus = message.payload as any;
        console.log('Tool status update:', toolStatus);

        // Update tool status in store using the new actions
        const existingIndex = store
          .getState()
          .ui.toolStatuses.findIndex((ts: any) => ts.toolName === toolStatus.toolName);

        if (existingIndex >= 0) {
          store.getState().updateToolStatus(toolStatus.toolName, toolStatus);
        } else {
          store.getState().addToolStatus(toolStatus);
        }
      }
    } catch (error) {
      console.error('Error handling tool status update:', error);
    }
  }

  private handleThinkingStatus(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const thinkingStatus = message.payload as any;
        console.log('Thinking status:', thinkingStatus);

        // Update thinking status in store
        store.getState().setThinkingState(thinkingStatus);
      }
    } catch (error) {
      console.error('Error handling thinking status:', error);
    }
  }

  private handleActionAnnouncement(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const announcement = message.payload as any;
        console.log('Action announcement:', announcement);

        // Update announcements in store using the new actions
        const existingIndex = store
          .getState()
          .ui.announcements.findIndex((a: any) => a.id === announcement.id);

        if (existingIndex >= 0) {
          store.getState().updateAnnouncement(announcement.id, announcement);
        } else {
          store.getState().addAnnouncement(announcement);
        }
      }
    } catch (error) {
      console.error('Error handling action announcement:', error);
    }
  }

  private handleToolProgress(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const progress = message.payload as any;
        console.log('Tool progress:', progress);

        // Update tool progress in store
        store.getState().setToolProgress(progress);
      }
    } catch (error) {
      console.error('Error handling tool progress:', error);
    }
  }

  private handleTokenUsageUpdate(message: WebviewMessage, store: any): void {
    try {
      if (message.payload && typeof message.payload === 'object') {
        const tokenUsage = message.payload as any;
        console.log('Token usage update:', tokenUsage);
        // Token usage is handled by ChatInterface directly via window.addEventListener
        // This handler just prevents the "unhandled message" warning
      }
    } catch (error) {
      console.error('Error handling token usage update:', error);
    }
  }
}
