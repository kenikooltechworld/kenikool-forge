# Research: How Kiro, Copilot, and Qodo Handle Workspace Context

## Executive Summary

All three platforms solve the workspace context problem differently, but they share a common principle: **context must be persistent, structured, and automatically available to the AI agent without requiring the user to specify it repeatedly.**

---

## 1. KIRO'S APPROACH

### Core Strategy: Persistent Context Layers

Kiro uses a **multi-layered context system** that separates concerns:

#### Layer 1: Automatic Context (Always Available)

- **Working directory**: Automatically included in every session
- **Operating system**: Automatically detected and included
- **No configuration needed** - this is built-in

#### Layer 2: Agent Resources (Persistent, Configured Once)

- Defined in agent configuration files (`.kiro/agent.json`)
- Uses URI schemes to specify context type:
  - `file://` - Files loaded directly into context at startup
  - `skill://` - Skills with metadata loaded at startup
  - `knowledgeBase://` - Indexed content searched on demand
- Examples:
  ```json
  {
    "resources": ["file://README.md", "file://docs/**/*.md", "file://src/config.py"]
  }
  ```

#### Layer 3: Steering Files (Persistent Knowledge)

- Markdown files in `.kiro/steering/` directory
- Provide persistent knowledge about workspace conventions
- Automatically included in all conversations
- Examples: `product.md`, `structure.md`, `tech.md`, `testing.md`
- **Key insight**: Instead of explaining conventions in every chat, steering files ensure consistent patterns

#### Layer 4: Session Context (Temporary)

- Added per-session using `/context add` command
- Only available for current session
- Can be made permanent by moving to agent resources

### Key Principle: Context Window Management

- Context files are limited to 75% of model's context window
- Files exceeding limit are automatically dropped
- Knowledge bases don't consume context until searched
- Provides `/context show` command to view usage

### Why This Works

1. **Automatic**: Working directory and OS are always available
2. **Persistent**: Agent resources and steering files survive across sessions
3. **Structured**: Different context types for different purposes
4. **Efficient**: Knowledge bases avoid context bloat for large codebases
5. **Transparent**: Users can see exactly what context is being used

---

## 2. GITHUB COPILOT'S APPROACH

### Core Strategy: Semantic Search + Automatic Tool Selection

Copilot uses an **intelligent search-based approach** rather than pre-loading context:

#### Automatic Search Tools (Always Available)

When you send a prompt, Copilot automatically selects the right combination of tools:

1. **Semantic Search** (`#codebase`)
   - Finds code by meaning, not keywords
   - Requires workspace index (built automatically)
   - Works for GitHub, Azure DevOps, and local workspaces
   - GitHub indexes are often instantly available

2. **Text Search**
   - Searches file content for text matches
   - Works without index

3. **Grep**
   - Searches for exact text or regex patterns
   - Works without index

4. **File Search**
   - Finds files by name or glob pattern
   - Works without index

5. **Usages**
   - Combines Find All References, Find Implementation, Go to Definition
   - Traces how symbols are used across files

6. **List Directory**
   - Lists directory contents to explore structure

7. **Read File**
   - Reads specific file content

#### Automatic Indexing

- **GitHub repositories**: Indexed by GitHub (instant for most projects)
- **Azure DevOps**: Automatically indexed and maintained
- **Local workspaces**: Copilot builds semantic index automatically
- **Status visible**: Indexing status shown in VS Code status bar

#### What Copilot Has Access To

- All indexable files (except `.gitignore` files)
- Directory structure with nested folders
- Code symbols and definitions
- Currently selected text or visible text in editor
- Conversation history and previous tool results

### Key Principle: Iterative Context Discovery

When asked "add error handling to the payment service", Copilot:

1. Uses semantic search to find payment-related code
2. Uses grep to find existing error handling patterns
3. Uses usages to trace how payment functions are called
4. Uses file search to locate related config and test files
5. Reads relevant files and makes coordinated changes

**This is how a developer would explore the codebase** - from multiple angles until complete picture emerges.

### Why This Works

1. **Automatic**: No configuration needed
2. **Intelligent**: Selects right tools for the task
3. **Scalable**: Works for 5-file projects to 500,000-file projects
4. **Efficient**: Only retrieves what's needed
5. **Iterative**: Performs follow-up searches until context is complete

---

## 3. QODO'S APPROACH

### Core Strategy: Deep Indexing + Agentic Reasoning

Qodo uses a **multi-repo intelligence engine** with persistent codebase understanding:

