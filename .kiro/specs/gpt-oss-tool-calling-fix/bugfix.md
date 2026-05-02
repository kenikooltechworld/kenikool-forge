# GPT-OSS Tool Calling Fix - Complete Guide

## Bug Description

**Current Behavior**: When using gpt-oss models (gpt-oss:120b-cloud, gpt-oss:20b-cloud) with Ollama, the AI outputs tool calls as raw JSON text instead of executing them properly. For example, instead of calling `readFile`, the model outputs `{"path":"my-react-app/src/App.jsx"}` as text content.

**Expected Behavior**: The model should use Ollama's structured `tool_calls` format to properly invoke tools, which then get executed by our ToolExecutor.

## Root Causes (5 Problems Identified)

### Problem 1: Missing `thinking` Field Preservation

**Critical Issue**: gpt-oss models REQUIRE the `thinking` (chain-of-thought/reasoning) field from previous assistant messages to be passed back in subsequent requests. Without this, tool calling performance degrades significantly and the model falls back to outputting tool calls as text.

**Evidence**:

- Ollama docs: "It is necessary to accumulate the partial fields in order to maintain the history of the conversation. This is particularly important for tool calling where the thinking, tool call from the model, and the executed tool result must be passed back to the model in the next request."
- Research shows F1 score drops significantly without passing thinking field back

### Problem 2: Not Enabling `think` Parameter

**Issue**: gpt-oss models need the `think` parameter enabled to output reasoning. Unlike other models that use boolean `true/false`, gpt-oss requires `"low"`, `"medium"`, or `"high"`.

**Current Code**: We're not setting `think` parameter in our Ollama API requests.

### Problem 3: Not Capturing `thinking` Field from Responses

**Issue**: Ollama API returns a `thinking` field in the response message, but we're not capturing or storing it.

**Current Code**: Our `CompletionChunk` type and streaming logic don't handle the `thinking` field.

### Problem 4: Not Accumulating `thinking` During Streaming

**Issue**: When streaming responses, we need to accumulate BOTH `thinking` and `content` fields from chunks, then pass BOTH back in the next message.

**Current Code**: We only accumulate `content` and `tool_calls`, ignoring `thinking`.

### Problem 5: Follow-Up Call Format Mismatch

**Critical Issue**: When making the follow-up call after tool execution, the code was passing an **empty tools array `[]`** while the assistant message still contained `tool_calls`. This format mismatch confused gpt-oss models, causing them to generate no response or minimal content.

**Evidence**:

- Follow-up call in `StreamingCore.ts` passed `[]` for tools parameter
- Assistant message in request history contained `tool_calls` field
- gpt-oss saw tool calls in history but no tool definitions
- Model entered confused state and generated minimal/no content
- Resulted in fallback message: "I completed the operation. Let me know if you need anything else."

**Root Cause**: The code attempted to "force text response only" by passing empty tools array, but this created a context mismatch that broke gpt-oss's reasoning chain.

### Problem 6: No Explicit Instruction for Follow-Up Response

**Issue**: The follow-up call only added a system message when tools failed (`hasErrors` was true). When tools succeeded, there was NO explicit instruction telling the model to generate a response summarizing the results.

**Current Code**: System message only added for errors, not for successful tool execution.

### Problem 7: Assistant Message Contains tool_calls in Follow-Up Request

**Critical Issue**: When making the follow-up call after tool execution, the assistant message in the request history still contained the `tool_calls` field. This caused the model to see the previous tool calls and try to continue calling tools, despite the system instruction telling it not to.

**Evidence**:

- Logs show: `[StreamingCore] ⚠️ AI requested tool calls in follow-up despite empty tools array, stopping`
- Model generated thinking (32 chunks) but then tried to call tools again
- Result: 0 chars of content, triggering fallback message
- Root cause: Model saw `tool_calls` in assistant message and tried to continue the tool calling sequence

**Solution**: Remove the `tool_calls` field from assistant messages before making the follow-up call, while preserving `thinking` and `content` fields that the model needs.

## Complete Solution

### Files to Modify

1. **src/shared/types.ts** - Add `thinking` field to types ✅ DONE
2. **src/core/ollama/streaming/CompletionStreamer.ts** - Enable `think` parameter and capture `thinking` field ✅ DONE
3. **src/extension/streaming/core/StreamingCore.ts** - Accumulate `thinking` during streaming AND fix follow-up call ✅ DONE
4. **src/extension/handlers/StreamingHandler.ts** - Pass `thinking` back in messages, pass tool definitions to follow-up, AND remove tool_calls from assistant messages ✅ DONE
5. **src/extension/ConversationTabSystem.ts** - Store `thinking` in conversation history

