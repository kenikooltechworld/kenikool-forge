/**
 * Webview Messenger
 * Handles all webview communication for streaming
 */

import { ToolAnnouncementGenerator } from '../../../core/ToolAnnouncementGenerator';
import { MESSAGE_TYPES } from '../../../shared/constants';
import { ThinkingStatus } from '../../../shared/types';
import { WebviewViewProvider } from '../../WebviewViewProvider';

export class WebviewMessenger {
  constructor(private _webviewViewProvider: WebviewViewProvider) {}

  /**
   * Send thinking status to webview
   * Controls the "Kiro is thinking..." UI states
   */
  public async sendThinkingStatus(
    isThinking: boolean,
    stage?: 'analyzing' | 'planning' | 'executing' | 'reviewing'
  ): Promise<void> {
    const thinkingStatus: ThinkingStatus = {
      isThinking,
      stage: stage || 'analyzing',
      message: isThinking && stage ? ToolAnnouncementGenerator.generateThinkingStatus(stage) : '',
    };

    const success = await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.THINKING_STATUS,
      payload: thinkingStatus,
    });

    if (!success) {
      console.warn('[WebviewMessenger] Failed to post thinking status to webview');
    }
  }

  /**
   * Send activity update to webview
   * Used for the "Activity Bar" in the chat (e.g., "Reading file...")
   */
  public async sendActivityUpdate(activity: any): Promise<void> {
    const success = await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.ACTIVITY_UPDATE,
      payload: activity,
    });

    if (!success) {
      console.warn('[WebviewMessenger] Failed to post activity update to webview', activity);
    }
  }

  /**
   * Send tool execution feedback
   * Helps keep the handler clean by centralizing tool-start notifications
   */
  public async sendToolStart(toolName: string, streamId: string): Promise<void> {
    await this.sendActivityUpdate({
      id: streamId,
      type: 'tool_use',
      title: `Using ${toolName}`,
      description: `Kiro is executing the ${toolName} tool...`,
      status: 'active',
      timestamp: new Date(),
    });
  }

  /**
   * Send stream complete message
   */
  public async sendStreamComplete(
    tabId: string,
    tokenUsage: any,
    isTruncated: boolean
  ): Promise<void> {
    const success = await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.STREAM_COMPLETE,
      payload: {
        tabId,
        tokenUsage,
        isTruncated,
      },
    });

    if (!success) {
      console.warn('[WebviewMessenger] Failed to post stream complete message to webview', {
        tabId,
        isTruncated,
      });
    }
  }

  /**
   * Send updated tabs to webview
   */
  public async sendTabsUpdate(tabs: any[], activeTabId: string): Promise<void> {
    await this._webviewViewProvider.sendTabsUpdate(tabs, activeTabId);
  }
}
