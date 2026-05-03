/**
 * Streaming Core
 * Handles main streaming logic with tool calling support
 */

import { OllamaClient } from '../../../core/ollama/OllamaClient';
import { MESSAGE_TYPES } from '../../../shared/constants';
import { ConversationTabSystem } from '../../ConversationTabSystem';
import { WebviewViewProvider } from '../../WebviewViewProvider';

export class StreamingCore {
  private _isCancelled: boolean = false;
  private _currentStreamId: string | null = null;

  constructor(
    private _ollamaClient: OllamaClient,
    private _tabSystem: ConversationTabSystem,
    private _webviewViewProvider: WebviewViewProvider
  ) {}

  /**
   * Cancel the current streaming operation
   */
  public cancelStreaming(): void {
    console.log('[StreamingCore] Cancelling streaming operation');
    this._isCancelled = true;

    this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.STREAM_CANCELLED,
      payload: {
        streamId: this._currentStreamId,
        timestamp: new Date(),
      },
    });
  }

  /**
   * Check if streaming is cancelled
   */
  public isCancelled(): boolean {
    return this._isCancelled;
  }

  /**
   * Reset cancellation state
   */
  public resetCancellation(): void {
    this._isCancelled = false;
    this._currentStreamId = `stream-${Date.now()}`;
  }

  /**
   * Get current stream ID
   */
  public getCurrentStreamId(): string | null {
    return this._currentStreamId;
  }

  /**
   * Sanitizes a chunk by removing system tags and reasoning blocks
   */
  private _sanitizeChunkContent(content: string): string {
    if (!content) return '';

    // Remove system tags and reasoning tags from the streamed output
    let sanitized = content.replace(
      /\[SYSTEM_OBSERVATION_START\][\s\S]*?\[SYSTEM_OBSERVATION_END\]/g,
      ''
    );
    sanitized = sanitized.replace(/<think>[\s\S]*?<\/think>/g, '');

    return sanitized;
  }

  /**
   * Stream response chunks from Ollama
   */
  public async *streamChunks(
    request: any,
    toolDefinitions: any[],
    onContentChunk: (content: string) => void,
    onToolCalls: (toolCalls: any[]) => void
  ): AsyncIterable<{ assistantResponse: string; thinking: string; toolCalls: any[] }> {
    let assistantResponse = '';
    let thinking = ''; // NEW: Accumulate thinking for gpt-oss models
    let toolCalls: any[] = [];
    let chunkCount = 0;

    console.log(`[StreamingCore] 📡 Starting stream from Ollama...`);

    for await (const chunk of this._ollamaClient.streamCompletionWithTools(
      request,
      toolDefinitions
    )) {
      chunkCount++;
      if (chunkCount % 10 === 0) {
        console.log(`[StreamingCore] 📦 Received ${chunkCount} chunks so far...`);
      }

      // Check for cancellation
      if (this._isCancelled) {
        console.log('[StreamingCore] [X] Stream cancelled by user');
        throw new Error('Stream cancelled by user');
      }

      // NEW: Handle thinking chunks (for gpt-oss models)
      if (chunk.delta.thinking) {
        thinking += chunk.delta.thinking;
        if (thinking.length % 100 === 0) {
          console.log(`[StreamingCore] [THINKING] Accumulated thinking: ${thinking.length} chars`);
        }
      }

      // Handle content chunks
      if (chunk.delta.content && !chunk.delta.toolCalls) {
        const rawContent = chunk.delta.content;

        // Filter out tool-related content patterns
        const isToolContent =
          rawContent.match(/^[\s]*\{[\s]*"(path|arguments|function)":/) ||
          rawContent.match(/^Reading file:|^Writing to:|^Executing:/) ||
          (rawContent.includes('{"path":') && rawContent.includes('"text":')) ||
          rawContent.match(/^\s*I'll (read|write|check|execute)\s/);

        if (!isToolContent) {
          // Sanitize content before updating and sending
          const cleanContent = this._sanitizeChunkContent(rawContent);

          if (cleanContent) {
            chunk.delta.content = cleanContent; // Mutate chunk delta for the UI
            onContentChunk(cleanContent);
            await this._webviewViewProvider.postMessage({
              type: MESSAGE_TYPES.STREAM_CHUNK,
              payload: chunk,
            });
            assistantResponse += cleanContent;
          }
        }
      }

      if (chunk.delta.toolCalls) {
        console.log(
          `[StreamingCore] 🔧 Received tool calls in chunk:`,
          chunk.delta.toolCalls.length
        );
        toolCalls.push(...chunk.delta.toolCalls);
        onToolCalls(chunk.delta.toolCalls);
      }
    }

    console.log(`[StreamingCore] 📦 Stream completed with ${chunkCount} total chunks`);
    console.log(`[StreamingCore] [THINKING] Thinking length: ${thinking.length} chars`);
    console.log(`[StreamingCore] 📝 Assistant response length: ${assistantResponse.length} chars`);
    console.log(`[StreamingCore] 🔧 Tool calls count: ${toolCalls.length}`);

    yield { assistantResponse, thinking, toolCalls };
  }

  /**
   * Stream follow-up response after tool execution
   * Returns both the response text and any new tool calls the AI wants to make
   */
  public async *streamFollowUp(
    request: any,
    hasErrors: boolean,
    errorSummary: string,
    toolDefinitions: any[],
    previousToolCalls: any[] = []
  ): AsyncIterable<{ response: string; toolCalls: any[] }> {
    console.log(`[StreamingCore] 🔄 Making follow-up call to get AI response from tool results...`);
    console.log(`[StreamingCore] 📋 Request has ${request.messages.length} messages`);
    console.log(`[StreamingCore] 🔧 Tool definitions count: ${toolDefinitions.length}`);
    console.log(`[StreamingCore] 🔧 Previous tool calls count: ${previousToolCalls.length}`);

    // Log the last few messages to see full conversation history
    const lastMessages = request.messages.slice(-5);
    console.log(
      `[StreamingCore] 📝 Last 5 messages:`,
      lastMessages.map((m: any) => ({
        role: m.role,
        hasContent: !!m.content,
        contentPreview: m.content?.substring(0, 50),
        hasThinking: !!m.thinking,
        thinkingLength: m.thinking?.length || 0,
        hasToolCalls: !!m.tool_calls,
        toolCallsCount: m.tool_calls?.length || 0,
        toolCallNames: m.tool_calls?.map((tc: any) => tc.function.name) || [],
      }))
    );

    // CRITICAL: Thinking limits to prevent infinite loops
    const MAX_THINKING_CHUNKS = 100;
    const MAX_THINKING_SIZE = 10240; // 10KB
    let thinkingChunkCount = 0;
    let thinkingSize = 0;

    // Build a summary of what tools were just called for the AI's reference
    const toolCallSummary = previousToolCalls
      .map((tc: any) => {
        const args = JSON.parse(tc.function.arguments);
        const argsSummary = Object.entries(args)
          .map(([key, value]) => `${key}="${value}"`)
          .join(', ');
        return `- ${tc.function.name}(${argsSummary})`;
      })
      .join('\n');

    let followUpResponse = '';
    let newToolCalls: any[] = [];

    try {
      // Add explicit instruction to generate response based on tool results
      if (hasErrors) {
        console.log(
          `[StreamingCore] [WARNING] Tool execution had errors, adding error context to follow-up request`
        );

        request.messages.push({
          role: 'system',
          content: `IMPORTANT: The previous tool execution encountered errors:\n${errorSummary}\n\nAnalyze the error and the suggested recovery actions in the tool results. If you can recover by using DIFFERENT tools (like fileSearch, grepSearch, or listDirectory), do so immediately. Otherwise, explain to the user what went wrong and suggest next steps.`,
          thinking: undefined,
        } as any);
      } else {
        console.log(
          `[StreamingCore] [OK] Tool execution succeeded, adding instruction to use results`
        );

        const conversationMemoryInstruction = `CRITICAL MEMORY CONTEXT:

You just executed these tools:
${toolCallSummary}

The tool results are in the conversation history above. You can see them in the "tool" role messages.

CRITICAL - READ THIS CAREFULLY:
*** Finding a file path is NOT the same as reading file contents ***
- If you did fileSearch and got a path, you MUST call readFile to show contents
- Users asking "what's in this file?" need the CONTENTS, not the path location
- Only stop calling tools when you have ACTUAL INFORMATION the user needs

IMPORTANT INSTRUCTIONS - READ CAREFULLY:
1. READ the tool results carefully - they contain the information you need
2. If you only found file LOCATIONS (from fileSearch), continue with readFile to get CONTENTS
3. If tool results answer the user's actual question (contents, search results, etc), STOP calling tools and answer NOW
4. DO NOT call tools "just to be thorough" - every tool call costs the user money
5. DO NOT call the same tools again with the same parameters - you already have the results
6. ONLY call additional tools if the results show you're missing critical information to answer the user
7. Remember: You have the FULL conversation history including all previous tool calls and results

COST AWARENESS:
- Every tool call costs the user credits
- Unnecessary tool calls waste money and time
- Be efficient: Get what you need, then answer the user

Example of WRONG behavior (wastes user credits):
- User asks: "what's in App.tsx?"
- You call: fileSearch("App.tsx") → finds "src/webview/App.tsx"
- You call: fileSearch("App.tsx") AGAIN [X] (Duplicate! Wastes credits!)
- You call: listAllWorkspaceFiles() [X] (Not needed! Wastes credits!)
- You call: grepSearch("App") [X] (Not needed! Wastes credits!)

Example of RIGHT behavior (efficient, saves user credits):
- User asks: "what's in App.tsx?"
- You call: fileSearch("App.tsx") → finds "src/webview/App.tsx"
- You call: readFile("src/webview/App.tsx") → gets file content
- You answer: "Here's what's in App.tsx: [content]" [OK] (Efficient! Only 2 tool calls needed!)

Example of BEST behavior (even more efficient):
- User asks: "what's in App.tsx?"
- You call: fileSearch("App.tsx") → finds "src/webview/App.tsx"
- You call: readFile("src/webview/App.tsx") → gets file content
- You answer the user immediately [OK] (Perfect! Got the answer, stopped calling tools!)

DECISION TREE:
1. Look at the tool results you just received
2. Ask yourself: "Do these results answer the user's question?"
   - YES → Answer the user NOW. Do NOT call more tools.
   - NO → Ask yourself: "What specific information am I missing?"
3. If you're missing information, call ONLY the tools needed to get that specific information
4. Once you have the answer, STOP and respond to the user

Now, based on the tool results above, provide a helpful response to the user. If the results answer their question, respond immediately without calling more tools.`;

        request.messages.push({
          role: 'system',
          content: conversationMemoryInstruction,
          thinking: undefined,
        } as any);
      }

      // CRITICAL: Pass tool definitions to allow AI to make recovery tool calls
      console.log(
        `[StreamingCore] 🚀 Starting follow-up stream with ${toolDefinitions.length} tool definitions...`
      );
      let chunkCount = 0;
      for await (const chunk of this._ollamaClient.streamCompletionWithTools(
        request,
        toolDefinitions // Pass tools to allow autonomous recovery
      )) {
        chunkCount++;
        if (this._isCancelled) {
          console.log(`[StreamingCore] [X] Follow-up cancelled`);
          break;
        }

        // CRITICAL: Limit thinking chunks to prevent infinite loops
        if (chunk.delta.thinking) {
          thinkingChunkCount++;
          thinkingSize += chunk.delta.thinking.length;

          console.log(
            `[StreamingCore] [THINKING] Follow-up thinking chunk ${thinkingChunkCount}/${MAX_THINKING_CHUNKS}: ${chunk.delta.thinking.length} chars (total: ${thinkingSize} bytes)`
          );

          // Check if we've exceeded thinking limits
          if (thinkingChunkCount >= MAX_THINKING_CHUNKS) {
            console.error(
              `[StreamingCore] [ERROR] Exceeded maximum thinking chunks (${MAX_THINKING_CHUNKS}). Stopping stream to prevent infinite loop.`
            );
            break;
          }

          if (thinkingSize >= MAX_THINKING_SIZE) {
            console.error(
              `[StreamingCore] [ERROR] Exceeded maximum thinking size (${MAX_THINKING_SIZE} bytes). Stopping stream to prevent infinite loop.`
            );
            break;
          }
        }

        if (chunk.delta.content) {
          const rawContent = chunk.delta.content;
          const cleanContent = this._sanitizeChunkContent(rawContent);

          if (cleanContent) {
            chunk.delta.content = cleanContent;
            followUpResponse += cleanContent;

            // Stream the sanitized follow-up response to the webview
            await this._webviewViewProvider.postMessage({
              type: MESSAGE_TYPES.STREAM_CHUNK,
              payload: chunk,
            });
          }
        }

        // NEW: Capture tool calls from follow-up (autonomous recovery)
        if (chunk.delta.toolCalls && chunk.delta.toolCalls.length > 0) {
          console.log(
            `[StreamingCore] 🔧 AI making recovery tool calls: ${chunk.delta.toolCalls.length}`
          );

          // Filter out duplicate tool calls (same tool with same parameters)
          const filteredToolCalls = chunk.delta.toolCalls.filter((newCall: any) => {
            const isDuplicate = previousToolCalls.some((prevCall: any) => {
              const sameFunction = newCall.function.name === prevCall.function.name;
              const sameArguments = newCall.function.arguments === prevCall.function.arguments;
              return sameFunction && sameArguments;
            });

            if (isDuplicate) {
              console.log(
                `[StreamingCore] [BLOCKED] Blocked duplicate tool call: ${newCall.function.name}(${newCall.function.arguments})`
              );
              return false;
            }
            return true;
          });

          if (filteredToolCalls.length > 0) {
            console.log(
              `[StreamingCore] [OK] Allowing ${filteredToolCalls.length} new tool calls (${chunk.delta.toolCalls.length - filteredToolCalls.length} duplicates blocked)`
            );
            newToolCalls.push(...filteredToolCalls);
          } else {
            console.log(
              `[StreamingCore] [BLOCKED] All ${chunk.delta.toolCalls.length} tool calls were duplicates - blocked`
            );
          }
        }
      }

      console.log(
        `[StreamingCore] [OK] Follow-up completed: ${chunkCount} chunks, ${followUpResponse.length} chars, ${newToolCalls.length} new tool calls, ${thinkingChunkCount} thinking chunks (${thinkingSize} bytes)`
      );

      // CRITICAL: If we got lots of thinking but no response, this is an error
      if (thinkingChunkCount > 50 && followUpResponse.length === 0) {
        console.error(
          `[StreamingCore] [ERROR] Infinite thinking loop detected: ${thinkingChunkCount} thinking chunks but 0 response chars. This is a model behavior issue.`
        );
      }
    } catch (error) {
      console.error('[StreamingCore] Follow-up call failed:', error);
      // Don't throw - return what we have so far
      console.log(
        `[StreamingCore] [WARNING] Returning partial follow-up: ${followUpResponse.length} chars, ${newToolCalls.length} tool calls`
      );
    }

    yield { response: followUpResponse, toolCalls: newToolCalls };
  }

  /**
   * Update final message in tab (instead of adding a new one)
   */
  public updateFinalMessage(
    currentMessageId: string,
    followUpResponse: string,
    hasErrors: boolean,
    assistantResponse: string
  ): string {
    if (followUpResponse) {
      console.log(
        `[StreamingCore] 💬 Updating message ${currentMessageId} with follow-up response: ${followUpResponse.length} chars`
      );
      // Update the existing message instead of creating a new one
      return followUpResponse;
    } else {
      // AI gave no text response — use a fallback
      console.log(`[StreamingCore] [WARNING] No follow-up response, using fallback message`);
      const fallback = hasErrors
        ? `I encountered an error while executing the tools. Please check the error details above and try a different approach.`
        : 'I completed the operation. Let me know if you need anything else.';
      return fallback;
    }
  }
}
