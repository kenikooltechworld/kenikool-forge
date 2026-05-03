/**
 * Streaming Handler - Main Orchestrator
 * Coordinates streaming operations using specialized components
 */

import { ToolSystem } from '../../core/ToolSystem';
import { BudgetUsage } from '../../core/context/types';
import { OllamaClient } from '../../core/ollama/OllamaClient';
import { ToolCall } from '../../shared/types';
import { ConfigurationManager } from '../ConfigurationManager';
import { ConversationTabSystem } from '../ConversationTabSystem';
import { WebviewViewProvider } from '../WebviewViewProvider';
import { ContextManager } from '../streaming/context';
import { ContinuationHandler } from '../streaming/continuation';
import { StreamingCore } from '../streaming/core';
import { ToolExecutionManager } from '../streaming/execution';
import { StreamingFinalizer } from '../streaming/finalization';
import { StreamingInitializer } from '../streaming/initialization';
import { WebviewMessenger } from '../streaming/messaging';
import { TokenTracker } from '../streaming/tokens';
import { ToolExecutor } from '../streaming/tools';

export class StreamingHandler {
  private _streamingCore: StreamingCore;
  private _toolExecutor: ToolExecutor;
  private _contextManager: ContextManager;
  private _tokenTracker: TokenTracker;
  private _webviewMessenger: WebviewMessenger;
  private _continuationHandler: ContinuationHandler;
  private _initializer: StreamingInitializer;
  private _executionManager: ToolExecutionManager;
  private _finalizer: StreamingFinalizer;

  constructor(
    private _ollamaClient: OllamaClient,
    private _toolSystem: ToolSystem,
    private _tabSystem: ConversationTabSystem,
    private _webviewViewProvider: WebviewViewProvider,
    private _configurationManager: ConfigurationManager
  ) {
    // Initialize components
    this._streamingCore = new StreamingCore(_ollamaClient, _tabSystem, _webviewViewProvider);
    this._toolExecutor = new ToolExecutor(_toolSystem, _tabSystem);
    this._contextManager = new ContextManager(
      _tabSystem,
      _webviewViewProvider,
      _configurationManager
    );
    this._tokenTracker = new TokenTracker(_webviewViewProvider);
    this._webviewMessenger = new WebviewMessenger(_webviewViewProvider);
    this._continuationHandler = new ContinuationHandler(
      _ollamaClient,
      _tabSystem,
      this._tokenTracker
    );

    // Initialize specialized managers
    this._initializer = new StreamingInitializer(
      _ollamaClient,
      this._contextManager,
      this._tokenTracker,
      this._webviewMessenger,
      this._streamingCore
    );
    this._executionManager = new ToolExecutionManager(
      _tabSystem,
      this._contextManager,
      this._streamingCore,
      this._webviewMessenger,
      this._toolExecutor
    );
    this._finalizer = new StreamingFinalizer(
      _tabSystem,
      this._streamingCore,
      this._tokenTracker,
      this._webviewMessenger
    );
  }

  public cancelStreaming(): void {
    this._streamingCore.cancelStreaming();
  }

  public async handleCancelStreaming(): Promise<void> {
    console.log('[StreamingHandler] Handling cancel streaming request');
    this.cancelStreaming();
  }

  public isCancelled(): boolean {
    return this._streamingCore.isCancelled();
  }

