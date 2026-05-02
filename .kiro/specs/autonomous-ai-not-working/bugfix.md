# Bugfix Spec: AI Not Being Autonomous Despite Autonomous Behavior Implementation

## Bug Description

The AI is giving up after one failed tool attempt instead of automatically trying alternative tools, despite having:

1. Comprehensive autonomous behavior instructions in system prompts
2. Error enrichment system that suggests recovery actions
3. All necessary tools available (fileSearch, grepSearch, listDirectory, etc.)

**User Report**: "the ai has files tools, folders tools, workspace tools to use as he like, why given up after one attemt while it has all the tools needed? this is stupidity, the ai is not smart or intelligent or autonomous"

**Specific Example**:

- User asks: "what do you see in App.tsx?"
- AI tries: `readFile("src/App.tsx")` → FAILS (ENOENT)
- AI should: Automatically try `fileSearch("App.tsx")`
- AI actually does: Gives generic error message and stops

## Root Cause Analysis

### Investigation Findings

1. ✅ **System Prompts ARE Being Sent**
   - File: `src/core/ollama/prompts/SystemPrompts.ts`
   - Contains comprehensive autonomous behavior instructions
   - Includes `buildAutonomousExecutionProtocol()` and `buildAutonomousProblemSolving()`
   - System prompt is prepended as first message in `CompletionStreamer.ts` (line 147-157)

2. ✅ **Error Enrichment IS Working**
   - File: `src/extension/streaming/tools/ToolExecutor.ts`
   - `enrichError()` method adds suggested actions and available tools
   - For ENOENT errors, suggests: "Use fileSearch(...) to locate the file"
   - Enriched error is included in tool result message

3. ❌ **CRITICAL PROBLEM: Follow-Up Call Blocks Tool Usage**
   - File: `src/extension/streaming/core/StreamingCore.ts`
   - Lines 178-180 (error case): Adds system message "Do NOT attempt to call any tools"
   - Lines 186-188 (success case): Adds system message "Do NOT call any more tools"
   - **This directly contradicts the autonomous behavior instructions!**

### The Contradiction

```
System Prompt (beginning of conversation):
"You are an AUTONOMOUS AI. When a tool fails, IMMEDIATELY use search tools to find the correct resource."

Tool Result (after readFile fails):
{
  "error": "File not found: src/App.tsx",
  "suggestedActions": ["Use fileSearch('App.tsx') to locate the file"],
  "availableTools": ["fileSearch", "grepSearch", "listDirectory"]
}

System Message (follow-up call):
"Do NOT attempt to call any tools."  ← BLOCKS AUTONOMY!
```

The AI is being told to be autonomous and use tools, but then immediately told NOT to use tools. This prevents the autonomous behavior from working.

### Why This Happens

The current architecture assumes:

1. AI makes tool calls
2. Tools execute
3. AI provides final response (NO MORE TOOLS)

But autonomous behavior requires:

1. AI makes tool calls
2. Tools execute (some may fail)
3. **AI sees failures and makes MORE tool calls to recover**
4. Repeat until success or exhaustion
5. AI provides final response

## Bug Condition

**Bug Condition C(X)**: Given a conversation state X where:

- A tool execution failed with an enriched error containing suggested recovery actions
- The AI has autonomous behavior instructions in its system prompt
- The follow-up call includes a system message blocking tool usage

**Then**: The AI will NOT attempt recovery actions, violating the autonomous behavior requirement.

**Preservation Check**: The system should preserve autonomous behavior across tool execution cycles.

**Fix Check**: After the fix, the AI should be able to make additional tool calls in response to enriched error suggestions.

## Solution Design

### Approach 1: Remove "Do NOT call tools" Instruction (RECOMMENDED)

**Changes**:

1. Remove the system messages that block tool usage in follow-up calls
2. Allow the AI to make additional tool calls if needed
3. Add recursion limit to prevent infinite loops (max 5 tool execution cycles)
4. Let the AI naturally stop when it has enough information

**Pros**:

- Enables true autonomous behavior
- AI can recover from errors automatically
- Follows the autonomous behavior instructions in system prompt
- Simple implementation

**Cons**:

