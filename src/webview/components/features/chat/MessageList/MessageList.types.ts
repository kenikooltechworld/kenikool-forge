/**
 * Message list component types
 */

// Tool Call interface for inline tool execution display
export interface ToolCall {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  parameters: Record<string, any>;
  result?: any;
  error?: string;
  startTime?: number;
  endTime?: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date | string;
  metadata?: {
    toolCalls?: Array<{ name: string; arguments: string }>;
    reasoning?: string;
    model?: string;
  };
  tool_name?: string; // For tool role messages (AI context only, not displayed)
  // For assistant messages with inline tool execution boxes
  toolCalls?: ToolCall[];
}

export interface ChatError {
  message: string;
  title?: string;
  timestamp: Date;
}

export interface ToolExecution {
  id: string;
  toolName: string;
  arguments: Record<string, any>;
  status: 'pending' | 'success' | 'error';
  result?: any;
  error?: string;
  timestamp: Date;
}

export interface MessageListProps {
  messages?: Message[];
  isStreaming?: boolean;
  streamingContent?: string;
  chatError?: ChatError | null;
  activeConversationId?: string | null;
  toolExecutions?: ToolExecution[];
  tokenUsage?: TokenUsage | null;
  isTruncated?: boolean;
  onCopyMessage?: (message: Message) => void;
  onRegenerate?: (message: Message) => void;
  onDeleteMessage?: (message: Message) => void;
  onRetryError?: () => void;
  onDismissError?: () => void;
  onImportConversation?: (messages: Message[]) => void;
  onContinueResponse?: (conversationId: string, lastContent: string) => Promise<void>;
  className?: string;
}

// Token Management Types
export interface TokenUsage {
  current: number;
  limit: number;
  percentage: number;
  warningLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
}
