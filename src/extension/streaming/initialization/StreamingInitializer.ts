/**
 * Streaming Initializer
 * Handles initialization and setup for streaming operations
 */

import { BudgetUsage } from '../../../core/context/types';
import { OllamaClient } from '../../../core/ollama/OllamaClient';
import { ContextManager } from '../context';
import { StreamingCore } from '../core';
import { WebviewMessenger } from '../messaging';
import { TokenTracker } from '../tokens';

export class StreamingInitializer {
  constructor(
    private _ollamaClient: OllamaClient,
    private _contextManager: ContextManager,
    private _tokenTracker: TokenTracker,
    private _webviewMessenger: WebviewMessenger,
    private _streamingCore: StreamingCore
  ) {}

  /**
   * Initialize streaming session with activity tracking and context management
   */
  public async initializeSession(
    tabId: string,
    onWorkThresholdReached: (tabId: string, usage: BudgetUsage) => Promise<void>,
    onSummaryThresholdReached: (usage: BudgetUsage) => Promise<void>
  ): Promise<void> {
    // Send activity start
    console.log(`[StreamingInitializer] 📢 Sending activity start`);
    await this._webviewMessenger.sendActivityUpdate({
      id: this._streamingCore.getCurrentStreamId()!,
      type: 'generation',
      title: 'AI Response Generation',
      description: 'Generating response with AI model',
      status: 'active',
      timestamp: new Date(),
    });

    // Initialize token manager
    const activeModel = this._ollamaClient.getActiveModel();
    console.log(`[StreamingInitializer] 🤖 Active model: ${activeModel}`);
    if (activeModel) {
      const tokenManager = this._tokenTracker.initialize(activeModel);

      // Initialize context budget management
      await this._contextManager.initialize(
        activeModel,
        tabId,
        tokenManager,
        onWorkThresholdReached,
        onSummaryThresholdReached
      );
    }

    // Send initial thinking status
    console.log(`[StreamingInitializer] 💭 Sending initial thinking status`);
    await this._webviewMessenger.sendThinkingStatus(true, 'analyzing');

    // Update thinking status for planning
    console.log(`[StreamingInitializer] 💭 Updating thinking status to 'planning'`);
    await this._webviewMessenger.sendThinkingStatus(true, 'planning');
  }

  /**
   * Sanitize chunk content by removing system tags
   */
  public sanitizeChunk(content: string): string {
    if (!content) return '';

    // Remove system observation tags and their contents if being echoed
    let sanitized = content.replace(
      /\[SYSTEM_OBSERVATION_START\][\s\S]*?\[SYSTEM_OBSERVATION_END\]/g,
      ''
    );

    // Remove stray reasoning thought tags (e.g. `<think> ... </think>`)
    sanitized = sanitized.replace(/<think>[\s\S]*?<\/think>/g, '');

    return sanitized;
  }
}
