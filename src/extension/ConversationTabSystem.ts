import * as vscode from 'vscode';
import { Message } from '../shared/types';

/**
 * Conversation tab interface - AIML Pattern
 * Messages stored directly in tabs for simplicity and reliability
 */
export interface ConversationTab {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  lastActiveAt: number;
  model: string; // AI model used for this conversation
  promptCount: number; // Count of user messages
  estimatedTokens: number; // Estimated total tokens
  summary?: string; // Optional conversation summary
  checkpoint?: any; // Checkpoint for context continuation
  continuationState?: {
    isContinuation: boolean;
    parentConversationId?: string;
    continuationCount: number;
  };
  contextUsage?: {
    currentTokens: number;
    percentageUsed: number;
    hasReachedThreshold: boolean;
  };
}

/**
 * Tab storage data
 */
export interface TabStorageData {
  tabs: ConversationTab[];
  activeTabId: string;
}

/**
 * ConversationTabSystem manages multiple conversation tabs
 * Follows AIML pattern for workspace-specific tab persistence
 */
export class ConversationTabSystem {
  private tabs: ConversationTab[] = [];
  private activeTabId: string | null = null;
  private readonly maxTabs = 10;
  private tabUpdateCallback?: (tabs: ConversationTab[], activeTabId: string) => void;
  private isNotifyingUpdate = false; // Flag to prevent infinite loop

  constructor(private readonly context: vscode.ExtensionContext) {}

  /**
   * Initialize the tab system
   */
  public async initialize(): Promise<void> {
    // Clean up old storage keys from previous implementation
    await this.cleanupOldStorageKeys();

    await this.loadTabs();

    // If no tabs exist, create a default tab
    if (this.tabs.length === 0) {
      console.log('[ConversationTabSystem] No tabs found, creating default tab');
      this.createTab();
    } else {
      console.log('[ConversationTabSystem] Loaded', this.tabs.length, 'tabs from storage');
    }
  }

  /**
   * Clean up old storage keys from previous implementation
   */
  private async cleanupOldStorageKeys(): Promise<void> {
    try {
      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (!workspaceFolders || workspaceFolders.length === 0) {
        return;
      }

      const workspaceUri = workspaceFolders[0]!.uri.toString();

      // Old key format
      const oldKey = `conversationTabs_${Buffer.from(workspaceUri).toString('base64').substring(0, 32)}`;

      // New key format
      const newKey = this.getWorkspaceKey();

      // If keys are different, we need to migrate or clear
      if (oldKey !== newKey) {
        console.log('[ConversationTabSystem] Detected old storage format, cleaning up...');

        // Clear the old key to prevent contamination
        await this.context.workspaceState.update(oldKey, undefined);

        console.log('[ConversationTabSystem] Old storage cleared');
      }
    } catch (error) {
      console.error('[ConversationTabSystem] Error during cleanup:', error);
    }
  }

  /**
   * Set callback for tab updates
   */
  public setTabUpdateCallback(
    callback: (tabs: ConversationTab[], activeTabId: string) => void
  ): void {
    this.tabUpdateCallback = callback;
  }

  /**
   * Create a new tab with AIML pattern
   */
  public createTab(title?: string, model?: string): string {
    if (this.tabs.length >= this.maxTabs) {
      vscode.window.showWarningMessage(`Maximum of ${this.maxTabs} tabs reached`);
      return this.activeTabId || '';
    }

    const id = this.generateId();
    const tab: ConversationTab = {
      id,
      title: title || 'New Chat',
      messages: [],
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      model: model || 'gpt-oss:120b-cloud', // Default model
      promptCount: 0,
      estimatedTokens: 0,
    };

    this.tabs.push(tab);
    this.activeTabId = id;
    this.saveTabs();
    this.notifyTabUpdate();

    return id;
  }

  /**
   * Switch to a tab
   */
  public switchTab(tabId: string): boolean {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      return false;
    }

    this.activeTabId = tabId;
    tab.lastActiveAt = Date.now();
    this.saveTabs();
    this.notifyTabUpdate();

