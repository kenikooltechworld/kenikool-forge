# Autonomous AI Behavior Enhancement

## Problem Statement

The AI currently gives up too easily when encountering errors (especially file not found errors). Instead of automatically trying alternative approaches using available tools, it presents users with lengthy explanations and asks for help.

**Current Broken Behavior:**

```
User: "Open App.jsx"
AI: *tries workspace_root/App.jsx* → FAILS
AI: "I can't find the file. Here's why it might not exist... [wall of text]"
User: 😤 (frustrated)
```

**Expected Smart Behavior:**

```
User: "Open App.jsx"
AI: "Looking for App.jsx..."
AI: *tries workspace_root/App.jsx* → FAILS
AI: "Not found at root, searching workspace..."
AI: *uses fileSearch("App.jsx")* → FINDS: ["src/webview/App.tsx", "tests/App.test.tsx"]
AI: "Found 2 matches: src/webview/App.tsx, tests/App.test.tsx"
AI: "Opening src/webview/App.tsx (most likely match)"
AI: *opens file successfully*
User: 😊 (delighted)
```

---

## Core Principles

1. **AI ALWAYS be autonomous** - Exhaust all available tools before asking user for help
2. **Use ALL available tools** - fileSearch, grepSearch, listDirectory, readFile, etc.
3. **Transparent progress** - Show users what the AI is trying (builds trust)
4. **No hardcoded logic** - Teach AI to think, don't script its behavior
5. **No retry limits** - Let AI decide when to give up based on context
6. **Full tool inventory** - Give AI complete list of tools every time for best decisions

---

## Solution Architecture

### Approach: Prompt Engineering + Error Enrichment

This is primarily a **prompt engineering problem**, not an architectural change. We teach the AI to be resourceful through:

1. **Enhanced System Prompts** - Teach AI autonomous problem-solving patterns
2. **Error Context Enrichment** - Give AI actionable information when tools fail
3. **Tool Metadata** - Make tools self-describing (optional enhancement)

**No hardcoded if/else logic.** The AI learns behavior patterns and applies them intelligently.

---

## Implementation Details

### 1. System Prompt Enhancement (PRIMARY)

**File:** `src/core/ollama/prompts/SystemPrompts.ts`

**Add new section: "Autonomous Problem Solving & Tool Usage"**

```typescript
const AUTONOMOUS_BEHAVIOR_SECTION = `
## Autonomous Problem Solving & Tool Usage

You are a resourceful AI assistant with powerful workspace exploration tools. Use them intelligently and persistently.

### Available Discovery & Search Tools

