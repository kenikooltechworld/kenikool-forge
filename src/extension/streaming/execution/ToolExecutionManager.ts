/**
 * Tool Execution Manager
 * Handles tool execution cycles with autonomous recovery
 */

import { ToolCall } from '../../../shared/types';
import { ConversationTabSystem } from '../../ConversationTabSystem';
import { ContextManager } from '../context';
import { StreamingCore } from '../core';
import { WebviewMessenger } from '../messaging';
import { ToolExecutor } from '../tools';

export interface ToolExecutionResult {
  assistantResponse: string;
  currentMessageId: string | null;
  allToolCalls: ToolCall[];
  reachedCycleLimit: boolean;
}

export class ToolExecutionManager {
  private readonly MAX_TOOL_EXECUTION_CYCLES = 5;

  constructor(
    private _tabSystem: ConversationTabSystem,
    private _contextManager: ContextManager,
    private _streamingCore: StreamingCore,
    private _webviewMessenger: WebviewMessenger,
    private _toolExecutor: ToolExecutor
  ) {}

  /**
   * Execute tool calls with autonomous recovery loop
   */
  public async executeToolCalls(
    toolCalls: any[],
    assistantResponse: string,
    thinking: string,
    request: any,
    toolDefinitions: any[],
    tabId: string,
    allToolCalls: ToolCall[]
  ): Promise<ToolExecutionResult> {
    let toolExecutionCycle = 0;
    let currentMessageId: string | null = null;
    let currentResponse = assistantResponse;
    let currentThinking = thinking;
    let currentToolCalls = toolCalls;

    // Tool execution loop - allows autonomous recovery
    while (currentToolCalls.length > 0 && toolExecutionCycle < this.MAX_TOOL_EXECUTION_CYCLES) {
      toolExecutionCycle++;
      console.log(
        `[ToolExecutionManager] 🔄 Tool execution cycle ${toolExecutionCycle}/${this.MAX_TOOL_EXECUTION_CYCLES}`
      );

      // Create assistant message
      currentMessageId = `msg-${Date.now()}`;
      console.log(
        `[ToolExecutionManager] 💬 Creating assistant message with ID: ${currentMessageId}`
      );
      this._tabSystem.addMessage({
        id: currentMessageId,
        role: 'assistant',
        content: currentResponse || '',
        thinking: currentThinking,
        toolCalls: [],
      });

      // Add assistant message with tool calls to request
      request.messages.push({
        role: 'assistant',
        content: currentResponse,
        thinking: currentThinking,
        tool_calls: currentToolCalls.map(tc => ({
          type: 'function' as const,
          function: {
            name: tc.function.name,
            arguments: tc.function.arguments,
          },
        })),
      } as any);

      // Execute tool calls and track tokens
      console.log(`[ToolExecutionManager] 🔧 Executing tool calls inline...`);
      await this._webviewMessenger.sendThinkingStatus(true, 'executing');

      let executionResult: { hasErrors: boolean; errorSummary: string } = {
        hasErrors: false,
        errorSummary: '',
      };

      try {
        executionResult = await this._toolExecutor.executeToolCallsInline(
          currentToolCalls,
          tabId,
          currentMessageId,
          allToolCalls,
          request,
          (resultString: string) => {
            // Track tool result tokens in context budget
            this._contextManager.addTokens(resultString);
          }
        );
      } catch (error) {
        console.error('[ToolExecutionManager] Tool execution failed:', error);
        executionResult = {
          hasErrors: true,
          errorSummary: error instanceof Error ? error.message : 'Unknown tool execution error',
        };
      }

      console.log(
        `[ToolExecutionManager] [OK] Tool calls executed, total: ${allToolCalls.length}, hasErrors: ${executionResult.hasErrors}`
      );

      // Make follow-up call to get AI response from tool results
      console.log(`[ToolExecutionManager] 🔄 Making follow-up call...`);
      await this._webviewMessenger.sendThinkingStatus(true, 'reviewing');

      console.log(
        `[ToolExecutionManager] 📋 Follow-up request has ${request.messages.length} messages (full history preserved)`
      );

      let followUpResponse = '';
      let newToolCalls: any[] = [];

      // Pass the current tool calls to follow-up so it knows what was just executed
      try {
        for await (const result of this._streamingCore.streamFollowUp(
          request,
          executionResult.hasErrors,
          executionResult.errorSummary,
          toolDefinitions,
          currentToolCalls
        )) {
          followUpResponse = result.response;
          newToolCalls = result.toolCalls;
        }
      } catch (error) {
        console.error('[ToolExecutionManager] Follow-up stream error:', error);
        // Continue with what we have - the tool results are in the conversation
        followUpResponse = '';
        newToolCalls = [];
      }

      // Ensure we have some response content (tool results are in conversation anyway)
      if (!followUpResponse) {
        console.log(
          `[ToolExecutionManager] [WARNING] Follow-up stream returned empty response. Tool results are available in conversation.`
        );
        followUpResponse =
          "I've executed the tool and the results are now available in the conversation above.";
      }

      // Check if AI wants to make more tool calls (autonomous recovery)
      if (newToolCalls.length > 0) {
        console.log(
          `[ToolExecutionManager] 🔧 AI requested ${newToolCalls.length} recovery tool calls`
        );

        // Check for duplicates against ALL previous tool calls in this conversation
        const filteredNewToolCalls = this._filterDuplicateToolCalls(newToolCalls, allToolCalls);

        if (filteredNewToolCalls.length > 0) {
          console.log(
            `[ToolExecutionManager] [OK] Proceeding with ${filteredNewToolCalls.length} new tool calls (${newToolCalls.length - filteredNewToolCalls.length} duplicates blocked)`
          );
          currentToolCalls = filteredNewToolCalls;
          currentResponse = followUpResponse;
          currentThinking = ''; // Reset thinking for next cycle
          // Continue loop to execute recovery tools
        } else {
          console.log(
            `[ToolExecutionManager] [BLOCKED] All ${newToolCalls.length} recovery tool calls were duplicates - completing response`
          );
          // All tool calls were duplicates, treat as completion
          currentResponse = this._streamingCore.updateFinalMessage(
            currentMessageId!,
            followUpResponse || 'I have the information from the previous tool calls.',
            executionResult.hasErrors,
            currentResponse
          );
          break; // Exit tool execution loop
        }
      } else {
        // No more tool calls, add final message and exit loop
        console.log(`[ToolExecutionManager] [OK] No more tool calls, completing response`);
        // Ensure we have content to display
        const finalResponse =
          followUpResponse ||
          (executionResult.hasErrors
            ? 'I attempted to use tools to help with your request, but encountered errors. Please review the results above and try again.'
            : 'I have completed the requested action. The results are available above.');
        currentResponse = this._streamingCore.updateFinalMessage(
          currentMessageId!,
          finalResponse,
          executionResult.hasErrors,
          currentResponse
        );
        break; // Exit tool execution loop
      }
    }

    const reachedCycleLimit = toolExecutionCycle >= this.MAX_TOOL_EXECUTION_CYCLES;

    // Check if we hit the recursion limit
    if (reachedCycleLimit) {
      console.log(
        `[ToolExecutionManager] [WARNING] Reached maximum tool execution cycles (${this.MAX_TOOL_EXECUTION_CYCLES})`
      );
      const limitMessage = `I've reached the maximum number of tool execution attempts (${this.MAX_TOOL_EXECUTION_CYCLES} cycles). Let me know if you'd like me to try a different approach.`;
      this._tabSystem.addMessage({
        role: 'assistant',
        content: limitMessage,
      });
      currentResponse = limitMessage;
    }

    return {
      assistantResponse: currentResponse,
      currentMessageId,
      allToolCalls,
      reachedCycleLimit,
    };
  }

  /**
   * Filter out duplicate tool calls by comparing against previous tool calls
   */
  private _filterDuplicateToolCalls(newToolCalls: any[], previousToolCalls: any[]): any[] {
    return newToolCalls.filter((newCall: any) => {
      const newCallName = newCall.function?.name || newCall.name;
      const newCallArgs = newCall.function?.arguments || JSON.stringify(newCall.parameters || {});

      const isDuplicate = previousToolCalls.some((prevCall: any) => {
        const prevCallName = prevCall.name;
        const prevCallArgs = JSON.stringify(prevCall.parameters || {});

        const sameFunction = newCallName === prevCallName;
        const sameArguments = newCallArgs === prevCallArgs;
        return sameFunction && sameArguments;
      });

      if (isDuplicate) {
        console.log(`[ToolExecutionManager] [BLOCKED] Blocked duplicate tool call: ${newCallName}`);
        return false;
      }
      return true;
    });
  }
}