### Implementation Details

#### Step 1: Update Types (src/shared/types.ts)

Add `thinking` field to message types:

```typescript
export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  thinking?: string; // NEW: Chain-of-thought reasoning
  tool_calls?: ToolCall[];
  tool_name?: string;
  images?: string[];
}

export interface CompletionChunk {
  id: string;
  model: ModelId;
  delta: {
    content?: string;
    thinking?: string; // NEW: Reasoning trace
    toolCalls?: Array<{
      id: string;
      type: 'function';
      function: {
        name: string;
        arguments: string;
      };
    }>;
    finishReason?: 'stop' | 'length' | 'tool_calls';
  };
  metadata: {
    timestamp: Date;
    chunkIndex: number;
    totalChunks: number;
  };
}
```

#### Step 2: Enable `think` Parameter (src/core/ollama/streaming/CompletionStreamer.ts)

In `streamCompletionWithTools` method, add `think` parameter for gpt-oss models:

```typescript
// Determine if this is a gpt-oss model
const isGptOss = request.model.includes('gpt-oss');

const requestBody: any = {
  model: request.model,
  messages,
  stream: true,
  options: {
    temperature: request.temperature ?? 0.7,
    num_predict: request.maxTokens ?? 2048,
  },
};

// Enable thinking for gpt-oss models
if (isGptOss) {
  requestBody.think = 'medium'; // Options: 'low', 'medium', 'high'
  console.log(`[CompletionStreamer] Enabled thinking mode for gpt-oss model`);
}

if (tools && tools.length > 0) {
  requestBody.tools = tools;
  console.log(`[OllamaClient] Including ${tools.length} tools in request`);
}
```

#### Step 3: Capture `thinking` Field (src/core/ollama/streaming/CompletionStreamer.ts)

In `_processStreamWithTools` method, capture the `thinking` field:

```typescript
if (data.message?.thinking) {
  const chunk: CompletionChunk = {
    id: this._generateChunkId(),
    model: modelId,
    delta: {
      thinking: data.message.thinking, // NEW: Capture thinking
    },
    metadata: {
      timestamp: new Date(),
      chunkIndex: chunkIndex++,
      totalChunks: -1,
    },
  };
  yield chunk;
}

if (data.message?.content) {
  const chunk: CompletionChunk = {
    id: this._generateChunkId(),
    model: modelId,
    delta: {
      content: data.message.content,
    },
    metadata: {
      timestamp: new Date(),
      chunkIndex: chunkIndex++,
      totalChunks: -1,
    },
  };
  yield chunk;
}
```

#### Step 4: Accumulate `thinking` During Streaming (src/extension/streaming/core/StreamingCore.ts)

Update `streamChunks` method to accumulate thinking:

```typescript
public async *streamChunks(
  request: any,
  toolDefinitions: any[],
  onContentChunk: (content: string) => void,
  onToolCalls: (toolCalls: any[]) => void
): AsyncIterable<{ assistantResponse: string; thinking: string; toolCalls: any[] }> {
  let assistantResponse = '';
  let thinking = ''; // NEW: Accumulate thinking
  let toolCalls: any[] = [];
  let chunkCount = 0;

  console.log(`[StreamingCore] 📡 Starting stream from Ollama...`);

  for await (const chunk of this._ollamaClient.streamCompletionWithTools(
    request,
    toolDefinitions
  )) {
    chunkCount++;

    // Check for cancellation
    if (this._isCancelled) {
      console.log('[StreamingCore] ❌ Stream cancelled by user');
      throw new Error('Stream cancelled by user');
    }

    // Handle thinking chunks
    if (chunk.delta.thinking) {
      thinking += chunk.delta.thinking;
      console.log(`[StreamingCore] 🧠 Received thinking chunk: ${chunk.delta.thinking.length} chars`);
    }

    // Handle content chunks
    if (chunk.delta.content && !chunk.delta.toolCalls) {
      const rawContent = chunk.delta.content;
      const cleanContent = this._sanitizeChunkContent(rawContent);

      if (cleanContent) {
        chunk.delta.content = cleanContent;
        onContentChunk(cleanContent);
        await this._webviewViewProvider.postMessage({
          type: MESSAGE_TYPES.STREAM_CHUNK,
          payload: chunk,
        });
      }
    }

    if (chunk.delta.content) {
      assistantResponse += chunk.delta.content;
    }

    if (chunk.delta.toolCalls) {
      console.log(`[StreamingCore] 🔧 Received tool calls in chunk:`, chunk.delta.toolCalls.length);
      toolCalls.push(...chunk.delta.toolCalls);
      onToolCalls(chunk.delta.toolCalls);
    }
  }

  console.log(`[StreamingCore] 📦 Stream completed with ${chunkCount} total chunks`);
  console.log(`[StreamingCore] 🧠 Thinking length: ${thinking.length} chars`);
  console.log(`[StreamingCore] 📝 Assistant response length: ${assistantResponse.length} chars`);
  console.log(`[StreamingCore] 🔧 Tool calls count: ${toolCalls.length}`);

  yield { assistantResponse, thinking, toolCalls };
}
```