- Need to add recursion limit to prevent infinite loops
- May result in more tool calls (but that's the desired behavior)

### Approach 2: Conditional Tool Blocking

**Changes**:

1. Only block tools if NO errors occurred
2. If errors occurred with suggested actions, allow tool calls
3. Add explicit instruction to try suggested recovery actions

**Pros**:

- More controlled behavior
- Prevents unnecessary tool calls on success

**Cons**:

- More complex logic
- Still somewhat restrictive

### Approach 3: Separate Error Recovery Phase

**Changes**:

1. Add explicit "error recovery" phase after tool failures
2. In recovery phase, allow only suggested tools
3. After recovery, block tools

**Pros**:

- Very controlled and predictable
- Clear separation of concerns

**Cons**:

- Most complex implementation
- May still be too restrictive

## Recommended Solution: Approach 1

Remove the "Do NOT call tools" instruction and implement a recursion limit.

### Implementation Plan

#### File 1: `src/extension/streaming/core/StreamingCore.ts`

**Change 1**: Remove tool-blocking system messages

```typescript
// BEFORE (lines 178-180):
request.messages.push({
  role: 'system',
  content: `IMPORTANT: The previous tool execution encountered errors:\n${errorSummary}\n\nPlease explain to the user what went wrong and suggest next steps. Do NOT attempt to call any tools.`,
  thinking: undefined,
} as any);

// AFTER:
request.messages.push({
  role: 'system',
  content: `IMPORTANT: The previous tool execution encountered errors:\n${errorSummary}\n\nAnalyze the error and the suggested recovery actions. If you can recover by using the suggested tools, do so. Otherwise, explain to the user what went wrong.`,
  thinking: undefined,
} as any);
```

```typescript
// BEFORE (lines 186-188):
request.messages.push({
  role: 'system',
  content: `The tools have been executed successfully and their results are in the conversation history above. Please provide a helpful response to the user based on the tool results. Summarize what you found and answer their question. Do NOT call any more tools.`,
  thinking: undefined,
} as any);

// AFTER:
request.messages.push({
  role: 'system',
  content: `The tools have been executed successfully and their results are in the conversation history above. Please provide a helpful response to the user based on the tool results. Summarize what you found and answer their question.`,
  thinking: undefined,
} as any);
```

#### File 2: `src/extension/handlers/StreamingHandler.ts`

**Change 2**: Add recursion limit for tool execution cycles

```typescript
// Add at the beginning of streamResponseWithTools method:
const MAX_TOOL_EXECUTION_CYCLES = 5;
let toolExecutionCycle = 0;

// Wrap the tool execution block in a loop:
while (toolCalls.length > 0 && toolExecutionCycle < MAX_TOOL_EXECUTION_CYCLES) {
  toolExecutionCycle++;
  console.log(
    `[StreamingHandler] 🔄 Tool execution cycle ${toolExecutionCycle}/${MAX_TOOL_EXECUTION_CYCLES}`
  );

  // ... existing tool execution code ...

  // After follow-up call, check if AI wants to call more tools:
  // Parse followUpResponse for new tool calls
  // If found, continue loop
  // If not found, break loop
}

if (toolExecutionCycle >= MAX_TOOL_EXECUTION_CYCLES) {
  console.log(
    `[StreamingHandler] ⚠️ Reached maximum tool execution cycles (${MAX_TOOL_EXECUTION_CYCLES})`
  );
}
```

### Testing Plan

1. **Test Case 1: File Not Found Recovery**
   - User asks: "what do you see in App.tsx?"
   - AI tries: `readFile("src/App.tsx")` → FAILS
   - **Expected**: AI automatically tries `fileSearch("App.tsx")`
   - **Expected**: AI finds file and reads it successfully

2. **Test Case 2: Directory Not Found Recovery**
   - User asks: "list files in components folder"
   - AI tries: `listDirectory("components")` → FAILS
   - **Expected**: AI automatically tries `fileSearch("components")`
   - **Expected**: AI finds directory and lists contents

3. **Test Case 3: Search No Results Recovery**
   - User asks: "find the config file"
   - AI tries: `fileSearch("config")` → NO RESULTS
   - **Expected**: AI tries broader search or alternative approach
   - **Expected**: AI tries `grepSearch` or `listDirectory`

4. **Test Case 4: Recursion Limit**
   - Simulate scenario where AI keeps calling tools
   - **Expected**: Stops after 5 cycles
   - **Expected**: Provides explanation to user

5. **Test Case 5: Successful Tool Execution**
   - User asks: "read package.json"
   - AI tries: `readFile("package.json")` → SUCCESS
   - **Expected**: AI provides response without additional tool calls
   - **Expected**: No unnecessary tool calls

### Success Criteria

1. ✅ AI automatically tries alternative tools after failures
2. ✅ AI uses suggested recovery actions from enriched errors
3. ✅ AI stops after successful tool execution
4. ✅ Recursion limit prevents infinite loops
5. ✅ User sees transparent progress messages
6. ✅ No "Do NOT call tools" blocking autonomous behavior

## Implementation Notes

- The key insight is that autonomous behavior requires the AI to have the FREEDOM to make additional tool calls
- The system prompt already contains comprehensive autonomous behavior instructions
- The error enrichment already provides suggested recovery actions
- We just need to REMOVE the blocking instruction and add a safety limit
- This is a simple fix with high impact on user experience

## Related Files

- `src/core/ollama/prompts/SystemPrompts.ts` - Contains autonomous behavior instructions
- `src/extension/streaming/tools/ToolExecutor.ts` - Contains error enrichment
- `src/extension/streaming/core/StreamingCore.ts` - Contains tool-blocking instructions (TO FIX)
- `src/extension/handlers/StreamingHandler.ts` - Contains tool execution flow (TO ENHANCE)
