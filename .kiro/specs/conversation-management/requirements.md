# Requirements Document: Conversation Management System

## Introduction

The Conversation Management System provides a comprehensive tab-based interface for managing multiple AI conversations within the Kenikool Forge VS Code extension. The system implements workspace-specific persistence, intelligent context window management with an 85% utilization strategy, automatic summarization based on prompt counts, and seamless conversation continuation to prevent context overflow.

## Glossary

- **Conversation_Manager**: The core service responsible for managing conversation lifecycle, persistence, and state
- **Tab_Bar**: The UI component displaying conversation tabs with titles and controls
- **Context_Window**: The maximum token capacity available for a specific AI model
- **Prompt_Counter**: A tracking mechanism that counts user messages in a conversation
- **Summarization_Engine**: The AI-powered service that generates conversation summaries
- **Workspace_State**: VS Code's persistent storage mechanism scoped to the current workspace
- **Token_Counter**: A service that estimates token usage for messages and context
- **Continuation_Session**: A new conversation session created from a summarized conversation
- **Model_Config**: Configuration object containing model-specific limits and parameters
- **Active_Conversation**: The currently selected and displayed conversation tab

## Requirements

### Requirement 1: Tab-Based Conversation Interface

**User Story:** As a developer, I want to manage multiple conversations in separate tabs, so that I can organize different coding tasks and switch between them without losing context.

#### Acceptance Criteria

1. THE Tab_Bar SHALL display all conversations as individual tabs with auto-generated titles
2. WHEN a user clicks a tab, THE Conversation_Manager SHALL switch to that conversation and display its message history
3. THE Tab_Bar SHALL highlight the Active_Conversation with distinct visual styling
4. WHEN a user clicks the close button on a tab, THE Conversation_Manager SHALL remove that conversation from the workspace
5. WHEN a user clicks the "+" button, THE Conversation_Manager SHALL create a new empty conversation and set it as the Active_Conversation
6. THE Tab_Bar SHALL display conversation titles truncated to 50 characters with "..." for longer titles
7. THE Tab_Bar SHALL support horizontal scrolling when the number of tabs exceeds available width

### Requirement 2: Workspace-Specific Persistence

**User Story:** As a developer, I want my conversations to be isolated per workspace, so that conversations from different projects don't mix together.

#### Acceptance Criteria

1. THE Conversation_Manager SHALL store all conversations using VS Code Workspace State API
2. WHEN a workspace is opened, THE Conversation_Manager SHALL load only conversations associated with that workspace
3. WHEN a workspace is closed and reopened, THE Conversation_Manager SHALL restore all conversations and the Active_Conversation
4. THE Conversation_Manager SHALL ensure conversations from Workspace A are not accessible in Workspace B
5. WHEN no workspace is open, THE Conversation_Manager SHALL use a global fallback storage mechanism
6. THE Conversation_Manager SHALL persist conversation state within 500ms of any change

### Requirement 3: Context Window Management with 85% Utilization

**User Story:** As a developer, I want the system to manage context window limits intelligently, so that I never exceed the model's capacity and lose conversation history.

#### Acceptance Criteria

1. THE Context_Window SHALL be configured to use 85% of the model's maximum token capacity
2. THE Model_Config SHALL define token limits for each supported model:
   - Qwen3 Coder 480B: 262K total → 222.7K usable (133K user input, 89K AI output)
   - GPT OSS 120B: 128K total → 108.8K usable (65K user input, 43K AI output)
   - DeepSeek V3.1: 128K total → 108.8K usable (65K user input, 43K AI output)
   - Kimi K2.5: 256K total → 217.6K usable (130K user input, 87K AI output)
3. THE Token_Counter SHALL estimate token usage for each message in real-time
4. THE Conversation_Manager SHALL track cumulative token usage for the Active_Conversation
5. THE Conversation_Manager SHALL display current token usage as a percentage of the usable limit
6. WHEN token usage exceeds 85% of usable capacity, THE Conversation_Manager SHALL trigger automatic summarization

### Requirement 4: Prompt Counter System

**User Story:** As a developer, I want to see how many messages I've sent in a conversation, so that I know when the conversation is approaching its limit.

#### Acceptance Criteria

1. THE Prompt_Counter SHALL increment by 1 for each user message sent in a conversation
2. THE Prompt_Counter SHALL display the current count and maximum limit in the format "N/MAX messages"
3. THE Model_Config SHALL define prompt limits for each supported model:
   - Qwen3 Coder 480B: 400 prompts maximum
   - Kimi K2.5: 400 prompts maximum
   - GPT OSS 120B: 300 prompts maximum
   - DeepSeek V3.1: 300 prompts maximum
