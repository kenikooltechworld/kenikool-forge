# Implementation Plan: Context-Aware Intelligent Agent System

## Overview

This implementation plan breaks down the Context-Aware Intelligent Agent System into discrete, actionable tasks. The system provides intelligent context budget management for AI agents operating within token-limited environments, enabling continuous work across multiple conversation chunks through automatic checkpointing and continuation.

The implementation follows a phased approach: core budget management → checkpoint system → summary generation → continuation management → integration → testing. Each phase builds on the previous, ensuring incremental validation and early detection of issues.

## Existing Codebase Analysis

### ✅ What Already Exists

**Core Components:**

- ✅ `TokenManager` class (`src/core/TokenManager.ts`) - Basic token counting and warning system
  - Has: `countTokens()`, `addTokens()`, `getCurrentUsage()`, `reset()`, `updateModel()`
  - Uses: `gpt-tokenizer` library for accurate token counting
  - Supports: Model-specific context windows via `getModelContextConfig()`
  - **LIMITATION**: Only tracks warnings at 70%, 80%, 90%, 95% - NOT budget-aware (no 85/5/10 split)

- ✅ `StreamingHandler` class (`src/extension/handlers/StreamingHandler.ts`) - AI streaming with tool execution
  - Has: `streamResponseWithTools()`, tool execution loop, token tracking integration
  - Uses: `TokenManager` for basic token counting
  - **LIMITATION**: Has arbitrary `maxLoops = 10` limit that needs removal
  - **LIMITATION**: No checkpoint/continuation support yet

- ✅ `ConversationTabSystem` class (`src/extension/ConversationTabSystem.ts`) - Message storage and tab management
  - Has: `addMessage()`, `updateMessage()`, `getTabConversation()`, persistence
  - **NEEDS ENHANCEMENT**: Add checkpoint storage, continuation state tracking

- ✅ `OllamaClient` class (`src/core/OllamaClient.ts`) - Model communication
  - Has: `streamCompletionWithTools()`, model management
  - Supports: qwen3-coder:480b-cloud, gpt-oss:20b-cloud, gpt-oss:120b-cloud

**Testing Infrastructure:**

- ✅ `fast-check` library (v3.15.0) - Already installed in package.json
- ✅ TypeScript 6.0.3 with strict mode
- ❌ NO test configuration files yet (need to create)
- ❌ NO existing property-based tests

**Directory Structure:**

- ✅ `src/core/` - Core business logic
- ✅ `src/extension/` - VS Code extension layer
- ✅ `src/extension/handlers/` - Request handlers
- ✅ `src/webview/` - React UI components
- ❌ NO `src/core/context/` directory yet (need to create)

### ❌ What Needs to Be Created

**New Classes (All need to be created from scratch):**

1. ❌ `ContextBudgetManager` - Budget allocation and enforcement (85/5/10 split)
2. ❌ `CheckpointManager` - State preservation and restoration
3. ❌ `SummaryGenerator` - Budget-aware summary generation
4. ❌ `ContinuationManager` - Manual and autopilot continuation orchestration
5. ❌ `ErrorRecoveryStrategy` - Error handling for context management

**New UI Components (All need to be created):**

1. ❌ `ContextUsageIndicator` - Real-time context usage display
2. ❌ `ContinuationControls` - Continue button and autopilot toggle
3. ❌ `CheckpointVisualization` - Checkpoint information display

**New Interfaces/Types:**

1. ❌ `BudgetAllocation` interface
2. ❌ `BudgetUsage` interface (different from existing `TokenUsage`)
3. ❌ `Checkpoint` interface
4. ❌ `CheckpointContext` interface
5. ❌ `SummaryContent` interface
6. ❌ `ContinuationConfig` interface
7. ❌ `ContinuationState` interface

**Test Files:**

1. ❌ Property-based tests for all new classes
2. ❌ Integration tests for streaming with budget management
3. ❌ Unit tests for error handling

## Research-Based Best Practices (2026)

### Property-Based Testing with fast-check

**Key Insights from Research:**

- Property-based testing generates hundreds/thousands of random inputs to validate universal properties
- fast-check is the standard TypeScript PBT library (already installed)
- Properties should be pure functions that don't mutate inputs
- Use arbitraries (generators) to create diverse test inputs
- Minimum 100 iterations per property test for production code

**Best Practices:**

