/**
 * Message Handler - Orchestrates all webview message processing
 * Routes messages from webview to appropriate handlers
 */

import * as path from 'path';
import * as vscode from 'vscode';
import { ToolRegistry } from '../../core/ToolRegistry';
import { OllamaClient } from '../../core/ollama/OllamaClient';
import { MESSAGE_TYPES } from '../../shared/constants';
import { WebviewMessage } from '../../shared/types';
import { ConfigurationManager } from '../ConfigurationManager';
import { ConversationManager } from '../ConversationManager';
import { ConversationTabSystem } from '../ConversationTabSystem';
import { WebviewViewProvider } from '../WebviewViewProvider';
import { ConversationHandlers } from './ConversationHandlers';
import { ModelHandlers } from './ModelHandlers';
import { StreamingHandler } from './StreamingHandler';
import { TabHandlers } from './TabHandlers';

/**
 * MessageHandler orchestrates all webview message processing
 * Routes messages to appropriate handlers based on message type
 */
export class MessageHandler {
  private _tabHandlers: TabHandlers;
  private _conversationHandlers: ConversationHandlers;
  private _modelHandlers: ModelHandlers;
  private _streamingHandler: StreamingHandler;
  private _activeModel: string | null = null;
  private _readFilesInConversation: Set<string> = new Set(); // Track which files have been read in this conversation

  constructor(
    private _tabSystem: ConversationTabSystem,
    private _conversationManager: ConversationManager,
    private _webviewViewProvider: WebviewViewProvider,
    private _ollamaClient: OllamaClient,
    private _configurationManager: ConfigurationManager,
    private _toolSystem?: any // Optional tool system, will be injected if available
  ) {
    // Initialize all handlers
    this._tabHandlers = new TabHandlers(this._tabSystem, this._webviewViewProvider);
    this._conversationHandlers = new ConversationHandlers(
      this._conversationManager,
      this._webviewViewProvider
    );
    this._modelHandlers = new ModelHandlers(
      this._ollamaClient,
      this._webviewViewProvider,
      this._configurationManager
    );
    // Initialize StreamingHandler with all required dependencies
    this._streamingHandler = new StreamingHandler(
      this._ollamaClient,
      this._toolSystem || ({} as any), // Use empty object if tool system not available
      this._tabSystem,
      this._webviewViewProvider,
      this._configurationManager
    );
  }