    return true;
  }

  /**
   * Add a message to the active tab - AIML Pattern
   */
  public addMessage(message: Omit<Message, 'timestamp'> | Omit<Message, 'id' | 'timestamp'>): void {
    const activeTab = this.getActiveTab();
    if (!activeTab) {
      console.error('[ConversationTabSystem] No active tab to add message to');
      return;
    }

    const now = new Date().toISOString();
    const newMessage: Message = {
      ...message,
      id: (message as any).id || `message-${Date.now()}-${Math.random()}`,
      timestamp: now,
      // Ensure toolCalls is properly structured
      toolCalls: (message as any).toolCalls || undefined,
    };

    activeTab.messages.push(newMessage);
    activeTab.lastActiveAt = Date.now();

    // Update prompt count for user messages
    if (message.role === 'user') {
      activeTab.promptCount += 1;

      // Auto-update tab title from first user message if still default
      if (activeTab.title === 'New Chat' && activeTab.promptCount === 1) {
        const titleContent = message.content.substring(0, 30);
        activeTab.title =
          titleContent.length < message.content.length ? `${titleContent}...` : titleContent;
      }
    }

    // Update estimated token count (simple estimation: ~4 characters per token)
    activeTab.estimatedTokens += Math.ceil(message.content.length / 4);

    this.saveTabs();
    this.notifyTabUpdate();
  }

  /**
   * Update a message in the active tab
   */
  public updateMessage(messageId: string, content?: string, updates?: { toolCalls?: any[] }): void {
    const activeTab = this.getActiveTab();
    if (!activeTab) {
      console.error('[ConversationTabSystem] No active tab to update message in');
      return;
    }

    const message = activeTab.messages.find(m => m.id === messageId);
    if (!message) {
      console.error(`[ConversationTabSystem] Message ${messageId} not found in active tab`);
      return;
    }

    // Update content if provided
    if (content !== undefined) {
      message.content = content;
    }

    // Update tool calls if provided (for inline tool execution boxes)
    if (updates?.toolCalls) {
      (message as any).toolCalls = updates.toolCalls;
    }

    activeTab.lastActiveAt = Date.now();
    this.saveTabs();
    this.notifyTabUpdate();
  }

  /**
   * Get all messages for active tab - AIML Pattern
   */
  public getActiveTabMessages(): Message[] {
    const activeTab = this.getActiveTab();
    return activeTab ? activeTab.messages : [];
  }

  /**
   * Get messages for a specific tab
   */
  public getTabMessages(tabId: string): Message[] {
    const tab = this.tabs.find(t => t.id === tabId);
    return tab ? tab.messages : [];
  }

  /**
   * Get active tab with full conversation data
   */
  public getActiveTabConversation(): ConversationTab | null {
    return this.getActiveTab();
  }

  /**
   * Get conversation data for a specific tab
   */
  public getTabConversation(tabId: string): ConversationTab | null {
    return this.tabs.find(t => t.id === tabId) || null;
  }

  /**
   * Close a tab
   */
  public closeTab(tabId: string): boolean {
    const index = this.tabs.findIndex(t => t.id === tabId);
    if (index === -1) {
      return false;
    }

    // Don't allow closing the last tab
    if (this.tabs.length === 1) {
      vscode.window.showWarningMessage('Cannot close the last tab');
      return false;
    }

    this.tabs.splice(index, 1);

    // If closing active tab, switch to another tab
    if (this.activeTabId === tabId) {
      // Switch to the tab before the closed one, or the first tab
      const newIndex = Math.max(0, index - 1);
      this.activeTabId = this.tabs[newIndex]!.id;
    }

    this.saveTabs();
    this.notifyTabUpdate();

    return true;
  }

  /**
   * Rename a tab
   */
  public renameTab(tabId: string, newTitle: string): boolean {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      return false;
    }

    tab.title = newTitle;
    this.saveTabs();
    this.notifyTabUpdate();

    return true;
  }

  /**
   * Get active tab
   */
  public getActiveTab(): ConversationTab | null {
    if (!this.activeTabId) {
      return null;
    }
    return this.tabs.find(t => t.id === this.activeTabId) || null;
  }

  /**
   * Get all tabs
   */
  public getTabs(): ConversationTab[] {
    return [...this.tabs];
  }

  /**
   * Get active tab ID
   */
  public getActiveTabId(): string | null {
    return this.activeTabId;
  }

  /**
   * Update messages for a tab - Enhanced AIML Pattern
   */
  public updateTabMessages(tabId: string, messages: Message[]): void {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      return;
    }

    tab.messages = messages;
    tab.lastActiveAt = Date.now();

    // Recalculate prompt count and tokens
    tab.promptCount = messages.filter(m => m.role === 'user').length;
    tab.estimatedTokens = messages.reduce(
      (total, msg) => total + Math.ceil(msg.content.length / 4),
      0
    );

    // Auto-update tab title from first user message if still default
    if (tab.title === 'New Chat' && messages.length > 0) {
      const firstUserMessage = messages.find(m => m.role === 'user');
      if (firstUserMessage) {
        const titleContent = firstUserMessage.content.substring(0, 30);
        tab.title =
          titleContent.length < firstUserMessage.content.length
            ? `${titleContent}...`
            : titleContent;
      }
    }

    this.saveTabs();
    this.notifyTabUpdate();
  }

  /**
   * Get workspace-specific storage key
   * Ensures conversations are isolated per workspace
   */
  private getWorkspaceKey(): string {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return 'conversationTabs_no_workspace';
    }
    // Use the first workspace folder's URI as the key
    const workspaceUri = workspaceFolders[0]!.uri.toString();
    // Use a simple hash to avoid collisions
    const hash = this.simpleHash(workspaceUri);
    return `conversationTabs_${hash}`;
  }

  /**
   * Simple hash function for workspace URIs
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Save tabs to storage
   */
  private async saveTabs(): Promise<void> {
    const data: TabStorageData = {
      tabs: this.tabs,
      activeTabId: this.activeTabId || '',
    };

    const storageKey = this.getWorkspaceKey();
    console.log('[ConversationTabSystem] Saving tabs with key:', storageKey);
    await this.context.workspaceState.update(storageKey, data);
  }

  /**
   * Load tabs from storage
   */
  private async loadTabs(): Promise<void> {
    const storageKey = this.getWorkspaceKey();
    console.log('[ConversationTabSystem] Loading tabs with key:', storageKey);
    const data = this.context.workspaceState.get<TabStorageData>(storageKey);

    if (data && data.tabs.length > 0) {
      this.tabs = data.tabs;
      this.activeTabId = data.activeTabId;
      console.log('[ConversationTabSystem] Loaded', this.tabs.length, 'tabs for workspace');
    } else {
      console.log('[ConversationTabSystem] No tabs found for this workspace');
    }
  }

  /**
   * Notify tab update via callback
   */
  private notifyTabUpdate(): void {
    // Prevent infinite loop in tab update cycle
    if (this.isNotifyingUpdate) {
      console.log('[ConversationTabSystem] Skipping notify - already in progress');
      return;
    }

    this.isNotifyingUpdate = true;

    try {
      console.log(
        '[ConversationTabSystem] Notifying tab update, callback exists:',
        !!this.tabUpdateCallback
      );
      if (this.tabUpdateCallback && this.activeTabId) {
        console.log('[ConversationTabSystem] Calling callback with', this.tabs.length, 'tabs');
        this.tabUpdateCallback(this.tabs, this.activeTabId);
      }
    } finally {
      this.isNotifyingUpdate = false;
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `tab-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Dispose resources
   */
  public dispose(): void {
    this.tabs = [];
    this.activeTabId = null;
    this.tabUpdateCallback = undefined;
  }

  /**
   * Store checkpoint for conversation
   * Requirements: 5.7, 11.1, 11.2, 11.3, 11.4
   */
  public storeCheckpoint(tabId: string, checkpoint: any): void {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      console.error(`[ConversationTabSystem] Tab ${tabId} not found for checkpoint storage`);
      return;
    }

    tab.checkpoint = checkpoint;
    this.saveTabs();
    console.log(`[ConversationTabSystem] Stored checkpoint for tab ${tabId}`);
  }

  /**
   * Get checkpoint for conversation
   * Requirements: 5.7, 11.1, 11.2, 11.3, 11.4
   */
  public getCheckpoint(tabId: string): any | null {
    const tab = this.tabs.find(t => t.id === tabId);
    return tab?.checkpoint || null;
  }

  /**
   * Mark conversation as continuation
   * Requirements: 6.3, 6.4, 6.5
   */
  public markAsContinuation(tabId: string, parentId: string, continuationCount: number): void {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      console.error(`[ConversationTabSystem] Tab ${tabId} not found for continuation marking`);
      return;
    }

    tab.continuationState = {
      isContinuation: true,
      parentConversationId: parentId,
      continuationCount,
    };
    this.saveTabs();
    console.log(`[ConversationTabSystem] Marked tab ${tabId} as continuation of ${parentId}`);
  }

  /**
   * Update context usage for conversation
   * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
   */
  public updateContextUsage(tabId: string, usage: any): void {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab) {
      console.error(`[ConversationTabSystem] Tab ${tabId} not found for context usage update`);
      return;
    }

    tab.contextUsage = {
      currentTokens: usage.currentTokens,
      percentageUsed: usage.percentageUsed,
      hasReachedThreshold: usage.hasReachedWorkThreshold,
    };
    this.saveTabs();
  }
}