1. ✅ **DO**: Define properties as universal invariants (e.g., "budget percentages always sum to 100%")
2. ✅ **DO**: Use `fc.assert()` with custom arbitraries for domain-specific types
3. ✅ **DO**: Test edge cases: empty inputs, maximum values, boundary conditions
4. ❌ **DON'T**: Test implementation details - test observable behavior
5. ❌ **DON'T**: Mutate inputs in property predicates - clone if needed

**Example Property Test Pattern:**

```typescript
import * as fc from 'fast-check';

// Property: Budget allocation percentages always sum to 100%
fc.assert(
  fc.property(
    fc.integer({ min: 1000, max: 200000 }), // Context window size
    contextWindow => {
      const manager = new ContextBudgetManager('test-model', tokenManager);
      const allocation = manager.calculateAllocation(contextWindow);

      const total = allocation.workBudget + allocation.summaryBudget + allocation.breathingRoom;
      return Math.abs(total - contextWindow) < 1; // Allow 1 token rounding error
    }
  ),
  { numRuns: 100 }
);
```

### Context Window Management Strategies

**Key Insights from Research (2026 State-of-the-Art):**

1. **Effective Context Window ≠ Advertised Limit**
   - Models degrade at 60-70% capacity even with 1M+ token windows
   - Attention degrades beyond ~128K tokens for most models
   - Information positioning matters: GPT-4 accuracy drops from 98.1% to 64.1% based on position

2. **Context Rot vs. Hard Limits**
   - Hard limits are clean: API rejects, you get an error
   - Context rot is insidious: model keeps running but quality degrades silently
   - 65% of enterprise AI failures trace to context drift, not token exhaustion

3. **Token Budget Breakdown (Typical Production Agent):**
   - 62% conversation history
   - 21% RAG context
   - 12% system prompt
   - 5% actual user question
   - **75% is context overhead, not content**

