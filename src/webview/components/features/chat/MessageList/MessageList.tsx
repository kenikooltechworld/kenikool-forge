/**
 * Message list component for chat interface
 *
 * Displays conversation messages with proper formatting and streaming support
 * Implements Requirement 4: Chat Interface with Streaming
 */

import { StateManager } from '@/webview/services/StateManager';
import {
  ArrowDown,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Edit2,
  FileEdit,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { ContinuationButton } from '../../../ui/ContinuationButton/ContinuationButton';
import { TokenUsageIndicator } from '../../../ui/TokenUsageIndicator/TokenUsageIndicator';
import { ErrorMessage } from '../ErrorMessage';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ToolExecutionCard } from '../ToolExecutionCard';
import { Message, MessageListProps } from './MessageList.types';

// ─── Inline Tool Call Card ────────────────────────────────────────────────────
// Renders a persisted tool call as a clean, human-readable card.
// Never shows raw JSON parameters to the user.

interface InlineToolCallCardProps {
  toolCall: {
    id: string;
    name: string;
    status: 'pending' | 'running' | 'success' | 'error';
    parameters: Record<string, any>;
    result?: any;
    error?: string;
  };
}

const InlineToolCallCard: React.FC<InlineToolCallCardProps> = ({ toolCall }) => {
  const [expanded, setExpanded] = React.useState(false);

  // Translate tool name + parameters into a human-readable label
  const getLabel = (): string => {
    const name = toolCall.name;
    const p = toolCall.parameters;

    // File operations
    if ((name === 'readFile' || name === 'read_file') && (p.path || p.filePath))
      return `Reading ${p.path ?? p.filePath}`;
    if ((name === 'fsWrite' || name === 'write_file') && (p.path || p.filePath))
      return `Writing ${p.path ?? p.filePath}`;
    if ((name === 'strReplace' || name === 'str_replace') && p.path) return `Editing ${p.path}`;
    if ((name === 'deleteFile' || name === 'delete_file') && (p.targetFile || p.path))
      return `Deleting ${p.targetFile ?? p.path}`;
    if (name === 'fsAppend' && p.path) return `Appending to ${p.path}`;
    if (name === 'smartRelocate' && p.sourcePath) return `Moving ${p.sourcePath}`;

    // Directory / search
    if ((name === 'listDirectory' || name === 'list_directory') && p.path)
      return `Listing ${p.path}`;
    if ((name === 'grepSearch' || name === 'grep_search') && p.query)
      return `Searching for "${p.query}"`;
    if ((name === 'fileSearch' || name === 'file_search') && p.query)
      return `Finding files: "${p.query}"`;

    // Terminal / commands
    if (
      (name === 'executePwsh' || name === 'execute_command' || name === 'executeCommand') &&
      p.command
    )
      return `Running: ${String(p.command).substring(0, 60)}${String(p.command).length > 60 ? '…' : ''}`;

    // Web
    if (name === 'webFetch' && p.url) return `Fetching ${p.url}`;
    if ((name === 'remote_web_search' || name === 'webSearch') && p.query)
      return `Web search: ${p.query}`;

    // Fallback: humanise the tool name only, no parameters
    return name
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^\s/, '')
      .replace(/\b\w/g, c => c.toUpperCase());
  };

  // Pick an appropriate icon
  const getIcon = (): React.ReactNode => {
    const n = toolCall.name.toLowerCase();
    if (n.includes('read') || n.includes('get')) return <FileText size={13} />;
    if (
      n.includes('write') ||
      n.includes('append') ||
      n.includes('create') ||
      n.includes('str_replace') ||
      n.includes('strreplace')
    )
      return <FileEdit size={13} />;
    if (n.includes('delete') || n.includes('remove')) return <Trash2 size={13} />;
    if (n.includes('search') || n.includes('find') || n.includes('grep'))
      return <Search size={13} />;
    if (n.includes('list') || n.includes('directory')) return <FolderOpen size={13} />;
    if (n.includes('execute') || n.includes('command') || n.includes('pwsh') || n.includes('run'))
      return <Terminal size={13} />;
    return <Terminal size={13} />;
  };

  const statusColor =
    toolCall.status === 'success'
      ? 'var(--vscode-testing-iconPassed)'
      : toolCall.status === 'error'
        ? 'var(--vscode-testing-iconFailed)'
        : 'var(--vscode-progressBar-background)';

  const label = getLabel();

  return (
    <div
      className="flex flex-col rounded-md overflow-hidden text-xs"
      style={{ backgroundColor: 'var(--vscode-editor-inactiveSelectionBackground)' }}
    >
      {/* Header row — always visible */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="flex items-center gap-2 px-2.5 py-1.5 w-full text-left hover:opacity-80 transition-opacity"
      >
        {/* Status / spinner */}
        <span style={{ color: statusColor }} className="shrink-0">
          {toolCall.status === 'pending' && <Loader2 size={13} />}
          {toolCall.status === 'running' && <Loader2 size={13} className="animate-spin" />}
          {toolCall.status === 'success' && <Check size={13} />}
          {toolCall.status === 'error' && <X size={13} />}
        </span>

        {/* Tool icon */}
        <span className="shrink-0 opacity-60">{getIcon()}</span>

        {/* Human-readable label */}
        <span className="flex-1 truncate font-medium opacity-90">{label}</span>

        {/* Expand chevron — only show if there's something to expand */}
        {toolCall.status === 'error' && toolCall.error && (
          <span className="shrink-0 opacity-50">
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
        )}
      </button>

      {/* Error detail — only shown when expanded, never raw params */}
      {expanded && toolCall.status === 'error' && toolCall.error && (
        <div
          className="px-2.5 py-2 text-xs border-t"
          style={{
            color: 'var(--vscode-testing-iconFailed)',
            borderColor: 'var(--vscode-inputValidation-errorBorder)',
            backgroundColor: 'var(--vscode-inputValidation-errorBackground)',
          }}
        >
          {toolCall.error}
        </div>
      )}
    </div>
  );
};
// ─────────────────────────────────────────────────────────────────────────────

