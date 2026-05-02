import { EventEmitter } from 'events';
import * as vscode from 'vscode';
import { OllamaClient } from '../core/ollama/OllamaClient';
import { getModelContextConfig } from '../shared/constants';
import { Message } from '../shared/types';
import { ConversationTabSystem } from './ConversationTabSystem';
import { SummarizationEngine } from './SummarizationEngine';

/**
 * Enhanced conversation data structure with context management
 * Implements Requirements 2, 3, 4, 8: Workspace persistence, context management, prompt counting, data structure
 */
export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string; // ISO string for serialization
  updatedAt: string; // ISO string for serialization
  lastMessageAt: string; // ISO string for serialization (Requirement 8.1)
  model: string;
  promptCount: number; // Count of user messages (Requirement 4.1)
  estimatedTokens: number; // Estimated total tokens (Requirement 8.1)
  summary?: string | undefined; // Optional conversation summary (Requirement 8.1)
}

/**
 * Workspace state structure for conversation persistence
 * Implements Requirement 8.2: Workspace state data structure
 */
export interface WorkspaceConversationState {
  conversations: Record<string, Conversation>; // Object mapping conversation IDs to conversation data
  activeConversationId: string | null; // String identifier of the Active_Conversation
  lastUpdated: string; // ISO timestamp of last update
}

/**
 * Enhanced Conversation Manager with workspace-specific persistence and context management
 * Implements Requirements 2, 3, 4, 8, 10, 11, 12: Workspace persistence, context management, prompt counting,
 * data structure, lifecycle management, integration, error handling
 */
export class ConversationManager extends EventEmitter {
  private _context: vscode.ExtensionContext;
  private _conversations: Map<string, Conversation>;
  private _activeConversationId: string | null;
  private _workspaceState: vscode.Memento;
  private _globalState: vscode.Memento;
  private _summarizationEngine: SummarizationEngine | null;
  private _ollamaClient: OllamaClient | null;
  private _tabSystem: ConversationTabSystem;

  constructor(context: vscode.ExtensionContext, ollamaClient?: OllamaClient) {
    super(); // Initialize EventEmitter (Requirement 11.6)
    this._context = context;
    this._conversations = new Map();
    this._activeConversationId = null;
    this._ollamaClient = ollamaClient || null;
    this._summarizationEngine = ollamaClient ? new SummarizationEngine(ollamaClient) : null;
    this._tabSystem = new ConversationTabSystem(context);

    // Use workspace state for workspace-specific conversations (Requirement 2.1)
    // Fall back to global state when no workspace is open (Requirement 2.5)
    this._workspaceState = context.workspaceState;
    this._globalState = context.globalState;
  }

  /**
   * Initialize conversation manager by loading persisted conversations
   * Implements Requirement 2.2, 2.3: Load workspace-specific conversations and restore state
   * Implements Requirement 13.5: Load conversation history within 300ms
   */
  public async initialize(): Promise<void> {
    const startTime = Date.now(); // Performance monitoring (Requirement 13.5)

    try {
      // Determine storage mechanism based on workspace availability
      const storage = this._getStorageForCurrentContext();
      const storageKey = this._getStorageKey();

      console.log(
        `Loading conversations from ${vscode.workspace.workspaceFolders ? 'workspace' : 'global'} storage`
      );

      // Load workspace conversation state (Requirement 2.2)
      const workspaceState = storage.get<WorkspaceConversationState>(storageKey);

      if (workspaceState) {
        // Validate and restore conversations (Requirement 8.3)
        const validatedConversations = this._validateConversationData(workspaceState.conversations);
        this._conversations = new Map(Object.entries(validatedConversations));
        this._activeConversationId = workspaceState.activeConversationId;

        console.log(`Loaded ${this._conversations.size} conversations from storage`);
      } else {
        // Initialize empty state
        this._conversations = new Map();
        this._activeConversationId = null;
        console.log('No existing conversations found, starting with empty state');
      }

      const loadTime = Date.now() - startTime;
      console.log(`Conversation history loaded in ${loadTime}ms`);

      // Verify we meet the 300ms requirement (Requirement 13.5)
      if (loadTime > 300) {
        console.warn(`Conversation loading took ${loadTime}ms, exceeding 300ms requirement`);
      }

      // Initialize tab system
      await this._tabSystem.initialize();
    } catch (error) {
      console.error('Failed to load conversations:', error);
      // Graceful error handling (Requirement 12.1)
      this._conversations = new Map();
      this._activeConversationId = null;

      // Log error but don't throw - create empty conversation instead
      console.log('Created empty conversation state due to loading error');
    }
  }