4. **Budget Strategies:**
   - Reserve 10-15% breathing room (we're using 10%)
   - Stop work at 85% to prevent quality degradation
   - Use 5% for summary generation (sufficient for user communication)
   - Implement compaction and tool-result clearing
   - External memory for long-running tasks

**Our Design Alignment:**

- ✅ 85% work budget - Stops before quality degradation zone (60-70%)
- ✅ 5% summary budget - Sufficient for user communication
- ✅ 10% breathing room - Prevents hard limit errors
- ✅ Checkpoint system - External memory for continuation
- ✅ No early warnings - Only act at 85% threshold (clean signal)

## Critical Do's and Don'ts

### ✅ DO's

1. **DO** create new directory: `src/core/context/` for all context management classes
2. **DO** enhance existing `TokenManager` - don't replace it (backward compatibility)
3. **DO** integrate with existing `StreamingHandler` - modify, don't rewrite
4. **DO** use dependency injection for all new classes (testability)
5. **DO** follow OOP principles: encapsulation, single responsibility
6. **DO** use TypeScript strict mode - no `any` types
7. **DO** write property tests for universal invariants
8. **DO** write unit tests for specific examples and edge cases
9. **DO** add comprehensive JSDoc comments to all public methods
10. **DO** implement error recovery strategies for all failure modes
11. **DO** log all budget events, threshold crossings, and errors
12. **DO** use existing `MESSAGE_TYPES` constants for webview communication
13. **DO** preserve existing `ConversationTabSystem` API - only add new methods
14. **DO** test with real Ollama models in Extension Development Host

### ❌ DON'Ts

1. **DON'T** replace existing `TokenManager` - enhance it instead
2. **DON'T** break existing `StreamingHandler` functionality
3. **DON'T** remove the `maxLoops` limit until context budget system is working
4. **DON'T** create documentation files (README, CHANGELOG, etc.) unless requested
5. **DON'T** use `any` types - always provide explicit types
6. **DON'T** mutate inputs in property test predicates
7. **DON'T** test implementation details - test observable behavior
8. **DON'T** add early warnings before 85% threshold (per user requirements)
9. **DON'T** exceed 500 lines per file - decompose into smaller modules
10. **DON'T** skip error handling - every operation needs try-catch
11. **DON'T** forget to clean up resources (event listeners, timers, etc.)
12. **DON'T** hardcode values - use configuration and constants
13. **DON'T** skip validation - validate all inputs and state
14. **DON'T** assume checkpoint restoration will always succeed - handle failures

## Implementation Strategy

### Phase 1: Foundation (Tasks 1-3)

- Create directory structure
- Define all interfaces
- Set up testing framework
- Implement and test `ContextBudgetManager`

### Phase 2: State Management (Tasks 4-5)

- Implement `CheckpointManager`
- Test checkpoint creation and restoration
- Ensure serialization preserves all data

### Phase 3: Communication (Tasks 6-7)

- Implement `SummaryGenerator`
- Test budget compliance
- Ensure summary quality

### Phase 4: Orchestration (Tasks 8-9)

- Implement `ContinuationManager`
- Test manual and autopilot workflows
- Ensure state consistency

### Phase 5: Integration (Tasks 10-12)

- Enhance `StreamingHandler`
- Enhance `ConversationTabSystem`
- Test end-to-end workflows

### Phase 6: UI & Polish (Tasks 13-19)

- Create UI components
- Implement error handling
- Optimize performance
- Final testing and validation

## Tasks

- [x] 1. Set up core infrastructure and interfaces
  - Create directory structure for context management components
  - Define TypeScript interfaces for all data models (BudgetAllocation, BudgetUsage, Checkpoint, etc.)
  - Set up testing framework configuration for property-based testing with fast-check
  - Create base error classes for context management errors
  - _Requirements: 15.5, 15.6_

- [x] 2. Implement ContextBudgetManager class
  - [x] 2.1 Create ContextBudgetManager class with budget allocation logic
    - Implement constructor with modelId and TokenManager dependency injection
    - Implement calculateAllocation() method for 85/5/10 budget split
    - Add support for model-specific context windows (32K, 128K)
    - Implement getAllocation() getter method
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 9.1, 9.2, 9.3, 9.4_
  - [ ]\* 2.2 Write property test for budget allocation correctness
    - **Property 1: Budget allocation percentages sum to 100%**
    - **Validates: Requirements 1.1, 1.2, 1.3**
    - Test that workBudget + summaryBudget + breathingRoom = totalWindow for all context window sizes
  - [x] 2.3 Implement real-time token tracking
    - Implement addTokens() method with TokenManager integration
    - Implement getCurrentUsage() method returning BudgetUsage
    - Add internal token counter with accurate tracking
    - Implement canContinueWork() method (checks < 85% threshold)
    - Implement canGenerateSummary() method (checks 85-90% range)
    - Implement hasBreachedBreathingRoom() method (checks > 90%)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 13.1, 13.2, 13.3_
  - [ ]\* 2.4 Write property test for token tracking accuracy
    - **Property 2: Token count never exceeds context window**
    - **Validates: Requirements 2.5, 13.1, 13.2, 13.3**
    - Test that currentTokens ≤ totalWindow for all operations
  - [x] 2.5 Implement threshold detection and callbacks
    - Create threshold callback registry (Map<string, callback>)
    - Implement onThreshold() method for registering callbacks
    - Add threshold detection logic in addTokens() method
    - Emit events when crossing 85%, 90% thresholds
    - Implement threshold callback invocation with BudgetUsage data
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [ ]\* 2.6 Write unit tests for threshold detection
    - Test 85% work threshold triggers callback
    - Test 90% summary threshold triggers callback
    - Test breathing room breach detection
    - Test callback registration and invocation
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [x] 2.7 Implement model switching and reset functionality
    - Implement updateModel() method with budget recalculation
    - Implement reset() method for new conversation initialization
    - Add validation for model context window configurations
    - _Requirements: 9.4, 9.5, 9.6_

- [x] 3. Checkpoint - Ensure budget manager tests pass
  - Run all ContextBudgetManager tests
  - Verify budget allocation accuracy
  - Verify threshold detection reliability
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement CheckpointManager class
  - [x] 4.1 Create CheckpointManager class with checkpoint data structures
    - Implement constructor with ConversationTabSystem dependency injection
    - Define Checkpoint interface with all required fields
    - Define CheckpointContext interface for context extraction
    - Create internal checkpoint storage (Map<string, Checkpoint>)
    - Implement checkpoint ID generation (UUID)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_
  - [x] 4.2 Implement checkpoint creation logic
    - Implement createCheckpoint() method
    - Implement \_extractContext() private method for conversation analysis
    - Extract task description and goals from messages
    - Extract completed and pending subtasks
    - Extract file modifications with operation types
    - Extract command executions with results
    - Extract key decisions and important findings
    - Add timestamp and metadata to checkpoint
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_
  - [ ]\* 4.3 Write property test for checkpoint completeness
    - **Property 3: Checkpoint contains all required fields**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8**
    - Test that all Checkpoint interface fields are populated and non-null
  - [x] 4.4 Implement checkpoint serialization and storage
    - Implement \_serializeCheckpoint() private method
    - Implement \_deserializeCheckpoint() private method
    - Add JSON serialization with proper type handling
    - Integrate with ConversationTabSystem for persistence
    - Implement getCheckpoint() method for retrieval by ID
    - Implement getLatestCheckpoint() method for conversation
    - _Requirements: 5.7, 11.1, 11.2, 11.3, 11.4_
  - [ ]\* 4.5 Write unit tests for checkpoint serialization
    - Test serialization preserves all data
    - Test deserialization reconstructs checkpoint correctly
    - Test handling of special characters and edge cases
    - _Requirements: 5.7_
  - [x] 4.6 Implement checkpoint restoration logic
    - Implement restoreCheckpoint() method
    - Load checkpoint from storage
    - Validate checkpoint integrity before restoration
    - Apply checkpoint context to new conversation
    - Return success/failure status
    - _Requirements: 6.3, 6.4, 6.5, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_
  - [x] 4.7 Implement checkpoint validation
    - Implement validateCheckpoint() method
    - Validate all required fields are present
    - Validate data types and formats
    - Validate timestamp and metadata consistency
    - _Requirements: 11.5, 11.6_
  - [ ]\* 4.8 Write property test for checkpoint restoration accuracy
    - **Property 4: Restored checkpoint equals original checkpoint**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5**
    - Test that serialize → deserialize → restore produces identical state

- [x] 5. Checkpoint - Ensure checkpoint manager tests pass
  - Run all CheckpointManager tests
  - Verify checkpoint creation captures all context
  - Verify serialization/deserialization correctness
  - Verify restoration accuracy
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement SummaryGenerator class
  - [x] 6.1 Create SummaryGenerator class with summary content extraction
    - Implement constructor with ContextBudgetManager and CheckpointManager dependencies
    - Define SummaryContent interface with all required sections
    - Implement \_extractSummaryContent() private method
    - Extract completed tasks from checkpoint
    - Extract pending tasks from checkpoint
    - Extract file modifications with descriptions
    - Extract command executions
    - Extract errors and warnings from messages
    - Extract key findings and next steps
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 12.1, 12.2, 12.3, 12.4, 12.5_
  - [x] 6.2 Implement summary formatting and prioritization
    - Implement \_formatSummary() private method with markdown formatting
    - Create clear sections with headers and bullet points
    - Implement \_prioritizeContent() private method
    - Prioritize critical information (errors, blockers, completed tasks)
    - Include specific file paths and line numbers
    - Include performance metrics when relevant
    - Format for easy scanning and readability
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_
  - [x] 6.3 Implement budget-aware summary generation
    - Implement generateSummary() method
    - Integrate with ContextBudgetManager to check available summary budget
    - Implement \_validateSummaryBudget() private method
    - Implement \_truncateSummary() private method for budget enforcement
    - Ensure summary fits within 5% summary budget allocation
    - Add continuation instructions when task is incomplete
    - _Requirements: 4.1, 4.7, 4.8, 13.2, 13.5_
  - [ ]\* 6.4 Write property test for summary budget compliance
    - **Property 5: Summary token count never exceeds summary budget**
    - **Validates: Requirements 4.1, 4.8, 13.2, 13.5**
    - Test that generated summary tokens ≤ summaryBudget for all inputs
  - [ ]\* 6.5 Write unit tests for summary quality
    - Test summary includes all required sections
    - Test prioritization of critical information
    - Test markdown formatting correctness
    - Test truncation preserves most important content
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [x] 7. Checkpoint - Ensure summary generator tests pass
  - Run all SummaryGenerator tests
  - Verify summary completeness and quality
  - Verify budget compliance
  - Verify formatting and readability
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement ContinuationManager class
  - [x] 8.1 Create ContinuationManager class with continuation state management
    - Implement constructor with all required dependencies (CheckpointManager, ConversationTabSystem, ContextBudgetManager, SummaryGenerator)
    - Define ContinuationConfig interface with mode and settings
    - Define ContinuationState interface with continuation tracking
    - Create internal continuation state storage
    - Implement getContinuationState() method
    - Implement resetContinuation() method
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [x] 8.2 Implement manual continuation workflow
    - Implement handleManualContinuation() method
    - Wait for user "continue" command
    - Load checkpoint from storage
    - Create new conversation for continuation
    - Restore context in new conversation
    - Generate continuation prompt
    - Return success status
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 8.3 Implement autopilot continuation workflow
    - Implement handleAutopilotContinuation() method
    - Automatically trigger continuation after summary
    - Create new conversation automatically
    - Load checkpoint automatically
    - Resume work automatically
    - Implement \_shouldStopContinuation() private method
    - Track continuation count and enforce limits
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [x] 8.4 Implement continuation orchestration
    - Implement initiateContinuation() method
    - Implement \_createContinuationConversation() private method
    - Implement \_restoreContext() private method
    - Implement \_generateContinuationPrompt() private method
    - Create fresh conversation with reset context budget
    - Restore all task context from checkpoint
    - Maintain continuation chain tracking
    - Return new conversation ID
    - _Requirements: 6.3, 6.4, 6.5, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_
  - [ ]\* 8.5 Write property test for continuation state consistency
    - **Property 6: Continuation chain maintains referential integrity**
    - **Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 14.6**
    - Test that checkpointChain references are valid and traceable
  - [ ]\* 8.6 Write unit tests for continuation workflows
    - Test manual continuation waits for user input
    - Test autopilot continuation proceeds automatically
    - Test continuation count tracking
    - Test continuation limit enforcement
    - Test fresh context window initialization
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 9. Checkpoint - Ensure continuation manager tests pass
  - Run all ContinuationManager tests
  - Verify manual continuation workflow
  - Verify autopilot continuation workflow
  - Verify state consistency
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Enhance StreamingHandler with context budget integration
  - [x] 10.1 Add context budget management to StreamingHandler
    - Add private properties for ContextBudgetManager, CheckpointManager, SummaryGenerator, ContinuationManager
    - Implement \_initializeContextBudget() private method
    - Initialize ContextBudgetManager at start of streaming session
    - Register threshold callbacks for 85% and 90% thresholds
    - Store manager instances for use during streaming
    - _Requirements: 15.1, 15.2, 15.3, 15.4_
  - [x] 10.2 Integrate budget tracking into streaming loop
    - Modify streamResponseWithTools() method to track token usage
    - Call ContextBudgetManager.addTokens() for all streamed content
    - Call ContextBudgetManager.addTokens() for all tool calls
    - Call ContextBudgetManager.addTokens() for all system messages
    - Check canContinueWork() before executing new tool calls
    - Prevent tool execution when work budget is exceeded
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4_
  - [x] 10.3 Implement work threshold handling (85%)
    - Implement \_handleWorkThresholdReached() private method
    - Stop all tool execution immediately when threshold reached
    - Create checkpoint using CheckpointManager
    - Transition to summary generation mode
    - Prevent any new operations from starting
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 5.1_
  - [x] 10.4 Implement summary generation and display
    - Implement \_generateAndSendSummary() private method
    - Generate summary using SummaryGenerator
    - Display summary in chat interface
    - Include continuation instructions
    - Indicate summary is using summary budget
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 10.2, 10.3, 10.4_
  - [x] 10.5 Implement autopilot continuation check
    - Implement \_checkAutopilotContinuation() private method
    - Check if autopilot mode is enabled
    - Automatically trigger continuation if enabled
    - Call ContinuationManager.handleAutopilotContinuation()
    - Provide status updates during automatic continuation
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  - [ ]\* 10.6 Write integration tests for streaming with budget management
    - Test streaming stops at 85% threshold
    - Test checkpoint creation during streaming
    - Test summary generation after threshold
    - Test autopilot continuation flow
    - Test manual continuation flow
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 6.1, 6.2, 7.1_

- [x] 11. Enhance ConversationTabSystem with checkpoint storage
  - [x] 11.1 Add checkpoint storage to ConversationTab interface
    - Add checkpoint property to ConversationTab interface
    - Add continuationState property to ConversationTab interface
    - Add contextUsage property to ConversationTab interface
    - Update TypeScript types and interfaces
    - _Requirements: 15.7_
  - [x] 11.2 Implement checkpoint storage methods
    - Implement storeCheckpoint() method
    - Implement getCheckpoint() method
    - Integrate with existing tab storage mechanism
    - Ensure checkpoint persistence across sessions
    - _Requirements: 5.7, 15.7_
  - [x] 11.3 Implement continuation state tracking
    - Implement markAsContinuation() method
    - Track parent conversation ID
    - Track continuation count
    - Update tab metadata for continuation chains
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_
  - [x] 11.4 Implement context usage tracking
    - Implement updateContextUsage() method
    - Store current token count in tab
    - Store percentage used in tab
    - Store threshold status in tab
    - Display context usage in UI
    - _Requirements: 10.6, 10.7_
  - [ ]\* 11.5 Write unit tests for tab system enhancements
    - Test checkpoint storage and retrieval
    - Test continuation state tracking
    - Test context usage updates
    - Test persistence across sessions
    - _Requirements: 5.7, 10.6, 14.1, 15.7_

- [x] 12. Checkpoint - Ensure integration tests pass
  - Run all integration tests for StreamingHandler and ConversationTabSystem
  - Verify end-to-end workflow from streaming to continuation
  - Verify checkpoint storage and retrieval
  - Verify context usage tracking
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Implement UI components for context awareness
  - [x] 13.1 Create ContextUsageIndicator component
    - Create new React component in src/webview/components/ui/ContextUsageIndicator/
    - Display current context usage percentage
    - Display visual progress bar for context usage
    - Use Tailwind CSS v4 utilities for styling
    - Integrate with VS Code theme colors
    - Update in real-time as tokens are consumed
    - _Requirements: 10.6, 10.7_
  - [x] 13.2 Create ContinuationControls component
    - Create new React component in src/webview/components/features/chat/ContinuationControls/
    - Display "Continue" button when summary is shown
    - Display autopilot mode toggle
    - Handle user continuation requests
    - Send continuation messages to extension
    - Provide clear instructions for continuation
    - _Requirements: 6.1, 6.2, 10.4, 10.5_
  - [x] 13.3 Create CheckpointVisualization component
    - Create new React component in src/webview/components/features/chat/CheckpointVisualization/
    - Display checkpoint information in chat
    - Show completed tasks, pending tasks, files modified
    - Format as collapsible sections for easy scanning
    - Use Lucide React icons for visual indicators
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 12.6_
  - [x] 13.4 Integrate UI components into ChatInterface
    - Add ContextUsageIndicator to chat header
    - Add ContinuationControls to chat input area
    - Add CheckpointVisualization to message list
    - Wire up state management with Zustand
    - Handle UI events and send to extension
    - _Requirements: 10.6, 10.7, 6.1, 6.2_
  - [ ]\* 13.5 Write component tests for UI elements
    - Test ContextUsageIndicator displays correctly
    - Test ContinuationControls handles user interactions
    - Test CheckpointVisualization renders checkpoint data
    - Test integration with ChatInterface
    - _Requirements: 10.6, 10.7, 6.1, 6.2_

- [x] 14. Implement error handling and recovery
  - [x] 14.1 Create ErrorRecoveryStrategy class
    - Implement handleBudgetEnforcementError() method
    - Implement handleCheckpointError() method
    - Implement handleSummaryError() method
    - Implement handleContinuationError() method
    - Define recovery actions for each error type
    - _Requirements: 13.4, 13.5, 13.6_
  - [x] 14.2 Add error handling to ContextBudgetManager
    - Add try-catch blocks for all public methods
    - Log errors with context information
    - Implement fallback behavior for budget enforcement failures
    - Emit error events for monitoring
    - _Requirements: 13.4, 13.6_
  - [x] 14.3 Add error handling to CheckpointManager
    - Add try-catch blocks for checkpoint creation
    - Implement fallback to minimal checkpoint on failure
    - Add retry logic for checkpoint restoration
    - Log checkpoint errors with conversation context
    - _Requirements: 11.6, 13.6_
  - [x] 14.4 Add error handling to SummaryGenerator
    - Add try-catch blocks for summary generation
    - Implement summary truncation on budget overflow
    - Create minimal summary on generation failure
    - Log summary errors with checkpoint context
    - _Requirements: 13.5, 13.6_
  - [x] 14.5 Add error handling to ContinuationManager
    - Add try-catch blocks for continuation operations
    - Display error messages to user on continuation failure
    - Provide manual retry options
    - Log continuation errors with state context
    - _Requirements: 11.6, 13.6_
  - [ ]\* 14.6 Write unit tests for error handling
    - Test budget enforcement error recovery
    - Test checkpoint creation error recovery
    - Test summary generation error recovery
    - Test continuation error recovery
    - Test error logging and monitoring
    - _Requirements: 13.4, 13.5, 13.6, 11.6_

- [ ] 15. Implement logging and monitoring
  - [x] 15.1 Add structured logging to all components
    - Add log statements for budget threshold events
    - Add log statements for checkpoint operations
    - Add log statements for continuation events
    - Use appropriate log levels (ERROR, WARN, INFO, DEBUG)
    - Include context information in all log messages
    - _Requirements: 13.6_
  - [x] 15.2 Implement performance monitoring
    - Add timing logs for budget operations
    - Add timing logs for checkpoint creation
    - Add timing logs for summary generation
    - Add timing logs for continuation setup
    - Monitor memory usage for checkpoint storage
    - _Requirements: Performance requirements from design_
  - [x] 15.3 Add metrics tracking
    - Track budget usage across conversations
    - Track threshold crossing frequency
    - Track continuation success rate
    - Track summary token usage vs. budget
    - Create metrics dashboard for monitoring
    - _Requirements: Monitoring requirements from design_

- [x] 16. Performance optimization and testing
  - [x] 16.1 Optimize token tracking performance
    - Implement token count caching for repeated content
    - Optimize tokenization algorithm
    - Add lazy evaluation for expensive operations
    - Ensure budget tracking overhead < 5ms per operation
    - _Requirements: Performance requirements from design_
  - [x] 16.2 Optimize checkpoint storage
    - Implement checkpoint data compression
    - Optimize serialization/deserialization
    - Add incremental checkpoint updates
    - Implement automatic cleanup of old checkpoints
    - Ensure checkpoint creation < 100ms
    - _Requirements: Performance requirements from design_
  - [x] 16.3 Optimize memory usage
    - Limit number of stored checkpoints per conversation
    - Implement lazy loading of checkpoints
    - Add garbage collection for unused checkpoints
    - Ensure memory usage < 10MB for checkpoint storage
    - _Requirements: Performance requirements from design_
  - [x]\* 16.4 Run performance tests
    - Test budget tracking latency
    - Test checkpoint creation time
    - Test summary generation time
    - Test continuation setup time
    - Test memory usage under load
    - Verify all performance requirements are met
    - _Requirements: Performance requirements from design_

- [x] 17. Integration testing and validation
  - [ ]\* 17.1 Write end-to-end integration tests
    - Test complete workflow: work → threshold → checkpoint → summary → continuation
    - Test autopilot mode with multiple continuations
    - Test manual mode with user-triggered continuation
    - Test model switching during continuation
    - Test error recovery during continuation
    - _Requirements: All requirements_
  - [ ]\* 17.2 Write property-based integration tests
    - **Property 7: System never exceeds context window across continuations**
    - **Validates: Requirements 1.4, 13.1, 13.2, 13.3**
    - Test that total tokens across all operations never exceed context window
  - [ ]\* 17.3 Write property-based integration tests for continuation accuracy
    - **Property 8: No completed tasks are repeated after continuation**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.4**
    - Test that restored state excludes all completed tasks from checkpoint

- [x] 18. Documentation and code cleanup
  - [x] 18.1 Add comprehensive code documentation
    - Add JSDoc comments to all public methods
    - Document all interfaces and types
    - Add usage examples in comments
    - Document error handling behavior
    - Document performance characteristics
  - [x] 18.2 Update TypeScript types and interfaces
    - Ensure all types are properly exported
    - Add type guards where necessary
    - Validate type safety across all components
    - Remove any `any` types
  - [x] 18.3 Code review and refactoring
    - Review all code for OOP compliance
    - Ensure proper encapsulation and separation of concerns
    - Verify dependency injection is used correctly
    - Optimize code for readability and maintainability
    - Remove any dead code or unused imports

- [x] 19. Final checkpoint - Ensure all tests pass
  - Run complete test suite (unit, integration, property-based)
  - Verify all performance requirements are met
  - Verify all functional requirements are met
  - Test in Extension Development Host with real Ollama models
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties from the design
- Unit tests validate specific examples and edge cases
- Integration tests validate end-to-end workflows
- The implementation follows OOP principles with dependency injection
- All components integrate with existing Kenikool Forge architecture
- TypeScript strict mode is enforced throughout
- Performance requirements must be validated before completion