#### Core Components

1. **Indexing Layer**
   - Indexes repositories from supported Git providers
   - Creates structured, multi-layered understanding of codebase
   - Supports thousands of repositories
   - Maintains years of commit history

2. **Retrieval Layer**
   - Advanced retrieval pipelines (not just nearby code)
   - Finds relevant functions, docs, commit history, architectural patterns
   - Multi-repo retrieval across thousands of repositories

3. **Agentic Reasoning Layer**
   - Specialized agents analyze retrieved context
   - Understands relationships and dependencies
   - Reasons like a senior engineer would

4. **Generation Layer**
   - Crafts clear, accurate responses grounded in understanding

#### Two Agent Types

1. **Ask Agent**: Fast answers from indexed codebase
   - Example: "What does this function do?"
   - Uses pre-built index for quick responses

2. **Deep Research (Principal Engineer) Agent**: Multi-step reasoning
   - Example: "What would break if we refactor this?"
   - Performs complex analysis across services

#### Key Capabilities

- **Full Codebase Context**: Understands entire system, not isolated changes
- **Cross-Repository Reasoning**: Reasons across multiple services
- **Architectural Understanding**: Knows how components connect
- **Impact Analysis**: Predicts what breaks before merging
- **Best Practices**: Finds internal examples and patterns

### Why This Works

1. **Persistent**: Deep indexing survives across sessions
2. **Comprehensive**: Understands entire codebase, not just files
3. **Intelligent**: Agentic reasoning understands relationships
4. **Enterprise-Scale**: Supports thousands of repos
5. **Proactive**: Finds context without being asked

---

## COMPARISON TABLE

| Aspect                  | Kiro                          | Copilot                      | Qodo                     |
| ----------------------- | ----------------------------- | ---------------------------- | ------------------------ |
| **Context Strategy**    | Persistent layers             | Automatic search             | Deep indexing            |
| **Configuration**       | Agent resources + steering    | Automatic                    | Automatic indexing       |
| **Workspace Root**      | Automatic (working directory) | Automatic (workspace folder) | Automatic (Git provider) |
| **Path Resolution**     | Relative to working directory | Relative to workspace        | Relative to repository   |
| **Context Persistence** | Across sessions               | Per-session + index          | Across sessions          |
| **Scalability**         | 75% context window limit      | 5 to 500K files              | Thousands of repos       |
| **Search Type**         | Structured + semantic         | Semantic + text + grep       | Semantic + agentic       |
| **User Configuration**  | Required (resources)          | None needed                  | None needed              |
| **Best For**            | Projects with clear standards | General development          | Enterprise codebases     |

---

## KEY INSIGHTS FOR KENIKOOL FORGE

### What We Got Right

1. ✓ Passing workspace root to AI (like Copilot and Qodo do automatically)
2. ✓ Making it available in every message (like Kiro's persistent context)
3. ✓ Using relative paths from workspace root

### What We're Missing

1. **Automatic Indexing**: We should build a semantic index of the workspace
2. **Intelligent Search**: We should automatically select search tools like Copilot does
3. **Persistent Understanding**: We should maintain codebase understanding across sessions like Qodo
4. **Steering Files**: We should support persistent knowledge files like Kiro

### The Real Problem We Solved

- **Symptom**: AI searching for `package.json`
- **Root Cause**: AI didn't know workspace root upfront
- **Our Fix**: Pass workspace root in every message (like Copilot's automatic context)
- **Better Fix**: Add semantic indexing + intelligent search (like Copilot) + persistent steering (like Kiro)

### Recommended Next Steps for Kenikool Forge

1. **Phase 1 (Current)**: ✓ Pass workspace root in every message
2. **Phase 2**: Build semantic index of workspace on startup
3. **Phase 3**: Implement intelligent tool selection (like Copilot)
4. **Phase 4**: Add steering file support (like Kiro)
5. **Phase 5**: Add knowledge base support for large codebases (like Kiro)

---

## CONCLUSION

The three platforms solve workspace context differently but share core principles:

1. **Automatic**: Context should be available without user configuration
2. **Persistent**: Context should survive across sessions
3. **Intelligent**: AI should automatically select what context it needs
4. **Efficient**: Context should not bloat the context window
5. **Transparent**: Users should see what context is being used

Our current fix (passing workspace root in every message) aligns with **Copilot's automatic context approach**. To match Kiro and Qodo's sophistication, we need to add indexing and intelligent search.