  /**
   * Get the conversation tab system
   */
  public getTabSystem(): ConversationTabSystem {
    return this._tabSystem;
  }

  /**
   * Save conversations to appropriate VS Code storage
   * Implements Requirement 2.6: Persist conversation state within 500ms
   */
  private async _persist(): Promise<void> {
    try {
      const startTime = Date.now();

      // Get appropriate storage and key
      const storage = this._getStorageForCurrentContext();
      const storageKey = this._getStorageKey();

      // Create workspace state object (Requirement 8.2)
      const workspaceState: WorkspaceConversationState = {
        conversations: Object.fromEntries(this._conversations.entries()),
        activeConversationId: this._activeConversationId,
        lastUpdated: new Date().toISOString(),
      };

      // Persist to storage
      await storage.update(storageKey, workspaceState);

      const persistTime = Date.now() - startTime;
      console.log(`Conversations persisted in ${persistTime}ms`);

      // Ensure we meet the 500ms requirement (Requirement 2.6)
      if (persistTime > 500) {
        console.warn(`Persistence took ${persistTime}ms, exceeding 500ms requirement`);
      }
    } catch (error) {
      console.error('Failed to persist conversations:', error);
      throw error;
    }
  }

  /**
   * Get appropriate storage mechanism based on workspace context
   * Implements Requirement 2.4, 2.5: Workspace isolation and global fallback
   */
  private _getStorageForCurrentContext(): vscode.Memento {
    // Use workspace state if workspace is open, otherwise use global state
    return vscode.workspace.workspaceFolders ? this._workspaceState : this._globalState;
  }

  /**
   * Get storage key for current context
   * Implements Requirement 2.4: Ensure workspace isolation with unique keys
   */
  private _getStorageKey(): string {
    // Use workspace-specific key if workspace is available
    if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) {
      // Use workspace folder URI as unique identifier for workspace isolation
      const workspaceUri = vscode.workspace.workspaceFolders[0]!.uri.toString();
      const workspaceHash = this._hashString(workspaceUri);
      return `conversationState_${workspaceHash}`;
    }

