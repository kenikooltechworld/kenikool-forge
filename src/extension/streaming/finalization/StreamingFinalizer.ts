/**
 * Streaming Finalizer
 * Handles completion and cleanup of streaming operations
 */

import { ToolCall } from '../../../shared/types';
import { ConversationTabSystem } from '../../ConversationTabSystem';
import { StreamingCore } from '../core';
import { WebviewMessenger } from '../messaging';
import { TokenTracker } from '../tokens';

export class StreamingFinalizer {
  constructor(
    private _tabSystem: ConversationTabSystem,
    private _streamingCore: StreamingCore,
    private _tokenTracker: TokenTracker,
    private _webviewMessenger: WebviewMessenger
  ) {}

  /**
   * Finalize streaming session with message updates and notifications
   */
  public async finalizeSession(
    currentMessageId: string | null,
    assistantResponse: string,
    thinking: string,
    allToolCalls: ToolCall[],
    tabId: string,
    startTime: number
  ): Promise<void> {
    // Clear thinking status
    console.log(`[StreamingFinalizer] 💭 Clearing thinking status`);
    await this._webviewMessenger.sendThinkingStatus(false);

    // Update final assistant message
    if (currentMessageId) {
      console.log(
        `[StreamingFinalizer] 💬 Updating final message ${currentMessageId} with ${allToolCalls.length} tool calls`
      );
      this._tabSystem.updateMessage(currentMessageId, assistantResponse, {
        toolCalls: allToolCalls,
      });
    } else if (assistantResponse) {
      console.log(`[StreamingFinalizer] 💬 Adding final message (no tool calls)`);
      this._tabSystem.addMessage({
        role: 'assistant',
        content: assistantResponse,
        thinking: thinking,
      });
    }

    const totalDuration = Date.now() - startTime;
    console.log(`[StreamingFinalizer] [OK] Stream completed in ${totalDuration}ms`);

    // Send activity completion
    await this._webviewMessenger.sendActivityUpdate({
      id: this._streamingCore.getCurrentStreamId()!,
      type: 'generation',
      title: 'AI Response Complete',
      description: `Generated ${assistantResponse.length} characters with ${allToolCalls.length} tool calls`,
      status: 'completed',
      timestamp: new Date(),
      duration: totalDuration,
      metadata: {
        toolCount: allToolCalls.length,
        tokenUsage: this._tokenTracker.getCurrentUsage(),
      },
    });

    console.log(`[StreamingFinalizer] 📢 Sending stream complete message`);
    await this._webviewMessenger.sendStreamComplete(
      tabId,
      this._tokenTracker.getCurrentUsage(),
      this._tokenTracker.shouldTruncate()
    );

    // Send updated tabs to webview
    console.log(`[StreamingFinalizer] 📤 Sending updated tabs to webview`);
    const tabs = this._tabSystem.getTabs();
    const activeTabId = this._tabSystem.getActiveTabId();
    await this._webviewMessenger.sendTabsUpdate(tabs, activeTabId || '');

    console.log(`[StreamingFinalizer] [OK] Stream handler completed successfully`);
  }

  /**
   * Ensure thinking status is cleared (for finally block)
   */
  public async ensureThinkingCleared(): Promise<void> {
    console.log(`[StreamingFinalizer] 🧹 Finally block: Ensuring thinking status is cleared`);
    await this._webviewMessenger.sendThinkingStatus(false);
  }
}