4. WHEN the prompt count reaches 80% of the maximum, THE Prompt_Counter SHALL display a warning indicator
5. WHEN the prompt count reaches the maximum, THE Conversation_Manager SHALL trigger automatic summarization
6. THE Prompt_Counter SHALL reset to 0 when a new conversation is created
7. THE Prompt_Counter SHALL be preserved across VS Code restarts

### Requirement 5: Automatic Summarization and Continuation

**User Story:** As a developer, I want the system to automatically summarize long conversations, so that I can continue working without losing important context.

#### Acceptance Criteria

1. WHEN the prompt count reaches its maximum OR token usage exceeds 85%, THE Conversation_Manager SHALL trigger summarization
2. THE Summarization_Engine SHALL generate a concise summary of the entire conversation history
3. THE Summarization_Engine SHALL preserve the last 10-15 messages in full detail without summarization
4. THE Conversation_Manager SHALL create a Continuation_Session containing the summary and recent messages
5. THE Conversation_Manager SHALL replace the current conversation with the Continuation_Session
6. THE Conversation_Manager SHALL display a notification informing the user that summarization occurred
7. THE Continuation_Session SHALL maintain the same conversation ID and title as the original
8. THE Summarization_Engine SHALL complete summarization within 10 seconds for conversations up to 400 prompts

### Requirement 6: Conversation Title Generation

**User Story:** As a developer, I want conversations to have descriptive titles, so that I can quickly identify which conversation relates to which task.

#### Acceptance Criteria

1. WHEN a user sends the first message in a new conversation, THE Conversation_Manager SHALL generate a title from the first 50 characters
2. THE Conversation_Manager SHALL append "..." to titles that exceed 50 characters
3. THE Conversation_Manager SHALL display the generated title in the Tab_Bar
4. THE Conversation_Manager SHALL update the title if the first message is edited or replaced
5. THE Conversation_Manager SHALL use "New Conversation" as the default title for empty conversations

### Requirement 7: Context Usage Visualization

**User Story:** As a developer, I want to see visual indicators of context usage, so that I understand how much capacity remains in my conversation.

#### Acceptance Criteria

1. THE Context_Usage_Indicator SHALL display token usage as a circular progress indicator or progress bar
2. THE Context_Usage_Indicator SHALL show percentage of usable context consumed (0-100%)
3. THE Context_Usage_Indicator SHALL use green color for 0-60% usage
4. THE Context_Usage_Indicator SHALL use yellow color for 60-80% usage
5. THE Context_Usage_Indicator SHALL use red color for 80-100% usage
6. THE Context_Usage_Indicator SHALL update in real-time as messages are added
7. THE Context_Usage_Indicator SHALL display both prompt count and token usage metrics

### Requirement 8: Conversation Data Structure

**User Story:** As a developer, I want conversation data to be structured consistently, so that the system can reliably persist and restore conversations.

#### Acceptance Criteria

1. THE Conversation_Manager SHALL store each conversation with the following properties:
   - id: unique string identifier
   - title: string (max 50 characters visible)
   - createdAt: ISO 8601 timestamp
   - lastMessageAt: ISO 8601 timestamp
   - model: string identifier of the AI model
   - promptCount: integer count of user messages
   - estimatedTokens: integer estimate of total tokens
   - messages: array of Message objects
   - summary: optional string containing conversation summary
2. THE Conversation_Manager SHALL store workspace state with properties:
   - conversations: object mapping conversation IDs to conversation data
   - activeConversationId: string identifier of the Active_Conversation
3. THE Conversation_Manager SHALL validate all stored data on load and handle corrupted data gracefully

### Requirement 9: Model-Specific Configuration

**User Story:** As a developer, I want the system to automatically adjust limits when I switch models, so that I always have optimal context management for the active model.

#### Acceptance Criteria

1. THE Model_Config SHALL maintain configuration for all supported models
2. WHEN a user switches models in a conversation, THE Conversation_Manager SHALL update token limits and prompt limits
3. THE Conversation_Manager SHALL recalculate token usage based on the new model's tokenization
4. THE Context_Usage_Indicator SHALL update to reflect the new model's limits
5. WHEN switching to a model with lower limits, THE Conversation_Manager SHALL trigger summarization if current usage exceeds new limits

### Requirement 10: Conversation Lifecycle Management

**User Story:** As a developer, I want conversations to be created, updated, and deleted reliably, so that I can trust the system to manage my conversation history.

#### Acceptance Criteria

