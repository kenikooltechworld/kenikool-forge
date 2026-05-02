/**
 * Tab Handlers - AIML Pattern
 * Handles tab-related operations with direct message storage
 */

import { MESSAGE_TYPES } from '../../shared/constants';
import { ConversationTabSystem } from '../ConversationTabSystem';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class TabHandlers {
  constructor(
    private _tabSystem: ConversationTabSystem,
    private _webviewViewProvider: WebviewViewProvider
  ) {}

  /**
   * Handle create tab request - AIML Pattern
   */
  public async handleCreateTab(payload: unknown, activeModel: string | null): Promise<void> {
    try {
      if (!activeModel) {
        throw new Error('No active AI model. Please select a model first.');
      }

      // Create tab with model - messages stored directly in tab
      const newTabId = this._tabSystem.createTab('New Chat', activeModel);

      console.log(`Created new tab ${newTabId} with model ${activeModel}`);

      // Send updated tabs to webview
      const tabs = this._tabSystem.getTabs();
      const activeTabId = this._tabSystem.getActiveTabId();
      await this._webviewViewProvider.sendTabsUpdate(tabs, activeTabId || '');

      // Send empty messages for new tab
      await this._webviewViewProvider.postMessage({
        type: 'loadedMessages',
        payload: { messages: [] },
      });
    } catch (error) {
      console.error('Failed to create tab:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to create tab',
        },
      });
    }
  }

  /**
   * Handle switch tab request - AIML Pattern
   */
  public async handleSwitchTab(payload: unknown): Promise<void> {
    const { tabId } = payload as { tabId: string };

    try {
      const success = this._tabSystem.switchTab(tabId);

      if (success) {
        // Get messages directly from tab - no conversation lookup needed
        const messages = this._tabSystem.getActiveTabMessages();
        console.log(`Switched to tab ${tabId}, loaded ${messages.length} messages`);

        // Send messages to webview
        await this._webviewViewProvider.postMessage({
          type: 'loadedMessages',
          payload: { messages },
        });

        // Send updated tabs to webview
        const tabs = this._tabSystem.getTabs();
        const activeTabId = this._tabSystem.getActiveTabId();
        await this._webviewViewProvider.sendTabsUpdate(tabs, activeTabId || '');
      }
    } catch (error) {
      console.error('Failed to switch tab:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to switch tab',
        },
      });
    }
  }

  /**
   * Handle close tab request - AIML Pattern
   */
  public async handleCloseTab(payload: unknown): Promise<void> {
    const { tabId } = payload as { tabId: string };

    try {
      const success = this._tabSystem.closeTab(tabId);

      if (success) {
        // Get messages from new active tab
        const messages = this._tabSystem.getActiveTabMessages();
        console.log(`Closed tab ${tabId}, loaded ${messages.length} messages for active tab`);

        // Send messages to webview
        await this._webviewViewProvider.postMessage({
          type: 'loadedMessages',
          payload: { messages },
        });

        // Send updated tabs to webview
        const tabs = this._tabSystem.getTabs();
        const activeTabId = this._tabSystem.getActiveTabId();
        await this._webviewViewProvider.sendTabsUpdate(tabs, activeTabId || '');
      }
    } catch (error) {
      console.error('Failed to close tab:', error);
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Failed to close tab',
        },
      });
    }
  }
}