    // Use global key when no workspace is open
    return 'conversationState_global';
  }

  /**
   * Generate a simple hash for workspace URI to create unique storage keys
   */
  private _hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Validate conversation data on load
   * Implements Requirement 8.3: Validate stored data and handle corruption gracefully
   * Implements Requirement 12.6: Attempt recovery from backup on corruption
   */
  private _validateConversationData(
    conversations: Record<string, any>
  ): Record<string, Conversation> {
    const validated: Record<string, Conversation> = {};

    for (const [id, conv] of Object.entries(conversations)) {
      try {
        // Validate required fields
        if (!conv.id || !conv.title || !Array.isArray(conv.messages) || !conv.model) {
          console.warn(`Skipping invalid conversation ${id}: missing required fields`);

          // Attempt recovery from backup (Requirement 12.6)
          const backup = this._attemptBackupRecovery(id);
          if (backup) {
            console.log(`Recovered conversation ${id} from backup`);
            validated[id] = backup;
            continue;
          }

          continue;
        }

        // Ensure all required fields exist with defaults
        validated[id] = {
          id: conv.id,
          title: conv.title,
          messages: conv.messages || [],
          createdAt: conv.createdAt || new Date().toISOString(),
          updatedAt: conv.updatedAt || new Date().toISOString(),
          lastMessageAt: conv.lastMessageAt || conv.updatedAt || new Date().toISOString(),
          model: conv.model,
          promptCount: conv.promptCount || 0,
          estimatedTokens: conv.estimatedTokens || 0,
          summary: conv.summary,
        };
      } catch (error) {
        console.warn(`Skipping corrupted conversation ${id}:`, error);

        // Attempt recovery from backup (Requirement 12.6)
        const backup = this._attemptBackupRecovery(id);
        if (backup) {
          console.log(`Recovered conversation ${id} from backup`);
          validated[id] = backup;
        }
      }
    }

    return validated;
  }

  /**
   * Attempt to recover a conversation from backup
   * Implements Requirement 12.6: Attempt recovery from backup on corruption
   */
  private _attemptBackupRecovery(conversationId: string): Conversation | null {
    try {
      const storage = this._getStorageForCurrentContext();
      const backupKey = `${this._getStorageKey()}_backup_${conversationId}`;
      const backup = storage.get<Conversation>(backupKey);

      if (backup && backup.id && backup.title && Array.isArray(backup.messages) && backup.model) {
        return backup;
      }

      return null;
    } catch (error) {
      console.error(`Failed to recover backup for conversation ${conversationId}:`, error);
      return null;
    }
  }

  /**
   * Create backup of a conversation before destructive operations
   * Implements Requirement 12.5: Create automatic backups before destructive operations
   */
  private async _createBackup(conversationId: string): Promise<void> {
    try {
      const conversation = this._conversations.get(conversationId);
      if (!conversation) {
        return;
      }

      const storage = this._getStorageForCurrentContext();
      const backupKey = `${this._getStorageKey()}_backup_${conversationId}`;

      await storage.update(backupKey, conversation);
      console.log(`Created backup for conversation ${conversationId}`);
    } catch (error) {
      console.error(`Failed to create backup for conversation ${conversationId}:`, error);
      // Don't throw - backup failure shouldn't block the operation
    }
  }

  /**
   * Create a new conversation
   * Implements Requirement 10.1: Assign unique ID and initialize all properties
   * Implements Requirement 11.6: Emit events for conversation changes
   */
  public async createConversation(model: string): Promise<string> {
    const id = `conversation-${Date.now()}-${Math.random()}`;
    const now = new Date().toISOString();

    // Initialize conversation with all required properties (Requirement 8.1)
    const conversation: Conversation = {
      id,
      title: 'New Conversation', // Default title (Requirement 6.5)
      messages: [],
      createdAt: now,
      updatedAt: now,
      lastMessageAt: now,
      model,
      promptCount: 0, // Initialize prompt counter (Requirement 4.6)
      estimatedTokens: 0, // Initialize token counter
      summary: undefined, // No summary initially
    };

    this._conversations.set(id, conversation);
    this._activeConversationId = id;

    await this._persist();

    // Emit event for conversation creation (Requirement 11.6)
    this.emit('conversationCreated', { conversationId: id, conversation });

    console.log(`Created new conversation: ${id}`);
    return id;
  }

  /**
   * Get all conversations
   */
  public getAllConversations(): Conversation[] {
    return Array.from(this._conversations.values());
  }

  /**
   * Get a specific conversation by ID
   */
  public getConversation(id: string): Conversation | undefined {
    return this._conversations.get(id);
  }

  /**
   * Get active conversation ID
   */
  public getActiveConversationId(): string | null {
    return this._activeConversationId;
  }

  /**
   * Set active conversation
   * Implements Requirement 11.6: Emit events for conversation changes
   * Implements Requirement 13.2: Switch conversations within 200ms
   * Implements Requirement 14.5: Announce conversation switches to screen readers
   */
  public async setActiveConversation(id: string | null): Promise<void> {
    const startTime = Date.now(); // Performance monitoring (Requirement 13.2)

    const previousId = this._activeConversationId;
    this._activeConversationId = id;
    await this._persist();

    const switchTime = Date.now() - startTime;
    console.log(`Conversation switch completed in ${switchTime}ms`);

    // Verify we meet the 200ms requirement (Requirement 13.2)
    if (switchTime > 200) {
      console.warn(`Conversation switch took ${switchTime}ms, exceeding 200ms requirement`);
    }

    // Emit event for active conversation change (Requirement 11.6)
    if (previousId !== id) {
      const conversation = id ? this._conversations.get(id) : null;

      this.emit('activeConversationChanged', {
        previousId,
        currentId: id,
        conversationTitle: conversation?.title || 'New Conversation',
      });
    }
  }

  /**
   * Add a message to a conversation with context management
   * Implements Requirement 10.2: Update lastMessageAt, promptCount, and estimatedTokens
   * Implements Requirement 4.1: Increment prompt counter for user messages
   * Implements Requirement 6.1, 6.4: Generate title from first message
   * Implements Requirement 11.6: Emit events for conversation changes
   */
  public async addMessage(
    conversationId: string,
    message: Omit<Message, 'timestamp'> | Omit<Message, 'id' | 'timestamp'>
  ): Promise<void> {
    const conversation = this._conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const now = new Date().toISOString();
    const newMessage: Message = {
      ...message,
      id: (message as any).id || `message-${Date.now()}-${Math.random()}`,
      timestamp: now,
    };

    conversation.messages.push(newMessage);
    conversation.updatedAt = now;
    conversation.lastMessageAt = now; // Update lastMessageAt (Requirement 8.1)

    // Update prompt count for user messages (Requirement 4.1)
    if (message.role === 'user') {
      conversation.promptCount += 1;

      // Generate title from first user message (Requirement 6.1, 6.4)
      if (conversation.promptCount === 1 && conversation.title === 'New Conversation') {
        const titleContent = message.content.substring(0, 50);
        const newTitle = titleContent.length === 50 ? `${titleContent}...` : titleContent;
        conversation.title = newTitle;

        // Emit title update event immediately after title change
        this.emit('conversationTitleUpdated', {
          conversationId,
          title: newTitle,
          conversation,
        });
      }
    }

    // Update estimated token count (Requirement 3.3, 12.4)
    conversation.estimatedTokens += this._estimateTokens(message.content);

    // Check if we need to trigger summarization (Requirement 5.1)
    await this._checkSummarizationTriggers(conversation);

    await this._persist();

    // Emit event for message addition (Requirement 11.6)
    this.emit('messageAdded', {
      conversationId,
      message: newMessage,
      conversation,
    });
  }

  /**
   * Estimate token count for text content
   * Implements Requirement 3.3: Estimate token usage for each message in real-time
   * Implements Requirement 12.4: Use conservative estimates on token counting failure
   * Implements Requirement 13.3: Estimate tokens within 50ms
   * Simple estimation: ~4 characters per token (rough approximation)
   */
  private _estimateTokens(content: string): number {
    const startTime = Date.now(); // Performance monitoring (Requirement 13.3)

    try {
      // Simple token estimation - can be improved with actual tokenizer
      const tokens = Math.ceil(content.length / 4);

      const estimationTime = Date.now() - startTime;

      // Verify we meet the 50ms requirement (Requirement 13.3)
      if (estimationTime > 50) {
        console.warn(`Token estimation took ${estimationTime}ms, exceeding 50ms requirement`);
      }

      return tokens;
    } catch (error) {
      // Conservative estimate on failure (Requirement 12.4)
      console.error('Token estimation failed, using conservative estimate:', error);
      // Use 3 chars per token (more conservative = higher token count)
      return Math.ceil(content.length / 3);
    }
  }

  /**
   * Check if conversation needs summarization based on triggers
   * Implements Requirement 5.1: Trigger summarization when limits reached
   * Implements Requirement 3.6: Token usage trigger
   * Implements Requirement 4.5: Prompt count trigger
   */
  private async _checkSummarizationTriggers(conversation: Conversation): Promise<void> {
    const modelConfig = getModelContextConfig(conversation.model);

    // Check prompt count trigger (Requirement 4.5, 5.1)
    const promptLimitReached = conversation.promptCount >= modelConfig.maxPrompts;

    // Check token usage trigger (Requirement 3.6, 5.1)
    const tokenLimitReached = conversation.estimatedTokens >= modelConfig.usableContext;

    if (promptLimitReached || tokenLimitReached) {
      console.log(
        `Summarization triggered for conversation ${conversation.id}: prompts=${conversation.promptCount}/${modelConfig.maxPrompts}, tokens=${conversation.estimatedTokens}/${modelConfig.usableContext}`
      );

      // Trigger summarization (Requirement 5.1)
      await this._summarizeConversation(conversation);
    }
  }

  /**
   * Summarize a conversation and create continuation session
   * Implements Requirement 5: Automatic Summarization and Continuation
   * Implements Requirement 12.2: Retry logic with exponential backoff
   */
  private async _summarizeConversation(conversation: Conversation): Promise<void> {
    if (!this._summarizationEngine) {
      console.error('Summarization engine not available');
      return;
    }

    const maxRetries = 3; // Requirement 12.2
    let retryCount = 0;
    let lastError: Error | null = null;

    while (retryCount < maxRetries) {
      try {
        console.log(`Summarization attempt ${retryCount + 1}/${maxRetries}`);

        // Generate summary (Requirement 5.2, 5.3, 5.8)
        const result = await this._summarizationEngine.summarizeConversation(
          conversation.messages,
          conversation.model
        );

        // Create continuation session (Requirement 5.4)
        const continuationMessages = this._summarizationEngine.createContinuationSession(
          conversation.id,
          conversation.title,
          result.summary,
          result.recentMessages
        );

        // Replace conversation with continuation session (Requirement 5.5, 5.7)
        conversation.messages = continuationMessages;
        conversation.summary = result.summary;
        conversation.updatedAt = new Date().toISOString();

        // Reset counters for continuation session
        conversation.promptCount = result.recentMessages.filter(m => m.role === 'user').length;
        conversation.estimatedTokens = this._estimateConversationTokens(continuationMessages);

        await this._persist();

        console.log(
          `Summarization successful: ${result.summarizedMessageCount} messages summarized, ${result.recentMessages.length} recent messages preserved`
        );

        // Requirement 5.6: Display notification (will be handled by MessageHandler)
        return;
      } catch (error) {
        lastError = error as Error;
        retryCount++;

        if (retryCount < maxRetries) {
          // Exponential backoff: 1s, 2s, 4s (Requirement 12.2)
          const delayMs = Math.pow(2, retryCount - 1) * 1000;
          console.log(`Summarization failed, retrying in ${delayMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      }
    }

    // All retries failed (Requirement 12.3)
    console.error(`Summarization failed after ${maxRetries} attempts:`, lastError);
    // Notification will be sent by MessageHandler to inform user
    throw new Error(`Summarization failed: ${lastError?.message}`);
  }

  /**
   * Estimate total tokens for a conversation
   */
  private _estimateConversationTokens(messages: Message[]): number {
    return messages.reduce(
      (total: number, msg: Message) => total + this._estimateTokens(msg.content),
      0
    );
  }

  /**
   * Get context usage information for a conversation
   * Implements Requirement 3.4, 3.5: Track and display context usage
   */
  public getContextUsage(conversationId: string): {
    promptCount: number;
    maxPrompts: number;
    promptPercentage: number;
    estimatedTokens: number;
    maxTokens: number;
    tokenPercentage: number;
    warningLevel: 'safe' | 'warning' | 'critical';
  } | null {
    const conversation = this._conversations.get(conversationId);
    if (!conversation) return null;

    const modelConfig = getModelContextConfig(conversation.model);

    const promptPercentage = (conversation.promptCount / modelConfig.maxPrompts) * 100;
    const tokenPercentage = (conversation.estimatedTokens / modelConfig.usableContext) * 100;

    // Determine warning level (Requirement 7.3, 7.4, 7.5)
    const maxPercentage = Math.max(promptPercentage, tokenPercentage);
    let warningLevel: 'safe' | 'warning' | 'critical';
    if (maxPercentage >= 80) {
      warningLevel = 'critical';
    } else if (maxPercentage >= 60) {
      warningLevel = 'warning';
    } else {
      warningLevel = 'safe';
    }

    return {
      promptCount: conversation.promptCount,
      maxPrompts: modelConfig.maxPrompts,
      promptPercentage,
      estimatedTokens: conversation.estimatedTokens,
      maxTokens: modelConfig.usableContext,
      tokenPercentage,
      warningLevel,
    };
  }

  /**
   * Update a message in a conversation
   * Implements Requirement 11.6: Emit events for conversation changes
   * Supports updating tool calls for inline tool execution display
   */
  public async updateMessage(
    conversationId: string,
    messageId: string,
    content?: string,
    updates?: { toolCalls?: any[] }
  ): Promise<void> {
    const conversation = this._conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const message = conversation.messages.find(m => m.id === messageId);
    if (!message) {
      throw new Error(`Message ${messageId} not found in conversation ${conversationId}`);
    }

    // Update content if provided
    if (content !== undefined) {
      message.content = content;
    }

    // Update tool calls if provided (for inline tool execution boxes)
    if (updates?.toolCalls) {
      (message as any).toolCalls = updates.toolCalls;
    }

    conversation.updatedAt = new Date().toISOString();

    await this._persist();

    // Emit event for message update (Requirement 11.6)
    this.emit('messageUpdated', {
      conversationId,
      messageId,
      content,
      conversation,
    });
  }

  /**
   * Delete a message from a conversation
   * Implements Requirement 11.6: Emit events for conversation changes
   */
  public async deleteMessage(conversationId: string, messageId: string): Promise<void> {
    const conversation = this._conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    conversation.messages = conversation.messages.filter(m => m.id !== messageId);
    conversation.updatedAt = new Date().toISOString();

    await this._persist();

    // Emit event for message deletion (Requirement 11.6)
    this.emit('messageDeleted', {
      conversationId,
      messageId,
      conversation,
    });
  }

  /**
   * Delete a conversation
   * Implements Requirement 10.3, 10.4, 10.5: Delete conversation with proper cleanup and fallback
   * Implements Requirement 11.6: Emit events for conversation changes
   * Implements Requirement 12.5: Create automatic backups before destructive operations
   */
  public async deleteConversation(id: string): Promise<void> {
    // Check if conversation exists
    const conversation = this._conversations.get(id);
    if (!conversation) {
      console.warn(`Attempted to delete non-existent conversation: ${id}`);
      return;
    }

    // Prevent deletion of last remaining conversation (Requirement 10.5)
    if (this._conversations.size <= 1) {
      console.warn('Cannot delete the last remaining conversation');
      throw new Error('Cannot delete the last remaining conversation');
    }

    // Create backup before deletion (Requirement 12.5)
    await this._createBackup(id);

    // Remove conversation from map (Requirement 10.3)
    this._conversations.delete(id);

    // Handle active conversation deletion (Requirement 10.4)
    if (this._activeConversationId === id) {
      // Switch to most recently used conversation
      const remainingConversations = Array.from(this._conversations.values());
      if (remainingConversations.length > 0) {
        // Sort by lastMessageAt and select most recent
        const mostRecent = remainingConversations.sort(
          (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
        )[0];
        if (mostRecent) {
          this._activeConversationId = mostRecent.id;
          console.log(`Switched to most recent conversation: ${mostRecent.id}`);
        } else {
          this._activeConversationId = null;
        }
      } else {
        this._activeConversationId = null;
      }
    }

    // Persist changes (Requirement 10.3)
    await this._persist();

    // Emit event for conversation deletion (Requirement 11.6)
    this.emit('conversationDeleted', {
      conversationId: id,
      activeConversationId: this._activeConversationId,
    });

    console.log(`Deleted conversation: ${id}`);
  }

  /**
   * Update conversation title
   * Implements Requirement 11.6: Emit events for conversation changes
   */
  public async updateConversationTitle(id: string, title: string): Promise<void> {
    const conversation = this._conversations.get(id);
    if (!conversation) {
      throw new Error(`Conversation ${id} not found`);
    }

    conversation.title = title;
    conversation.updatedAt = new Date().toISOString();

    await this._persist();

    // Emit event for title update (Requirement 11.6)
    this.emit('conversationTitleUpdated', {
      conversationId: id,
      title,
      conversation,
    });
  }

  /**
   * Switch model for a conversation
   * Implements Requirement 9.2, 9.3, 9.5: Update limits, recalculate usage, trigger summarization if needed
   * Implements Requirement 11.6: Emit events for conversation changes
   */
  public async switchConversationModel(conversationId: string, newModel: string): Promise<void> {
    const conversation = this._conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const oldModel = conversation.model;
    if (oldModel === newModel) {
      console.log(`Conversation ${conversationId} already using model ${newModel}`);
      return;
    }

    console.log(`Switching conversation ${conversationId} from ${oldModel} to ${newModel}`);

    // Get new model configuration (Requirement 9.1)
    const newConfig = getModelContextConfig(newModel);

    // Update model (Requirement 9.2)
    conversation.model = newModel;
    conversation.updatedAt = new Date().toISOString();

    // Recalculate token usage based on new model's tokenization (Requirement 9.3)
    // Note: For now, we use the same estimation method, but this could be enhanced
    // with model-specific tokenizers in the future
    conversation.estimatedTokens = this._estimateConversationTokens(conversation.messages);

    console.log(
      `Model switched: prompts=${conversation.promptCount}/${newConfig.maxPrompts}, tokens=${conversation.estimatedTokens}/${newConfig.usableContext}`
    );

    // Check if switching to a model with lower limits (Requirement 9.5)
    const promptLimitExceeded = conversation.promptCount >= newConfig.maxPrompts;
    const tokenLimitExceeded = conversation.estimatedTokens >= newConfig.usableContext;

    if (promptLimitExceeded || tokenLimitExceeded) {
      console.log(
        `New model has lower limits. Current usage exceeds limits. Triggering summarization...`
      );
      // Trigger summarization (Requirement 9.5)
      await this._checkSummarizationTriggers(conversation);
    }

    // Persist changes
    await this._persist();

    // Emit event for model switch (Requirement 11.6)
    this.emit('conversationModelSwitched', {
      conversationId,
      oldModel,
      newModel,
      conversation,
    });

    console.log(`Successfully switched conversation ${conversationId} to model ${newModel}`);
  }

  /**
   * Clear all conversations
   * Implements Requirement 11.6: Emit events for conversation changes
   * Implements Requirement 12.5: Create automatic backups before destructive operations
   */
  public async clearAllConversations(): Promise<void> {
    // Create backups for all conversations before clearing (Requirement 12.5)
    for (const [id] of this._conversations) {
      await this._createBackup(id);
    }

    this._conversations.clear();
    this._activeConversationId = null;
    await this._persist();

    // Emit event for clearing all conversations (Requirement 11.6)
    this.emit('allConversationsCleared', {});
  }

  /**
   * Export conversations for backup
   */
  public exportConversations(): string {
    const data = {
      conversations: Array.from(this._conversations.entries()),
      activeConversationId: this._activeConversationId,
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  }

  /**
   * Import conversations from backup
   */
  public async importConversations(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);
      this._conversations = new Map(data.conversations);
      this._activeConversationId = data.activeConversationId;
      await this._persist();
    } catch (error) {
      console.error('Failed to import conversations:', error);
      throw new Error('Invalid conversation data format');
    }
  }
}