1. WHEN a new conversation is created, THE Conversation_Manager SHALL assign a unique ID and initialize all properties
2. WHEN a message is added, THE Conversation_Manager SHALL update lastMessageAt, promptCount, and estimatedTokens
3. WHEN a conversation is deleted, THE Conversation_Manager SHALL remove it from Workspace_State and clean up all associated resources
4. WHEN the Active_Conversation is deleted, THE Conversation_Manager SHALL switch to the most recently used conversation or create a new one
5. THE Conversation_Manager SHALL prevent deletion of the last remaining conversation
6. THE Conversation_Manager SHALL handle concurrent updates to conversation state without data loss

### Requirement 11: Integration with Existing Systems

**User Story:** As a developer, I want the conversation management system to work seamlessly with existing features, so that I don't lose functionality I already use.

#### Acceptance Criteria

1. THE Conversation_Manager SHALL integrate with the existing OllamaClient for AI communication
2. THE Conversation_Manager SHALL integrate with the existing MessageHandler for message processing
3. THE Conversation_Manager SHALL integrate with the existing StateManager for UI state synchronization
4. THE Conversation_Manager SHALL preserve tool execution feedback in conversation history
5. THE Conversation_Manager SHALL maintain compatibility with existing message formats and types
6. THE Conversation_Manager SHALL emit events for conversation changes that other systems can subscribe to

### Requirement 12: Error Handling and Recovery

**User Story:** As a developer, I want the system to handle errors gracefully, so that I don't lose my conversation data when something goes wrong.

#### Acceptance Criteria

1. WHEN Workspace_State fails to load, THE Conversation_Manager SHALL create a new empty conversation and log the error
2. WHEN summarization fails, THE Conversation_Manager SHALL retry up to 3 times with exponential backoff
3. IF summarization fails after retries, THE Conversation_Manager SHALL notify the user and prevent new messages until resolved
4. WHEN token counting fails, THE Conversation_Manager SHALL use conservative estimates to prevent context overflow
5. THE Conversation_Manager SHALL create automatic backups of conversation state before destructive operations
6. WHEN data corruption is detected, THE Conversation_Manager SHALL attempt recovery from backup or create a new conversation

### Requirement 13: Performance Requirements

**User Story:** As a developer, I want conversation operations to be fast and responsive, so that the UI doesn't lag when I'm working.

#### Acceptance Criteria

1. THE Tab_Bar SHALL render all tabs within 100ms for up to 50 conversations
2. THE Conversation_Manager SHALL switch between conversations within 200ms
3. THE Token_Counter SHALL estimate tokens for a message within 50ms
4. THE Conversation_Manager SHALL persist state changes within 500ms
5. THE Conversation_Manager SHALL load conversation history within 300ms on workspace open
6. THE Context_Usage_Indicator SHALL update within 100ms of message addition

### Requirement 14: Accessibility Requirements

**User Story:** As a developer with accessibility needs, I want the conversation management UI to be fully accessible, so that I can use all features with keyboard and screen readers.

#### Acceptance Criteria

1. THE Tab_Bar SHALL support keyboard navigation using arrow keys to move between tabs
2. THE Tab_Bar SHALL support Enter key to activate a tab and Delete key to close a tab
3. THE Tab_Bar SHALL provide ARIA labels for all interactive elements
4. THE Context_Usage_Indicator SHALL announce usage percentage changes to screen readers
5. THE Conversation_Manager SHALL announce conversation switches to screen readers
6. THE Tab_Bar SHALL maintain visible focus indicators for keyboard navigation

### Requirement 15: Summarization Quality Requirements

**User Story:** As a developer, I want conversation summaries to be accurate and useful, so that I don't lose important context when conversations are summarized.

#### Acceptance Criteria

1. THE Summarization_Engine SHALL preserve all code snippets mentioned in the conversation
2. THE Summarization_Engine SHALL preserve all file paths and references
3. THE Summarization_Engine SHALL preserve all error messages and debugging information
4. THE Summarization_Engine SHALL preserve the logical flow of the conversation
5. THE Summarization_Engine SHALL identify and preserve key decisions and conclusions
6. THE Summarization_Engine SHALL generate summaries that are 10-20% of the original conversation length
7. THE Summarization_Engine SHALL use the same AI model as the conversation for consistency

---

## Notes

This requirements document defines a comprehensive conversation management system that balances usability, performance, and reliability. The 85% context utilization strategy with prompt-count-based triggers provides a predictable and user-friendly experience while preventing context overflow. The workspace-specific persistence ensures project isolation, and the automatic summarization with continuation maintains conversation continuity without user intervention.

The system is designed to integrate seamlessly with the existing Kenikool Forge architecture while following OOP principles and maintaining the high-quality standards defined in the development steering guide.