  public async streamResponseWithTools(
    request: any,
    toolDefinitions: any[],
    tabId: string
  ): Promise<void> {
    console.log(`[StreamingHandler] 🚀 Starting stream for tab: ${tabId}`);
    console.log(`[StreamingHandler] 📋 Tool definitions count: ${toolDefinitions.length}`);
    console.log(`[StreamingHandler] 📝 Request messages count: ${request.messages.length}`);

    this._streamingCore.resetCancellation();

    let assistantResponse = '';
    let currentMessageId: string | null = null;
    const allToolCalls: ToolCall[] = [];
    const startTime = Date.now();

    try {
      // Initialize session
      await this._initializer.initializeSession(
        tabId,
        this._handleWorkThresholdReached.bind(this),
        this._handleSummaryThresholdReached.bind(this)
      );

      // Stream chunks from Ollama
      let toolCalls: any[] = [];
      let thinking = '';
      try {
        for await (const {
          assistantResponse: response,
          thinking: thinkingContent,
          toolCalls: calls,
        } of this._streamingCore.streamChunks(
          request,
          toolDefinitions,
          async (content: string) => {
            const cleanContent = this._initializer.sanitizeChunk(content);
            if (!cleanContent) return;

            const usage = await this._tokenTracker.addTokensAndUpdate(cleanContent);
            if (!usage) throw new Error('Token limit reached');

            const budgetUsage = this._contextManager.addTokens(cleanContent);
            if (budgetUsage) {
              this._contextManager.updateTabContextUsage(tabId, budgetUsage);
              if (!this._contextManager.canContinueWork()) {
                console.log('[StreamingHandler] 🛑 Work budget threshold reached, stopping stream');
                throw new Error('Work budget threshold reached');
              }
            }
          },
          (calls: any[]) => {
            toolCalls.push(...calls);
          }
        )) {
          assistantResponse = response;
          thinking = thinkingContent;
          toolCalls = calls;
        }
      } catch (error) {
        if (this._streamingCore.isCancelled()) {
          console.log('[StreamingHandler] [X] Stream cancelled by user');
          await this._webviewMessenger.sendActivityUpdate({
            id: this._streamingCore.getCurrentStreamId()!,
            type: 'system',
            title: 'Response Cancelled',
            description: 'User cancelled the AI response',
            status: 'error',
            timestamp: new Date(),
            duration: Date.now() - startTime,
          });
          return;
        }
        if (
          error instanceof Error &&
          error.message !== 'Token limit reached' &&
          error.message !== 'Work budget threshold reached'
        ) {
          throw error;
        }
      }

      console.log(
        `[StreamingHandler] 📝 Assistant response length: ${assistantResponse.length} chars`
      );
      console.log(`[StreamingHandler] 🔧 Tool calls count: ${toolCalls.length}`);

      // Execute tool calls if present
      if (toolCalls.length > 0) {
        console.log(`[StreamingHandler] 🔧 Executing ${toolCalls.length} tool calls...`);

        if (!this._contextManager.canContinueWork()) {
          console.log('[StreamingHandler] 🛑 Cannot execute tools - work budget threshold reached');
        } else {
          try {
            const executionResult = await this._executionManager.executeToolCalls(
              toolCalls,
              assistantResponse,
              thinking,
              request,
              toolDefinitions,
              tabId,
              allToolCalls
            );

            assistantResponse = executionResult.assistantResponse;
            currentMessageId = executionResult.currentMessageId;
          } catch (error) {
            console.error('[StreamingHandler] Tool execution crash:', error);
            assistantResponse =
              'I was unable to complete the tool execution step due to an internal error. Please try again or ask a simpler follow-up question.';
          }
        }
      }

      // Finalize session
      await this._finalizer.finalizeSession(
        currentMessageId,
        assistantResponse,
        thinking,
        allToolCalls,
        tabId,
        startTime
      );
    } catch (error) {
      console.error('[StreamingHandler] Streaming session failed:', error);
      await this._webviewMessenger.sendActivityUpdate({
        id: this._streamingCore.getCurrentStreamId() || 'unknown',
        type: 'system',
        title: 'Streaming Error',
        description: 'An unexpected error occurred during the AI response stream.',
        status: 'error',
        timestamp: new Date(),
      });
      throw error;
    } finally {
      await this._finalizer.ensureThinkingCleared();
    }
  }

  private async _handleWorkThresholdReached(tabId: string, usage: BudgetUsage): Promise<void> {
    try {
      console.log('[StreamingHandler] 🚨 Work threshold reached - creating checkpoint and summary');
      this._streamingCore.cancelStreaming();

      const tab = this._tabSystem.getTabConversation(tabId);
      if (tab) {
        const context = this._contextManager.extractContextFromMessages(tab.messages);
        await this._contextManager.createCheckpoint(
          tabId,
          context,
          usage.currentTokens,
          this._ollamaClient.getActiveModel() || 'unknown'
        );
      }

      await this._contextManager.generateSummary(tabId, usage);
      await this._contextManager.checkAutopilotContinuation(tabId);
    } catch (error) {
      console.error('[StreamingHandler] Error handling work threshold:', error);
    }
  }

  private async _handleSummaryThresholdReached(usage: BudgetUsage): Promise<void> {
    try {
      console.log('[StreamingHandler] 🛑 Summary threshold reached - stopping all operations');
      this._streamingCore.cancelStreaming();
      await this._contextManager.sendContextCritical(usage);
    } catch (error) {
      console.error('[StreamingHandler] Error handling summary threshold:', error);
    }
  }

  public async handleContinuation(tabId: string, lastMessageContent: string): Promise<void> {
    await this._continuationHandler.handleContinuation(
      tabId,
      lastMessageContent,
      this.streamResponseWithTools.bind(this)
    );
  }
}