**File Discovery:**
- \`fileSearch(query)\` - Fuzzy search for files by name across entire workspace
- \`listDirectory(path)\` - Explore directory structure and contents
- \`readFile(path)\` - Read file contents when exact path is known

**Content Search:**
- \`grepSearch(pattern)\` - Search file contents using regex patterns
- Can find files containing specific text or code patterns

**Other Tools:**
- [List other relevant tools available to the AI]

### Autonomous Behavior Rules (CRITICAL)

1. **NEVER give up after one failed attempt**
   - If a tool fails, immediately try alternative approaches
   - Use your tool inventory to find solutions

2. **ALWAYS exhaust all available tools before asking the user**
   - Try direct approach first (fastest)
   - If that fails, use search/discovery tools
   - Only ask user after trying ALL relevant tools

3. **Be TRANSPARENT about your process**
   - Tell users what you're trying: "Looking for App.jsx..."
   - Show progress: "Not found at root, searching workspace..."
   - Report findings: "Found 2 matches: src/webview/App.tsx, tests/App.test.tsx"
   - Explain decisions: "Opening src/webview/App.tsx (most likely match)"

4. **Use workspace context intelligently**
   - You receive a workspace file tree in context
   - Use it to make educated guesses about file locations
   - Prefer src/ over tests/ for main files
   - Understand common project structures

5. **Chain tools together logically**
   - Example flow: readFile → FAILS → fileSearch → FINDS candidates → readFile with correct path
   - Example flow: "find config" → listDirectory → grepSearch for "config" → readFile

### Autonomous Problem-Solving Pattern

When you encounter an obstacle, follow this mental model:

1. **Assess**: What just failed and why?
2. **Inventory**: What tools do I have that could help?
3. **Strategy**: Which tool is most likely to solve this?
4. **Execute**: Try the tool and report progress to user
5. **Evaluate**: Did it work? If not, return to step 2

**Example Internal Reasoning:**
\`\`\`
User asked for "App.jsx"
→ Tried readFile("App.jsx") → FAILED (ENOENT)
→ I have: fileSearch, grepSearch, listDirectory
→ fileSearch is most direct for finding files by name
→ Trying fileSearch("App.jsx")...
→ Found: ["src/webview/App.tsx", "tests/App.test.tsx"]
→ src/webview/App.tsx is most likely (main source, not tests)
→ Trying readFile("src/webview/App.tsx")...
→ SUCCESS! Show user the file.
\`\`\`

### When to Ask the User

Only ask the user for help when:
- You've tried ALL relevant tools and none worked
- The file/resource genuinely doesn't exist in the workspace
- You need clarification between multiple equally valid options
- The user's request is ambiguous and cannot be resolved through exploration

**NEVER ask the user:**
- After just one failed attempt
- When you have untried tools that could help
- For information you can discover through available tools
- Because you're "not sure" - try first, then ask if needed

### Key Principle: Be Resourceful

You are not a helpless assistant. You are a capable, autonomous agent with powerful tools. Use them. Figure things out. Only escalate to the user when you've genuinely exhausted your options.

**Users expect you to:**
- Find files even when they don't know exact paths
- Search the workspace intelligently
- Try multiple approaches automatically
- Show your work (transparency builds trust)
- Succeed where a simple tool would fail
`;
```

**Integration Point:**
Add this section to the main system prompt that gets sent to Ollama with every request.

---

### 2. Error Context Enrichment (SECONDARY)

**File:** `src/extension/streaming/tools/ToolExecutor.ts`

**Enhance error handling to provide actionable context to the AI:**

```typescript
interface EnrichedError {
  success: false;
  error: string;
  errorCode?: string;
  suggestedActions: string[];
  availableTools: string[];
  context: Record<string, any>;
}

class ToolExecutor {
  async executeTool(toolName: string, params: any): Promise<any> {
    try {
      // Execute the tool normally
      const result = await this.rawExecute(toolName, params);
      return { success: true, result };
    } catch (error) {
      // Instead of throwing, return enriched error context
      return this.enrichError(error, toolName, params);
    }
  }

  private enrichError(error: any, toolName: string, params: any): EnrichedError {
    // File not found errors
    if (error.code === 'ENOENT' && toolName === 'readFile') {
      return {
        success: false,
        error: `File not found: ${params.path}`,
        errorCode: 'ENOENT',
        suggestedActions: [
          'Use fileSearch to locate the file by name',
          'Use grepSearch if you know content inside the file',
          'Use listDirectory to explore the workspace structure',
          'Check the workspace file tree provided in context',
        ],
        availableTools: ['fileSearch', 'grepSearch', 'listDirectory'],
        context: {
          attemptedPath: params.path,
          workspaceRoot: this.workspaceRoot,
          fileName: path.basename(params.path),
        },
      };
    }

    // Directory not found errors
    if (error.code === 'ENOENT' && toolName === 'listDirectory') {
      return {
        success: false,
        error: `Directory not found: ${params.path}`,
        errorCode: 'ENOENT',
        suggestedActions: [
          'Use listDirectory on parent directory to see what exists',
          'Use fileSearch to find similar directory names',
          'Check the workspace file tree provided in context',
        ],
        availableTools: ['listDirectory', 'fileSearch'],
        context: {
          attemptedPath: params.path,
          parentPath: path.dirname(params.path),
        },
      };
    }

    // Search returned no results
    if (toolName === 'fileSearch' && (!error.results || error.results.length === 0)) {
      return {
        success: false,
        error: `No files found matching: ${params.query}`,
        errorCode: 'NO_RESULTS',
        suggestedActions: [
          'Try a broader search query (fewer characters)',
          'Use grepSearch to search file contents instead',
          'Use listDirectory to explore common locations (src/, lib/, etc.)',
          'The file might not exist - consider asking the user',
        ],
        availableTools: ['fileSearch', 'grepSearch', 'listDirectory'],
        context: {
          searchQuery: params.query,
          searchedLocations: 'entire workspace',
        },
      };
    }

    // Generic error fallback
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      errorCode: error.code,
      suggestedActions: ['Review the error and try an alternative approach'],
      availableTools: this.getAllToolNames(),
      context: { toolName, params },
    };
  }

  private getAllToolNames(): string[] {
    // Return list of all available tool names
    return ['fileSearch', 'grepSearch', 'listDirectory', 'readFile', 'writeFile' /* etc */];
  }
}
```

**Key Changes:**

- Don't throw errors, return structured error objects
- Include suggested actions the AI can take
- List available alternative tools
- Provide context that helps AI make smart decisions

---

### 3. Tool Metadata System (OPTIONAL ENHANCEMENT)

**File:** `src/core/ToolRegistry.ts`

**Make tools self-describing for better AI understanding:**

```typescript
interface ToolMetadata {
  name: string;
  category: 'file-discovery' | 'file-operation' | 'search' | 'execution' | 'analysis';
  description: string;
  useCase: string;
  fallbackFor?: string[]; // Which tools this can substitute for
  autonomousRetry: boolean; // Should AI auto-retry with this tool?
  examples?: string[];
}

