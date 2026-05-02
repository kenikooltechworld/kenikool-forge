/**
 * Continuation Handler
 * Handles continuation requests and autopilot mode
 */

import { OllamaClient } from '../../../core/ollama/OllamaClient';
import { ConversationTabSystem } from '../../ConversationTabSystem';
import { TokenTracker } from '../tokens/TokenTracker';

export class ContinuationHandler {
  constructor(
    private _ollamaClient: OllamaClient,
    private _tabSystem: ConversationTabSystem,
    private _tokenTracker: TokenTracker
  ) {}

  /**
   * Handle continuation request
   */
  public async handleContinuation(
    tabId: string,
    lastMessageContent: string,
    streamResponseCallback: (request: any, toolDefinitions: any[], tabId: string) => Promise<void>
  ): Promise<void> {
    const tokenManager = this._tokenTracker.getTokenManager();
    if (!tokenManager) {
      throw new Error('[ContinuationHandler] No token manager available for continuation');
    }

    // Reset token manager for continuation
    this._tokenTracker.reset();

    // Create continuation prompt
    const continuationPrompt = this._tokenTracker.createContinuationPrompt(lastMessageContent);

    // Get tab conversation data
    const tabConversation = this._tabSystem.getTabConversation(tabId);
    if (!tabConversation) {
      throw new Error(
        `[ContinuationHandler] Tab conversation not found for continuation, tabId: ${tabId}`
      );
    }

    const activeModel = this._ollamaClient.getActiveModel();
    if (!activeModel) {
      throw new Error('[ContinuationHandler] No active model for continuation');
    }

    // Add continuation message to tab
    this._tabSystem.addMessage({
      role: 'user',
      content: continuationPrompt,
    });

    // Get updated tab messages
    const tabMessages = this._tabSystem.getActiveTabMessages();

    // Create request with enhanced system message for continuation
    const systemMessage = {
      role: 'system' as const,
      content: `You are continuing a previous response that was truncated due to token limits. 

CONTINUATION CONTEXT:
- You have ${this._tokenTracker.getTokensRemaining()} tokens available for this continuation
- Focus on the most important remaining information
- Prioritize code examples and essential explanations
- Be concise but complete

${this._tokenTracker.generatePrioritizationMessage()}

Continue naturally from where you left off. Do not repeat information already provided.`,
      timestamp: new Date(),
    };

    const request = {
      messages: [systemMessage, ...tabMessages].map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.timestamp),
      })),
      model: activeModel,
      stream: true,
    };

    // Stream the continuation (No tools for continuation to save tokens)
    const toolDefinitions: any[] = [];

    try {
      await streamResponseCallback(request, toolDefinitions, tabId);
    } catch (error) {
      console.error('[ContinuationHandler] Failed to stream continuation response:', error);
      throw error;
    }
  }
}