#### Step 4b: Fix Follow-Up Call (src/extension/streaming/core/StreamingCore.ts)

**CRITICAL FIX**: Update `streamFollowUp` to pass tool definitions and add explicit instructions:

```typescript
public async *streamFollowUp(
  request: any,
  hasErrors: boolean,
  errorSummary: string,
  toolDefinitions: any[] // NEW: Accept tool definitions
): AsyncIterable<string> {
  console.log(`[StreamingCore] 🔄 Making follow-up call to get AI response from tool results...`);
  console.log(`[StreamingCore] 📋 Request has ${request.messages.length} messages`);
  console.log(`[StreamingCore] 🔧 Tool definitions count: ${toolDefinitions.length}`);

  let followUpResponse = '';

  try {
    // Add explicit instruction to generate response based on tool results
    if (hasErrors) {
      request.messages.push({
        role: 'system',
        content: `IMPORTANT: The previous tool execution encountered errors:\n${errorSummary}\n\nPlease explain to the user what went wrong and suggest next steps. Do NOT attempt to call any tools.`,
        thinking: undefined,
      } as any);
    } else {
      // NEW: Add instruction for successful tool execution
      request.messages.push({
        role: 'system',
        content: `The tools have been executed successfully and their results are in the conversation history above. Please provide a helpful response to the user based on the tool results. Summarize what you found and answer their question. Do NOT call any more tools.`,
        thinking: undefined,
      } as any);
    }

    // CRITICAL FIX: Pass tool definitions again so model has full context
    // This prevents format mismatch where model sees tool_calls but no tool definitions
    for await (const chunk of this._ollamaClient.streamCompletionWithTools(
      request,
      toolDefinitions // Pass tools again for context (model won't call them due to system instruction)
    )) {
      if (this._isCancelled) {
        break;
      }

      if (chunk.delta.thinking) {
        console.log(`[StreamingCore] 🧠 Follow-up thinking chunk: ${chunk.delta.thinking.length} chars`);
      }

      if (chunk.delta.content) {
        const rawContent = chunk.delta.content;
        const cleanContent = this._sanitizeChunkContent(rawContent);

        if (cleanContent) {
          chunk.delta.content = cleanContent;
          followUpResponse += cleanContent;

          await this._webviewViewProvider.postMessage({
            type: MESSAGE_TYPES.STREAM_CHUNK,
            payload: chunk,
          });
        }
      }

      // If the AI somehow still wants to call tools, stop here
      if (chunk.delta.toolCalls && chunk.delta.toolCalls.length > 0) {
        console.log(`[StreamingCore] ⚠️ AI requested tool calls in follow-up despite instruction, stopping`);
        break;
      }
    }

    console.log(`[StreamingCore] ✅ Follow-up completed: ${followUpResponse.length} chars`);
  } catch (error) {
    console.error('[StreamingCore] Follow-up call failed:', error);
  }

  yield followUpResponse;
}
```

#### Step 5: Pass `thinking` Back in Messages, Pass Tool Definitions to Follow-Up, AND Remove tool_calls (src/extension/handlers/StreamingHandler.ts)

Update the message handling to include thinking, pass tool definitions to follow-up, and remove tool_calls from assistant messages:

```typescript
// After streaming completes and we have the assistant response
const { assistantResponse, thinking, toolCalls } = streamResult;

// Add assistant message with thinking field
const assistantMessage: Message = {
  role: 'assistant',
  content: assistantResponse,
  thinking: thinking, // NEW: Include thinking
  toolCalls: allToolCalls.length > 0 ? allToolCalls : undefined,
};

this._tabSystem.addMessage(assistantMessage);

// Add to request for next call
request.messages.push({
  role: 'assistant',
  content: assistantResponse,
  thinking: thinking, // NEW: Pass thinking back
  tool_calls: toolCalls.map(tc => ({
    type: 'function',
    function: {
      name: tc.function.name,
      arguments: tc.function.arguments,
    },
  })),
} as any);

// Execute tool calls...

// CRITICAL FIX: Remove tool_calls from assistant messages to prevent model from trying to continue
// The model needs thinking and content, but tool_calls confuses it into trying to call more tools
console.log(`[StreamingHandler] 🧹 Cleaning messages: removing tool_calls from assistant messages`);
const cleanedMessages = request.messages.map((msg: any) => {
  if (msg.role === 'assistant' && msg.tool_calls) {
    const { tool_calls, ...cleanedMsg } = msg;
    console.log(
      `[StreamingHandler] 🧹 Removed tool_calls from assistant message (had ${tool_calls.length} calls)`
    );
    return cleanedMsg;
  }
  return msg;
});

// Create cleaned request for follow-up
const followUpRequest = {
  ...request,
  messages: cleanedMessages,
};

// Make follow-up call with cleaned messages and tool definitions
let followUpResponse = '';
for await (const response of this._streamingCore.streamFollowUp(
  followUpRequest, // Use cleaned request instead of original
  executionResult.hasErrors,
  executionResult.errorSummary,
  toolDefinitions // NEW: Pass tool definitions for context
)) {
  followUpResponse = response;
}
```

#### Step 6: Store `thinking` in Conversation (src/extension/ConversationTabSystem.ts)

Update `addMessage` to handle thinking field:

```typescript
public addMessage(message: Message): void {
  const activeTab = this.getActiveTab();
  if (!activeTab) {
    console.error('[ConversationTabSystem] No active tab to add message to');
    return;
  }

  // Store the complete message including thinking
  activeTab.messages.push({
    ...message,
    thinking: message.thinking, // Preserve thinking field
  });

  // Notify webview
  this._webviewViewProvider.postMessage({
    type: MESSAGE_TYPES.MESSAGE_ADDED,
    payload: {
      tabId: activeTab.id,
      message: message,
    },
  });
}
```

## Testing Strategy

### Test Case 1: Simple Tool Call

**Input**: "Read the file src/App.tsx"
**Expected**: Model should output proper `tool_calls` structure, not raw JSON text
**Verify**: Check that `thinking` field is captured and passed back

### Test Case 2: Multiple Tool Calls

**Input**: "Read package.json and list the src directory"
**Expected**: Model should make multiple tool calls in sequence
**Verify**: Each tool call should have thinking preserved

### Test Case 3: Tool Call After Tool Execution

**Input**: After a tool executes, ask a follow-up question
**Expected**: Model should have context from previous thinking
**Verify**: Performance should not degrade on subsequent calls

### Test Case 4: Streaming with Thinking

**Input**: Any request that triggers tool calling
**Expected**: Thinking chunks should stream before content/tool_calls
**Verify**: UI should show thinking process (optional feature)

## Success Criteria

1. ✅ gpt-oss models properly output `tool_calls` structure instead of raw JSON text
2. ✅ `thinking` field is captured from Ollama API responses
3. ✅ `thinking` field is accumulated during streaming
4. ✅ `thinking` field is passed back in subsequent messages after tool calls
5. ✅ Tool definitions are passed to follow-up calls to prevent format mismatch
6. ✅ Explicit instructions added for follow-up responses (both success and error cases)
7. ✅ `tool_calls` field is removed from assistant messages before follow-up call
8. ✅ Tool calling works reliably across multiple turns
9. ✅ No performance degradation on subsequent tool calls
10. ✅ AI provides meaningful responses after tool execution instead of generic fallback
11. ✅ All existing tool calling functionality remains intact for other models

## References

- Ollama Thinking Docs: https://docs.ollama.com/capabilities/thinking
- Ollama Tool Calling Docs: https://docs.ollama.com/capabilities/tool-calling
- Ollama Streaming Docs: https://docs.ollama.com/capabilities/streaming
- Research: https://alde.dev/blog/proper-tool-calling-with-gpt-oss/
- GitHub Issue: https://github.com/ollama/ollama/issues/12158
- HuggingFace Discussion: https://huggingface.co/openai/gpt-oss-20b/discussions/80

## Notes

- The `think` parameter for gpt-oss accepts `"low"`, `"medium"`, or `"high"` (not boolean)
- The `thinking` field is also called `reasoning` or `reasoning_content` in some contexts
- This fix is specific to gpt-oss models and should not affect other models
- The thinking field can be optionally displayed in the UI to show the model's reasoning process
- Do NOT set `format: "json"` when using gpt-oss with tools
- **CRITICAL**: Follow-up calls MUST include tool definitions to prevent format mismatch
- **CRITICAL**: Follow-up calls MUST remove `tool_calls` from assistant messages to prevent the model from trying to continue calling tools
- The system instruction prevents the model from calling tools again while maintaining context
- This approach is superior to passing empty tools array which confuses the model
- The model needs `thinking` and `content` from assistant messages, but `tool_calls` confuses it