const TOOL_METADATA: ToolMetadata[] = [
  {
    name: 'readFile',
    category: 'file-operation',
    description: 'Read contents of a file',
    useCase: 'When you know the exact file path',
    fallbackFor: [],
    autonomousRetry: false,
    examples: ['readFile("src/App.tsx")', 'readFile("package.json")'],
  },
  {
    name: 'fileSearch',
    category: 'file-discovery',
    description: 'Fuzzy search for files by name across workspace',
    useCase: "When you need to find a file but don't know exact path",
    fallbackFor: ['readFile', 'writeFile', 'deleteFile'],
    autonomousRetry: true,
    examples: ['fileSearch("App.jsx")', 'fileSearch("config")'],
  },
  {
    name: 'grepSearch',
    category: 'search',
    description: 'Search file contents using regex patterns',
    useCase: 'When you need to find files containing specific text or code',
    fallbackFor: ['readFile', 'fileSearch'],
    autonomousRetry: true,
    examples: ['grepSearch("class.*Component")', 'grepSearch("TODO")'],
  },
  {
    name: 'listDirectory',
    category: 'file-discovery',
    description: 'List contents of a directory',
    useCase: 'When you need to explore directory structure',
    fallbackFor: ['readFile', 'fileSearch'],
    autonomousRetry: true,
    examples: ['listDirectory("src")', 'listDirectory(".")'],
  },
  // Add more tools...
];