export const MessageList: React.FC<MessageListProps> = ({
  messages = [],
  isStreaming = false,
  streamingContent = '',
  chatError = null,
  activeConversationId = null,
  toolExecutions = [],
  tokenUsage = null,
  isTruncated = false,
  onCopyMessage,
  onRegenerate,
  onDeleteMessage,
  onRetryError,
  onDismissError,
  onImportConversation,
  onContinueResponse,
  className = '',
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [messageReactions, setMessageReactions] = useState<Record<string, 'up' | 'down' | null>>(
    {}
  );
  const [isCancelling, setIsCancelling] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);

  // Handle continuation request
  const handleContinueResponse = async (): Promise<void> => {
    if (!activeConversationId || !onContinueResponse) return;

    // Get the last assistant message content
    const lastAssistantMessage = messages.filter(m => m.role === 'assistant').pop();

    if (!lastAssistantMessage) return;

    setIsContinuing(true);
    try {
      await onContinueResponse(activeConversationId, lastAssistantMessage.content);
    } catch (error) {
      console.error('Failed to continue response:', error);
    } finally {
      setIsContinuing(false);
    }
  };

  // Handle scroll events to show/hide scroll button
  const handleScroll = (): void => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isNearBottom);
    }
  };

  // Scroll to bottom function
  const scrollToBottom = (): void => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (!showScrollButton) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streamingContent]);

  const handleCopy = async (message: Message): Promise<void> => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      setTimeout(() => setCopiedId(null), 2000);
      onCopyMessage?.(message);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
  };

  // Export conversation to JSON
  const handleExport = (): void => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      messageCount: messages.length,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kenikool-conversation-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import conversation from JSON file
  const handleImport = (): void => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async e => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        try {
          const text = await file.text();
          const data = JSON.parse(text);
          if (data.messages && Array.isArray(data.messages)) {
            console.log('Imported', data.messages.length, 'messages');
            // Call the import callback to handle the imported messages
            if (onImportConversation) {
              onImportConversation(data.messages);
            }
          } else {
            console.error('Invalid conversation file format');
          }
        } catch (error) {
          console.error('Failed to import conversation:', error);
        }
      }
    };
    input.click();
  };

  // Start editing a message
  const handleStartEdit = (message: Message): void => {
    if (message.role === 'user') {
      setEditingMessageId(message.id);
      setEditContent(message.content);
    }
  };

  // Save edited message
  const handleSaveEdit = (messageId: string): void => {
    if (activeConversationId && editContent.trim()) {
      // Update message in state manager
      const stateManager = StateManager.getInstance();
      stateManager.getState().updateMessage(activeConversationId, messageId, editContent.trim());
      console.log('Message edited and saved:', messageId);
    }
    setEditingMessageId(null);
    setEditContent('');
  };

  // Cancel editing
  const handleCancelEdit = (): void => {
    setEditingMessageId(null);
    setEditContent('');
  };

  // Handle message reaction
  const handleReaction = (messageId: string, reaction: 'up' | 'down'): void => {
    setMessageReactions(prev => ({
      ...prev,
      [messageId]: prev[messageId] === reaction ? null : reaction,
    }));
  };

  // Handle streaming cancellation
  const handleCancelStreaming = (): void => {
    setIsCancelling(true);
    // Signal to parent to cancel the streaming
    console.log('Cancelling streaming...');
    setTimeout(() => {
      setIsCancelling(false);
    }, 500);
  };

  // Filter out tool messages (they're only for AI context, not for display)
  // Tool execution messages are displayed separately
  const displayableMessages = messages.filter(msg => {
    // Filter out tool role messages (AI context only)
    if (msg.role === 'tool') {
      return false;
    }

    // Show user, assistant, system, and tool_execution messages
    return true;
  });

  // Group consecutive messages from same sender
  const getGroupedMessages = (): Array<{
    message: Message;
    isGroupStart: boolean;
    isGroupEnd: boolean;
  }> => {
    if (displayableMessages.length === 0) return [];

    const grouped: Array<{ message: Message; isGroupStart: boolean; isGroupEnd: boolean }> = [];
    let currentGroup: Message[] = [];
    let currentRole: string | null = null;

    for (const message of displayableMessages) {
      if (currentRole === message.role && currentRole !== 'system') {
        currentGroup.push(message);
      } else {
        // Finish previous group
        if (currentGroup.length > 0) {
          currentGroup.forEach((msg, idx) => {
            grouped.push({
              message: msg,
              isGroupStart: idx === 0,
              isGroupEnd: idx === currentGroup.length - 1,
            });
          });
        }
        // Start new group
        currentGroup = [message];
        currentRole = message.role;
      }
    }

    // Add last group
    if (currentGroup.length > 0) {
      currentGroup.forEach((msg, idx) => {
        grouped.push({
          message: msg,
          isGroupStart: idx === 0,
          isGroupEnd: idx === currentGroup.length - 1,
        });
      });
    }

    return grouped;
  };

  const groupedMessages = getGroupedMessages();

  // Filter out tool messages (they're only for AI context, not for display)
  const displayMessages = messages.filter(m => m.role !== 'tool');

  // Filter messages by search query
  const filteredMessages = searchQuery
    ? displayMessages.filter(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
    : displayMessages;

  // Highlight search matches in content
  const highlightSearchMatch = (content: string): React.ReactNode => {
    if (!searchQuery) {
      return <MarkdownRenderer content={content} />;
    }

    const parts = content.split(new RegExp(`(${searchQuery})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === searchQuery.toLowerCase() ? (
        <mark key={index} className="bg-yellow-500 text-black px-0.5 rounded">
          {part}
        </mark>
      ) : (
        <span key={index}>{part}</span>
      )
    );
  };

  const formatTimestamp = (date: Date | string): string => {
    const d = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diff = now.getTime() - d.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return d.toLocaleDateString();
  };

  const containerClasses = ['flex-1 overflow-y-auto', className].filter(Boolean).join(' ');

  if (messages.length === 0 && !streamingContent) {
    return (
      <div className={containerClasses}>
        <div className="flex items-center justify-center h-full">
          <p className="text-vscode opacity-50">No messages yet. Start a conversation!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col flex-1 min-h-0">
      {/* Search and Actions Bar */}
      <div className="shrink-0 flex items-center gap-2 p-2 border-b border-vscode bg-vscode">
        <button
          onClick={() => setIsSearchVisible(!isSearchVisible)}
          className="p-1.5 hover:bg-vscode rounded transition-colors"
          title="Search messages"
        >
          <Search size={16} className="text-vscode" />
        </button>

        {isSearchVisible && (
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search messages..."
            className="flex-1 px-2 py-1 text-sm bg-vscode border border-vscode rounded text-vscode placeholder-vscode opacity-60"
          />
        )}

        <button
          onClick={handleExport}
          className="p-1.5 hover:bg-vscode rounded transition-colors"
          title="Export conversation"
        >
          <Download size={16} className="text-vscode" />
        </button>

        <label
          className="p-1.5 hover:bg-vscode rounded transition-colors cursor-pointer"
          title="Import conversation"
        >
          <Upload size={16} className="text-vscode" />
          <input type="file" accept=".json" onChange={handleImport} className="hidden" />
        </label>
      </div>

      {/* Message List Container */}
      <div ref={containerRef} className="message-list-container" onScroll={handleScroll}>
        <div className="w-full p-4 space-y-4">
          {/* Token Usage Indicator */}
          {tokenUsage && (
            <TokenUsageIndicator
              usage={tokenUsage}
              isVisible={tokenUsage.warningLevel !== 'none'}
              className="mb-4"
            />
          )}

          {(searchQuery
            ? displayableMessages.filter(m =>
                m.content.toLowerCase().includes(searchQuery.toLowerCase())
              )
            : displayableMessages
          ).map((message, index) => {
            const prevMessage = index > 0 ? displayableMessages[index - 1] : null;
            const isGrouped =
              prevMessage && prevMessage.role === message.role && prevMessage.role !== 'system';

            return (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''} ${isGrouped ? 'mt-1' : ''}`}
              >
                {/* Avatar - hide for grouped messages except first in group */}
                {(!isGrouped || index === 0) && (
                  <div
                    className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      message.role === 'user' ? 'bg-kf-primary text-white' : 'bg-vscode text-vscode'
                    }`}
                  >
                    {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                )}

                {/* Message content */}
                <div
                  className={`flex-1 min-w-0 ${message.role === 'user' ? 'text-right' : ''} ${isGrouped && index > 0 ? 'ml-11' : ''}`}
                >
                  {/* Editing mode */}
                  {editingMessageId === message.id ? (
                    <div className="flex flex-col gap-2">
                      <textarea
                        value={editContent}
                        onChange={e => setEditContent(e.target.value)}
                        className="w-full p-2 text-sm bg-vscode border border-vscode rounded text-vscode"
                        rows={3}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={handleCancelEdit}
                          className="px-2 py-1 text-xs text-vscode hover:bg-vscode rounded"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleSaveEdit(message.id)}
                          className="px-2 py-1 text-xs bg-kf-primary text-white rounded"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className={`inline-block max-w-[80%] rounded-lg p-3 ${
                          message.role === 'user'
                            ? 'bg-kf-primary text-white'
                            : 'bg-vscode text-vscode'
                        }`}
                      >
                        <div className="text-sm">
                          {searchQuery ? (
                            <div className="whitespace-pre-wrap">
                              {highlightSearchMatch(message.content)}
                            </div>
                          ) : (
                            <MarkdownRenderer content={message.content} />
                          )}
                        </div>

                        {/* INLINE TOOL EXECUTION BOXES - Clean cards, no raw JSON */}
                        {message.toolCalls && message.toolCalls.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {message.toolCalls.map((toolCall, toolIndex) => (
                              <InlineToolCallCard
                                key={toolCall.id || toolIndex}
                                toolCall={toolCall}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Timestamp, status, and actions */}
                      <div
                        className={`flex items-center gap-2 mt-1 text-xs text-vscode opacity-50 ${
                          message.role === 'user' ? 'justify-end' : ''
                        }`}
                      >
                        {/* Message status indicator */}
                        {message.role === 'user' && (
                          <span className="flex items-center gap-1" title="Sent">
                            <Check size={10} />
                            <span>Sent</span>
                          </span>
                        )}

                        <span title={new Date(message.timestamp).toLocaleString()}>
                          {formatTimestamp(message.timestamp)}
                        </span>

                        {message.role === 'user' && (
                          <button
                            onClick={() => handleStartEdit(message)}
                            className="p-1 hover:bg-vscode rounded transition-colors"
                            title="Edit message"
                          >
                            <Edit2 size={12} />
                          </button>
                        )}

                        {message.role === 'assistant' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleCopy(message)}
                              className="p-1 hover:bg-vscode rounded transition-colors"
                              title="Copy message"
                            >
                              <Copy size={12} />
                            </button>
                            <button
                              onClick={() => onRegenerate?.(message)}
                              className="p-1 hover:bg-vscode rounded transition-colors"
                              title="Regenerate response"
                            >
                              <RefreshCw size={12} />
                            </button>
                            <button
                              onClick={() => onDeleteMessage?.(message)}
                              className="p-1 hover:bg-vscode rounded transition-colors"
                              title="Delete message"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        )}

                        {copiedId === message.id && <span className="text-green-500">Copied!</span>}
                      </div>

                      {/* Message reactions for assistant messages */}
                      {message.role === 'assistant' && (
                        <div
                          className={`flex items-center gap-1 mt-1 ${message.role === 'user' ? 'justify-end' : ''}`}
                        >
                          <button
                            onClick={() => handleReaction(message.id, 'up')}
                            className={`p-1 rounded transition-colors ${
                              messageReactions[message.id] === 'up'
                                ? 'text-green-500'
                                : 'text-vscode opacity-50 hover:opacity-100'
                            }`}
                            title="Good response"
                          >
                            <ThumbsUp size={12} />
                          </button>
                          <button
                            onClick={() => handleReaction(message.id, 'down')}
                            className={`p-1 rounded transition-colors ${
                              messageReactions[message.id] === 'down'
                                ? 'text-red-500'
                                : 'text-vscode opacity-50 hover:opacity-100'
                            }`}
                            title="Bad response"
                          >
                            <ThumbsDown size={12} />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Streaming indicator with cancel button */}
          {isStreaming && (
            <div className="flex gap-3">
              <div className="shrink-0 w-8 h-8 rounded-full bg-vscode flex items-center justify-center">
                <Bot size={16} className="text-vscode" />
              </div>
              <div className="flex-1">
                {/* Tool execution cards */}
                {toolExecutions.length > 0 && (
                  <div className="mb-3 space-y-2">
                    {toolExecutions.map(execution => (
                      <ToolExecutionCard key={execution.id} execution={execution} />
                    ))}
                  </div>
                )}

                <div className="inline-block bg-vscode rounded-lg p-3">
                  <div className="flex items-center gap-2 text-vscode">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-sm">Thinking...</span>
                    <span className="text-xs text-vscode opacity-50">(Generating response)</span>
                    {/* Cancel button */}
                    <button
                      onClick={handleCancelStreaming}
                      disabled={isCancelling}
                      className="ml-2 p-1 hover:bg-vscode-hover rounded transition-colors cursor-pointer"
                      title="Cancel generation"
                    >
                      {isCancelling ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <X size={12} />
                      )}
                    </button>
                  </div>
                  {streamingContent && (
                    <div className="mt-2 text-sm">
                      <MarkdownRenderer content={streamingContent} />
                    </div>
                  )}
                </div>
                {/* Tool execution status */}
                <div className="mt-1 text-xs text-vscode opacity-50 flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Loader2 size={10} className="animate-spin" />
                    Processing request
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Error message display */}
          {chatError && !isStreaming && (
            <ErrorMessage
              message={chatError.message}
              title={chatError.title}
              timestamp={chatError.timestamp}
              onRetry={onRetryError}
              onDismiss={onDismissError}
            />
          )}

          {/* Continuation button for truncated responses */}
          {isTruncated && !isStreaming && (
            <ContinuationButton
              onContinue={handleContinueResponse}
              isLoading={isContinuing}
              tokensRemaining={
                tokenUsage?.limit ? tokenUsage.limit - tokenUsage.current : undefined
              }
              className="mt-4"
            />
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 p-2 bg-kf-primary text-white rounded-full shadow-lg hover:bg-kf-primary-hover transition-colors"
          title="Scroll to bottom"
        >
          <ArrowDown size={20} />
        </button>
      )}
    </div>
  );
};