  /**
   * Handle message from webview
   */
  public async handleMessage(message: WebviewMessage): Promise<void> {
    try {
      console.log('[MessageHandler] Processing message:', message.type);

      // Handle special initialization message
      if (message.type === 'ready') {
        await this._sendInitialData();
        return;
      }

      // Route to appropriate handler based on message type
      switch (message.type) {
        // Tab operations
        case 'createTab':
          await this._tabHandlers.handleCreateTab(message.payload, this._activeModel);
          break;

        case 'switchTab':
          await this._tabHandlers.handleSwitchTab(message.payload);
          break;

        case 'closeTab':
          await this._tabHandlers.handleCloseTab(message.payload);
          break;

        // Message sending - stream response from AI
        case MESSAGE_TYPES.SEND_MESSAGE:
          await this._handleSendMessage(message.payload);
          break;

        // Conversation operations
        case MESSAGE_TYPES.NEW_CONVERSATION:
          await this._conversationHandlers.handleNewConversation(
            message.payload,
            this._activeModel
          );
          break;

        case MESSAGE_TYPES.SELECT_CONVERSATION:
          await this._conversationHandlers.handleSelectConversation(message.payload);
          break;

        case MESSAGE_TYPES.CLOSE_CONVERSATION:
          await this._conversationHandlers.handleCloseConversation(message.payload);
          break;

        case MESSAGE_TYPES.GET_CONTEXT_USAGE:
          await this._conversationHandlers.handleGetContextUsage(message.payload);
          break;

        // Model operations
        case MESSAGE_TYPES.GET_AVAILABLE_MODELS:
          await this._modelHandlers.handleGetAvailableModels();
          break;

        case MESSAGE_TYPES.SWITCH_MODEL:
          this._activeModel = (message.payload as any)?.modelId || this._activeModel;
          await this._modelHandlers.handleSwitchModel(message.payload, (conversationId: string) =>
            this._conversationHandlers.sendContextUsageUpdate(conversationId)
          );
          break;

        case 'checkModelHealth':
          await this._modelHandlers.handleCheckModelHealth(message.payload);
          break;

        case 'preloadModel':
          await this._modelHandlers.handlePreloadModel(message.payload);
          break;

        // Streaming operations
        case 'cancelStreaming':
          await this._streamingHandler.handleCancelStreaming();
          break;

        // Get active tab messages (for UI refresh after tool execution)
        case 'getActiveTabMessages':
          await this._handleGetActiveTabMessages();
          break;

        default:
          console.log('[MessageHandler] Unhandled message type:', message.type);
      }
    } catch (error) {
      console.error('[MessageHandler] Error handling message:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  }

  /**
   * Send initial data to webview when it becomes ready
   * This is called when webview sends "ready" message
   */
  private async _sendInitialData(): Promise<void> {
    try {
      console.log('[MessageHandler] Sending initial data to webview');

      // Send tabs
      const tabs = this._tabSystem.getTabs();
      const activeTabId = this._tabSystem.getActiveTabId();

      console.log('[MessageHandler] Sending tabs:', tabs.length, 'tabs, active:', activeTabId);

      await this._webviewViewProvider.sendTabsUpdate(tabs, activeTabId || '');

      // Send messages from active tab
      const messages = this._tabSystem.getActiveTabMessages();
      await this._webviewViewProvider.postMessage({
        type: 'loadedMessages',
        payload: { messages },
      });

      // Send available models
      const models = await this._ollamaClient.getAvailableModels();
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.AVAILABLE_MODELS,
        payload: models,
      });

      // Set default model if not already set
      if (!this._activeModel && models.length > 0) {
        // Use GPT OSS 120B as default if available, otherwise use first model
        const defaultModel = models.find((m: any) => m.id === 'gpt-oss:120b-cloud') || models[0];
        if (defaultModel) {
          this._activeModel = defaultModel.id;
          console.log('[MessageHandler] Set default model to:', this._activeModel);
        }
      }

      console.log('[MessageHandler] Initial data sent successfully');
    } catch (error) {
      console.error('[MessageHandler] Error sending initial data:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to send initial data',
        },
      });
    }
  }

  /**
   * Set active model
   */
  public setActiveModel(modelId: string): void {
    this._activeModel = modelId;
  }

  /**
   * Get active model
   */
  public getActiveModel(): string | null {
    return this._activeModel;
  }

  /**
   * Get open file context - Hidden Observation Strategy
   * Returns formatted context about the open file for the AI without flooding chat messages
   */
  private async _getOpenFileContext(): Promise<string | null> {
    try {
      const activeEditor = vscode.window.activeTextEditor;
      if (!activeEditor) {
        console.log('[MessageHandler] No active editor - file may be too large (>5MB) or binary');
        return null;
      }

      const document = activeEditor.document;
      const filePath = document.uri.fsPath;
      const fileName = path.basename(filePath);
      const languageId = document.languageId;
      const lineCount = document.lineCount;

      if (this._readFilesInConversation.has(filePath)) {
        console.log(
          `[MessageHandler] File ${fileName} already read in this conversation, skipping`
        );
        return null;
      }

      this._readFilesInConversation.add(filePath);

      // Hidden observation formatting for Kiro (Metadata only)
      let context = `[SYSTEM_OBSERVATION_START]\n`;
      context += `FILE_OPEN: "${fileName}"\n`;
      context += `LANGUAGE: ${languageId}\n`;
      context += `LINE_COUNT: ${lineCount}\n`;
      context += `[SYSTEM_OBSERVATION_END]\n`;
      context += `INSTRUCTION: Start by announcing the file you see open in the workspace. Be conversational and proactive. Do not dump the code back unless specifically asked.`;

      return context;
    } catch (error) {
      console.error('[MessageHandler] Error getting open file context:', error);
      return null;
    }
  }

  /**
   * Handle send message - stream response from AI
   */
  private async _handleSendMessage(payload: unknown): Promise<void> {
    console.log('[MessageHandler] 🔵 _handleSendMessage called');
    console.log('[MessageHandler] 🔵 Stack trace:', new Error().stack);

    try {
      const { content } = payload as { content: string };

      if (!content || !content.trim()) {
        throw new Error('Message content is empty');
      }

      const activeTabId = this._tabSystem.getActiveTabId();
      if (!activeTabId) {
        throw new Error('No active tab');
      }

      const openFileContext = await this._getOpenFileContext();

      // Add user message to state
      this._tabSystem.addMessage({
        role: 'user',
        content: content.trim(),
      });

      // Create a shallow copy of messages to keep observation out of the UI
      let messages = [...this._tabSystem.getActiveTabMessages()];

      // Inject the hidden observation message if available
      if (openFileContext) {
        messages.splice(messages.length - 1, 0, {
          id: `system-${Date.now()}-observation`,
          role: 'system' as const,
          content: openFileContext,
          timestamp: new Date().toISOString(),
        } as any);
        console.log('[MessageHandler] Added open file context as system observation');
      }

      // Get workspace root context and prepend it to messages
      const workspaceRoot = this._ollamaClient.getWorkspaceRoot();
      if (workspaceRoot) {
        const workspaceContextMessage = {
          id: `system-${Date.now()}-workspace`,
          role: 'system' as const,
          content: `WORKSPACE ROOT: ${workspaceRoot}\nAll file paths in this request are relative to this workspace root. Use relative paths for all file operations.`,
          timestamp: new Date().toISOString(),
        } as any;
        messages = [workspaceContextMessage, ...messages];
        console.log(`[MessageHandler] Added workspace root context: ${workspaceRoot}`);
      }

      // Prepend Kiro Personas/Instruction at the very top
      const kiroInstruction = {
        id: `system-${Date.now()}-instruction`,
        role: 'system' as const,
        content: `You are Kenikool Forge. 
        - Always start by announcing what you are doing (e.g., "Scanning your workspace...", "Analyzing ${path.basename(vscode.window.activeTextEditor?.document.fileName || 'file')}").
        - Keep responses conversational, helpful, and proactive with improvements.
        - NEVER output or print back the full file content unless specifically asked to write or rewrite code.
        - Focus on providing enhancements, code-quality insights, and architectural reviews.`,
        timestamp: new Date().toISOString(),
      } as any;
      messages.unshift(kiroInstruction);

      const modelId = this._activeModel || 'qwen3-coder:480b-cloud';
      const toolDefinitions = this._toolSystem
        ? ToolRegistry.getToolDefinitionsForOllama(this._toolSystem)
        : [];

      await this._streamingHandler.streamResponseWithTools(
        { messages, model: modelId, stream: true },
        toolDefinitions,
        activeTabId
      );
    } catch (error) {
      console.error('[MessageHandler] Error handling send message:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to send message',
        },
      });
    }
  }

  /**
   * Handle get active tab messages - refresh UI after tool execution
   */
  private async _handleGetActiveTabMessages(): Promise<void> {
    try {
      console.log('[MessageHandler] Refreshing active tab messages');

      // Get messages from active tab
      const messages = this._tabSystem.getActiveTabMessages();

      // Send updated messages to webview
      await this._webviewViewProvider.postMessage({
        type: 'loadedMessages',
        payload: { messages },
      });

      console.log(`[MessageHandler] Sent ${messages.length} messages to webview`);
    } catch (error) {
      console.error('[MessageHandler] Error getting active tab messages:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to refresh messages',
        },
      });
    }
  }
}