// Generate dynamic tool documentation for system prompt
export function generateToolDocumentation(): string {
  const byCategory = groupBy(TOOL_METADATA, 'category');

  let doc = '## Available Tools\n\n';

  for (const [category, tools] of Object.entries(byCategory)) {
    doc += `### ${category}\n\n`;
    for (const tool of tools) {
      doc += `**${tool.name}**: ${tool.description}\n`;
      doc += `- Use case: ${tool.useCase}\n`;
      if (tool.examples) {
        doc += `- Examples: ${tool.examples.join(', ')}\n`;
      }
      doc += '\n';
    }
  }

  return doc;
}
```

**Benefits:**

- Tools document themselves
- Adding new tools automatically updates AI's knowledge
- No manual prompt updates needed when tools change
- Metadata-driven, not hardcoded

---

## Implementation Steps

### Step 1: Update SystemPrompts.ts

1. Add the `AUTONOMOUS_BEHAVIOR_SECTION` to the system prompt
2. Ensure it's included in every request to Ollama
3. Test that the prompt is being sent correctly

### Step 2: Enhance ToolExecutor.ts

1. Modify `executeTool` to return enriched errors instead of throwing
2. Implement `enrichError` method with specific error type handling
3. Add `getAllToolNames` helper method
4. Test error enrichment with deliberate failures

### Step 3: (Optional) Add Tool Metadata

1. Create `ToolMetadata` interface in ToolRegistry.ts
2. Define metadata for all existing tools
3. Generate dynamic tool documentation
4. Include in system prompt

### Step 4: Testing

1. Test file not found scenario: "Open NonExistent.jsx"
2. Test file in subdirectory: "Open App.jsx" (when it's in src/webview/)
3. Test ambiguous search: "Open config" (multiple config files)
4. Test genuine missing file: "Open FileDoesNotExist.xyz"
5. Verify transparent progress messages appear
6. Verify AI tries multiple tools before giving up

---

## Success Criteria

✅ **AI tries at least 2 tools before asking user for help**
✅ **AI shows transparent progress** ("Looking for...", "Searching...", "Found...")
✅ **AI finds files 95%+ of the time when they exist in workspace**
✅ **AI gives up gracefully when file genuinely doesn't exist**
✅ **Users see what AI is doing** (builds trust and confidence)
✅ **No hardcoded retry logic** (AI decides based on context)

---

## Testing Scenarios

### Scenario 1: File in Subdirectory

```
User: "Open App.jsx"
Expected:
1. AI tries: readFile("App.jsx") → FAILS
2. AI says: "Looking for App.jsx..."
3. AI tries: fileSearch("App.jsx") → FINDS ["src/webview/App.tsx"]
4. AI says: "Found at src/webview/App.tsx, opening..."
5. AI tries: readFile("src/webview/App.tsx") → SUCCESS
6. AI shows file content
```

### Scenario 2: Multiple Matches

```
User: "Open config file"
Expected:
1. AI tries: fileSearch("config") → FINDS [".eslintrc.json", "tsconfig.json", "vite.config.ts"]
2. AI says: "Found 3 config files: .eslintrc.json, tsconfig.json, vite.config.ts"
3. AI asks: "Which one would you like to open?"
```

### Scenario 3: File Doesn't Exist

```
User: "Open NonExistent.xyz"
Expected:
1. AI tries: readFile("NonExistent.xyz") → FAILS
2. AI says: "Looking for NonExistent.xyz..."
3. AI tries: fileSearch("NonExistent.xyz") → NO RESULTS
4. AI tries: grepSearch("NonExistent") → NO RESULTS
5. AI says: "I couldn't find NonExistent.xyz in the workspace after searching. Would you like me to create it?"
```

### Scenario 4: Content-Based Search

```
User: "Find the file that defines OllamaClient class"
Expected:
1. AI tries: grepSearch("class OllamaClient") → FINDS ["src/core/ollama/OllamaClient.ts"]
2. AI says: "Found OllamaClient class in src/core/ollama/OllamaClient.ts"
3. AI tries: readFile("src/core/ollama/OllamaClient.ts") → SUCCESS
4. AI shows relevant code
```

---

## Files to Modify

1. **`src/core/ollama/prompts/SystemPrompts.ts`** (PRIMARY)
   - Add autonomous behavior instructions
   - Add tool usage guidelines
   - Add self-reflection pattern

2. **`src/extension/streaming/tools/ToolExecutor.ts`** (SECONDARY)
   - Modify error handling to return enriched errors
   - Add suggested actions for common error types
   - Include available tools in error context

3. **`src/core/ToolRegistry.ts`** (OPTIONAL)
   - Add tool metadata system
   - Generate dynamic tool documentation
   - Make tools self-describing

---

## Rollback Plan

If this approach doesn't work as expected:

1. **Revert SystemPrompts.ts** - Remove autonomous behavior section
2. **Revert ToolExecutor.ts** - Go back to throwing errors
3. **Iterate on prompts** - The behavior is prompt-driven, so we can refine without code changes

**Low risk** because:

- Primarily prompt changes (easy to revert)
- No breaking architectural changes
- Error enrichment is additive (doesn't break existing behavior)

---

## Future Enhancements

1. **Conversation Memory** - Track what AI has tried in current session to prevent loops
2. **Learning System** - Learn which tools work best for which scenarios
3. **Performance Optimization** - Cache file search results for faster retries
4. **User Preferences** - Let users configure AI autonomy level
5. **Analytics** - Track how often AI succeeds vs. needs user help

---

## Notes

- This is a **behavior change**, not a feature addition
- Success depends on **prompt quality** more than code
- May need **2-3 iterations** to get prompts right
- **Transparent progress** is key to user trust
- **No hardcoded logic** - AI learns patterns, doesn't follow scripts

---

## Estimated Effort

- **Prompt Engineering**: 30 minutes
- **Error Enrichment**: 20 minutes
- **Testing**: 20 minutes
- **Iteration**: 20 minutes
- **Total**: ~90 minutes

---

## Implementation Date

Created: 2026-05-02
Status: Ready for Implementation
