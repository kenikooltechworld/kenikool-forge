/**
 * Main chat interface component with conversation management
 *
 * Orchestrates the chat experience with message display, input, and conversation tabs
 * Implements Requirement 1: Tab-Based Conversation Interface integration
 * Implements modern AI streaming UX with tool execution announcements
 */

import {
  ContextUsage,
  PermissionRequest,
  PromptAnalysis,
  ResponsePlan,
  TokenUsage,
  TokenWarning,
} from '@/shared/types';
import { DEFAULT_MODEL, MESSAGE_TYPES, UI_CONFIG } from '@/webview/constants';
import { StateManager } from '@/webview/services/StateManager';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ContextUsageIndicator } from '../../../ui/ContextUsageIndicator/ContextUsageIndicator';
import { ContinuationButton } from '../../../ui/ContinuationButton/ContinuationButton';
import { TokenUsageIndicator } from '../../../ui/TokenUsageIndicator/TokenUsageIndicator';
import { CheckpointVisualization } from '../CheckpointVisualization/CheckpointVisualization';
import { ContinuationControls } from '../ContinuationControls/ContinuationControls';
import { LearningFeedback } from '../LearningFeedback/LearningFeedback';
import { MessageInput } from '../MessageInput';
import { ChatError, Message, MessageList } from '../MessageList';
import { PermissionDialog } from '../PermissionDialog/PermissionDialog';
import { PromptAnalysisDisplay } from '../PromptAnalysisDisplay/PromptAnalysisDisplay';
import { WelcomeMessage } from '../WelcomeMessage';
import { ChatInterfaceProps } from './ChatInterface.types';

const stateManager = StateManager.getInstance();
const useStore = stateManager.getStore();

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ theme, onSendMessage }) => {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [messageHistory, setMessageHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [streamingContent, setStreamingContent] = useState('');
  const streamingContentRef = useRef(''); // Track streaming content with ref
  const [messageTimeout, setMessageTimeout] = useState<NodeJS.Timeout | null>(null);
  const [chatError, setChatError] = useState<ChatError | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string>('');
  const [toolExecutions, setToolExecutions] = useState<
    Array<{
      id: string;
      toolName: string;
      arguments: Record<string, any>;
      status: 'pending' | 'success' | 'error';
      result?: any;
      error?: string;
      timestamp: Date;
    }>
  >([]);

  // Token Management State
  const [tokenUsage, setTokenUsage] = useState<TokenUsage | null>(null);
  const [tokenWarnings, setTokenWarnings] = useState<TokenWarning[]>([]);
  const [isTruncated, setIsTruncated] = useState(false);
  const [canContinue, setCanContinue] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);

  // Context-Aware Agent System State
  const [contextUsage, setContextUsage] = useState<ContextUsage | null>(null);
  const [checkpointData, setCheckpointData] = useState<any>(null);
  const [isAutopilotEnabled, setIsAutopilotEnabled] = useState(false);
  const [showContinuationControls, setShowContinuationControls] = useState(false);
  const [currentCheckpointId, setCurrentCheckpointId] = useState<string | null>(null);

  // Intelligent System State
  const [currentAnalysis, setCurrentAnalysis] = useState<PromptAnalysis | null>(null);
  const [currentResponsePlan, setCurrentResponsePlan] = useState<ResponsePlan | null>(null);
  const [currentEventId, setCurrentEventId] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showLearningFeedback, setShowLearningFeedback] = useState(false);
  const [pendingPermissionRequest, setPendingPermissionRequest] =
    useState<PermissionRequest | null>(null);

  // Get state from store
  const { conversations, models, ui } = useStore();
  const activeTabId = ui.activeTabId; // Use active tab ID instead of conversation ID
  const activeConversation = activeTabId ? conversations.conversations[activeTabId] : null;
  const messages = activeConversation?.messages || [];
  const isStreaming = conversations.isStreaming;

  // Modern streaming UX state
  const { toolStatuses, announcements, thinkingState, toolProgress } = ui;

  // Listen for reload-messages event (triggered after tool-call stream completes)
  useEffect(() => {
    const handleReload = (): void => {
      if (activeTabId) {
        // Ask the extension to resend the latest messages for this tab
        onSendMessage({ type: 'getActiveTabMessages', payload: { tabId: activeTabId } });
      }
    };
    window.addEventListener('kenikool-forge:reload-messages', handleReload);
    return () => window.removeEventListener('kenikool-forge:reload-messages', handleReload);
  }, [activeTabId]);

  // Listen for streaming chunks from extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent): void => {
      const message = event.data;
      if (message.type === MESSAGE_TYPES.STREAM_CHUNK && message.payload?.delta?.content) {
        const newContent = message.payload.delta.content;
        setStreamingContent(prev => {
          const updated = prev + newContent;
          streamingContentRef.current = updated; // Keep ref in sync
          return updated;
        });

        // Clear timeout since we're receiving data
        if (messageTimeout) {
          clearTimeout(messageTimeout);
          setMessageTimeout(null);
        }
      } else if (message.type === 'thinking_status') {
        // Reset the 5-minute timeout whenever the AI signals it's still working.
        // This prevents false timeouts during the follow-up Ollama call after tool execution.
        const payload = message.payload as any;
        if (payload?.isThinking) {
          // Clear existing timeout
          if (messageTimeout) {
            clearTimeout(messageTimeout);
          }
          // Set a NEW timeout for this thinking phase
          const newTimeout = setTimeout(() => {
            console.error(
              '[ChatInterface] Thinking status timeout - AI did not respond within 5 minutes'
            );
            useStore.getState().setStreaming(false);
            setStreamingContent('');
            streamingContentRef.current = '';
            setChatError({
              title: 'AI Response Timeout',
              message:
                'The AI did not respond within 5 minutes. This could happen if:\n\n' +
                '• The AI is processing a complex task that requires multiple tool calls\n' +
                '• The AI is reading/writing large files\n' +
                '• The Ollama server is overloaded or not responding\n' +
                '• Network connectivity issues\n\n' +
                'You can retry your request or try a simpler task.',
              timestamp: new Date(),
            });
          }, UI_CONFIG.MESSAGE_TIMEOUT);
          setMessageTimeout(newTimeout);
        } else if (!payload?.isThinking) {
          // CRITICAL FIX: AI stopped thinking - clear the timeout AND streaming state
          console.log('[ChatInterface] Thinking stopped - clearing streaming state');
          if (messageTimeout) {
            clearTimeout(messageTimeout);
            setMessageTimeout(null);
          }
          // ALWAYS clear streaming state when thinking stops
          useStore.getState().setStreaming(false);
        }
      } else if (message.type === MESSAGE_TYPES.STREAM_COMPLETE) {
        // CRITICAL: Clear timeout immediately and completely
        if (messageTimeout) {
          clearTimeout(messageTimeout);
          setMessageTimeout(null);
        }
        // Also clear any pending error state
        setChatError(null);

        const finalContent = streamingContentRef.current;
        const currentTabId = activeTabId;

        // If we have streamed text content, save it to the store
        if (finalContent && currentTabId) {
          useStore.getState().addMessage(currentTabId, {
            role: 'assistant',
            content: finalContent,
          });
        }

        // Always clear streaming state — this is the source of truth
        setStreamingContent('');
        streamingContentRef.current = '';
        useStore.getState().setStreaming(false);
        setIsContinuing(false);
        setToolExecutions([]);

        // CRITICAL FIX: When the AI used tool calls, finalContent is empty because
        // the response was saved directly to the tab by the extension (not via stream_chunk).
        // We must reload messages from the extension to show the response immediately,
        // without requiring the user to switch tabs.
        if (!finalContent && currentTabId) {
          // Request the extension to send the latest messages for this tab
          window.dispatchEvent(new CustomEvent('kenikool-forge:reload-messages'));
        }

        // Handle token management completion
        if (message.payload?.tokenUsage) {
          setTokenUsage(message.payload.tokenUsage);
        }
        if (message.payload?.isTruncated) {
          setIsTruncated(message.payload.isTruncated);
          setCanContinue(true);
        }
      } else if (message.type === MESSAGE_TYPES.TOKEN_USAGE_UPDATE) {
        // Handle real-time token usage updates
        const usage = message.payload as TokenUsage;
        setTokenUsage(usage);
      } else if (message.type === MESSAGE_TYPES.TOKEN_WARNING) {
        // Handle token warnings
        const warning = message.payload as TokenWarning;
        setTokenWarnings(prev => [...prev, warning]);
      } else if (message.type === MESSAGE_TYPES.TOKEN_LIMIT_REACHED) {
        // Handle token limit reached
        const { usage, canContinue: canCont } = message.payload as any;
        setTokenUsage(usage);
        setIsTruncated(true);
        setCanContinue(canCont);
      } else if (message.type === 'CONTEXT_USAGE_UPDATE') {
        // Handle context usage updates from ContextBudgetManager
        const usage = message.payload as ContextUsage;
        setContextUsage(usage);
      } else if (message.type === 'CONTEXT_THRESHOLD_REACHED') {
        // Handle context threshold reached (85% work threshold)
        const { usage, checkpointId } = message.payload as any;
        setContextUsage(usage);
        setCurrentCheckpointId(checkpointId);
        setShowContinuationControls(true);
      } else if (message.type === 'CHECKPOINT_CREATED') {
        // Handle checkpoint creation
        const { checkpoint } = message.payload as any;
        setCheckpointData(checkpoint);
        setCurrentCheckpointId(checkpoint.id);
      } else if (message.type === 'SUMMARY_GENERATED') {
        // Handle summary generation complete
        const { summary, checkpointId } = message.payload as any;
        setCurrentCheckpointId(checkpointId);
        setShowContinuationControls(true);
      } else if (message.type === 'CONTINUATION_STARTED') {
        // Handle continuation started
        setShowContinuationControls(false);
        setIsContinuing(true);
      } else if (message.type === 'CONTINUATION_COMPLETE') {
        // Handle continuation complete
        setIsContinuing(false);
        setContextUsage(null); // Reset for new conversation
        setCheckpointData(null);
        setCurrentCheckpointId(null);
      } else if (message.type === MESSAGE_TYPES.ERROR) {
        // CRITICAL: Clear timeout immediately and completely
        if (messageTimeout) {
          clearTimeout(messageTimeout);
          setMessageTimeout(null);
        }

        // Handle error from extension
        console.error('Error from extension:', message.payload);
        setStreamingContent('');
        streamingContentRef.current = '';
        useStore.getState().setStreaming(false);

        // Show inline error in chat
        const errorMessage =
          message.payload && typeof message.payload === 'object'
            ? (message.payload as any).message || 'An error occurred'
            : 'An error occurred';

        setChatError({
          title: 'AI Response Error',
          message: errorMessage,
          timestamp: new Date(),
        });

        // Clear tool executions on error
        setToolExecutions([]);

        // Reset token management state on error
        setTokenUsage(null);
        setTokenWarnings([]);
        setIsTruncated(false);
        setCanContinue(false);
      } else if (message.type === 'intelligentAnalysis') {
        // Handle intelligent analysis results
        const { analysis, responsePlan, permissionRequests } = message.payload as any;
        setCurrentAnalysis(analysis);
        setCurrentResponsePlan(responsePlan);
        setCurrentEventId(`event-${Date.now()}`);

        // Show permission dialog if needed
        if (permissionRequests && permissionRequests.length > 0) {
          setPendingPermissionRequest(permissionRequests[0]); // Show first permission request
        }

        console.log('Intelligent analysis received:', {
          category: analysis.category,
          confidence: analysis.confidence,
          approach: responsePlan.approach,
        });
      } else if (message.type === 'personalizedSuggestions') {
        // Handle personalized suggestions
        const suggestions = message.payload as any;
        console.log('Personalized suggestions received:', suggestions);
      } else if (message.type === 'correctionRecorded') {
        // Handle correction feedback
        const { success, message: feedbackMessage } = message.payload as any;
        console.log('Correction recorded:', success, feedbackMessage);
      } else if (message.type === 'satisfactionRecorded') {
        // Handle satisfaction feedback
        const { success, message: feedbackMessage } = message.payload as any;
        console.log('Satisfaction recorded:', success, feedbackMessage);
      } else if (message.type === 'permissionProcessed') {
        // Handle permission response
        const response = message.payload as any;
        console.log('Permission processed:', response);
        setPendingPermissionRequest(null);
      } else if (message.type === 'learningInsights') {
        // Handle learning insights
        const insights = message.payload as any;
        console.log('Learning insights received:', insights);
      } else if (message.type === MESSAGE_TYPES.TOOL_EXECUTION_START) {
        // Handle tool execution start
        const { toolName, arguments: args } = message.payload as any;
        const executionId = `tool-${Date.now()}-${Math.random()}`;

        setToolExecutions(prev => [
          ...prev,
          {
            id: executionId,
            toolName,
            arguments: args || {},
            status: 'pending',
            timestamp: new Date(),
          },
        ]);
      } else if (message.type === MESSAGE_TYPES.TOOL_EXECUTION_COMPLETE) {
        // Handle tool execution complete
        const { toolName, result } = message.payload as any;

        setToolExecutions(prev =>
          prev.map(exec => {
            // Find the most recent pending execution with matching tool name
            if (exec.toolName === toolName && exec.status === 'pending') {
              return {
                ...exec,
                status: 'success' as const,
                result,
              };
            }
            return exec;
          })
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      // Clean up timeout on unmount
      if (messageTimeout) {
        clearTimeout(messageTimeout);
      }
    };
  }, [activeTabId]); // Only depend on activeTabId - messageTimeout is managed internally

  const handleSendMessage = (): void => {
    console.log('handleSendMessage called, inputValue:', inputValue);

    if (inputValue.trim()) {
      const messageContent = inputValue.trim();
      console.log('Sending message:', messageContent);

      // Add to message history
      setMessageHistory(prev => [...prev, messageContent]);
      setHistoryIndex(-1); // Reset history index

      // Clear any existing error and token state
      setChatError(null);
      setTokenUsage(null);
      setTokenWarnings([]);
      setIsTruncated(false);
      setCanContinue(false);

      // Clear context-aware state for new message
      setContextUsage(null);
      setShowContinuationControls(false);

      try {
        // CRITICAL FIX: Don't create anything in webview
        // Just send the message - the extension will handle tab/conversation management
        const currentTabId = activeTabId;

        if (currentTabId) {
          // Add user message to current tab in UI only (for immediate feedback)
          console.log('Adding user message to tab for UI feedback');
          useStore.getState().addMessage(currentTabId, {
            role: 'user',
            content: messageContent,
          });
        }

        // Save message for potential retry
        setLastFailedMessage(messageContent);

        // Set streaming state
        console.log('Setting streaming state');
        useStore.getState().setStreaming(true, `streaming-${Date.now()}`);

        // Send message to extension - it will handle everything
        console.log('Sending message to extension via onSendMessage');
        onSendMessage({
          type: MESSAGE_TYPES.SEND_MESSAGE,
          payload: {
            content: messageContent,
          },
        });

        // Set timeout for response (5 minutes)
        const timeout = setTimeout(() => {
          console.error('Message response timeout');
          useStore.getState().setStreaming(false);
          setStreamingContent('');

          // Show detailed error message explaining what might have happened
          setChatError({
            title: 'AI Response Timeout',
            message:
              'The AI did not respond within 5 minutes. This could happen if:\n\n' +
              '• The AI is processing a complex task that requires multiple tool calls\n' +
              '• The AI is reading/writing large files\n' +
              '• The Ollama server is overloaded or not responding\n' +
              '• Network connectivity issues\n\n' +
              'Check the action announcements above to see what the AI was doing. You can retry your request or try a simpler task.',
            timestamp: new Date(),
          });
        }, UI_CONFIG.MESSAGE_TIMEOUT);
        setMessageTimeout(timeout);

        setInputValue('');
        console.log('Message sent, input cleared');

        // Focus back to input after a brief delay
        setTimeout(() => {
          inputRef.current?.focus();
        }, 100);
      } catch (error) {
        console.error('Error sending message:', error);

        // Reset streaming state
        useStore.getState().setStreaming(false);

        // Show inline error instead of toast
        setChatError({
          title: 'Failed to send message',
          message: error instanceof Error ? error.message : 'An unknown error occurred',
          timestamp: new Date(),
        });
      }
    } else {
      console.log('Input value is empty, not sending');
    }
  };

  const handleContinueResponse = (): void => {
    if (!activeTabId || !canContinue) {
      console.error('Cannot continue: no active tab or continuation not allowed');
      return;
    }

    console.log('Continuing truncated response');
    setIsContinuing(true);

    // Get the last assistant message content for context
    const lastAssistantMessage = messages
      .slice()
      .reverse()
      .find(msg => msg.role === 'assistant');

    const lastContent = lastAssistantMessage?.content || streamingContent || '';

    // Send continuation request to extension
    onSendMessage({
      type: MESSAGE_TYPES.CONTINUE_RESPONSE,
      payload: {
        lastMessageContent: lastContent,
      },
    });

    // Reset token state for continuation
    setTokenUsage(null);
    setTokenWarnings([]);
    setIsTruncated(false);
    setCanContinue(false);

    // Set streaming state
    useStore.getState().setStreaming(true, `continuing-${Date.now()}`);

    // Set timeout for continuation response
    const timeout = setTimeout(() => {
      console.error('Continuation response timeout');
      useStore.getState().setStreaming(false);
      setStreamingContent('');
      setIsContinuing(false);

      setChatError({
        title: 'Continuation Timeout',
        message: 'The AI did not respond to the continuation request within 5 minutes.',
        timestamp: new Date(),
      });
    }, UI_CONFIG.MESSAGE_TIMEOUT);
    setMessageTimeout(timeout);
  };

  const handleContextAwareContinue = (): void => {
    if (!activeTabId || !currentCheckpointId) {
      console.error('Cannot continue: no active tab or checkpoint ID');
      return;
    }

    console.log('Continuing with context-aware system, checkpoint:', currentCheckpointId);
    setIsContinuing(true);
    setShowContinuationControls(false);

    // Send context-aware continuation request to extension
    onSendMessage({
      type: 'CONTEXT_AWARE_CONTINUE',
      payload: {
        checkpointId: currentCheckpointId,
        autopilot: isAutopilotEnabled,
      },
    });

    // Set streaming state
    useStore.getState().setStreaming(true, `context-continuing-${Date.now()}`);

    // Set timeout for continuation response
    const timeout = setTimeout(() => {
      console.error('Context-aware continuation timeout');
      useStore.getState().setStreaming(false);
      setStreamingContent('');
      setIsContinuing(false);
      setShowContinuationControls(true);

      setChatError({
        title: 'Continuation Timeout',
        message: 'The AI did not respond to the continuation request within 5 minutes.',
        timestamp: new Date(),
      });
    }, UI_CONFIG.MESSAGE_TIMEOUT);
    setMessageTimeout(timeout);
  };

  const handleToggleAutopilot = (enabled: boolean): void => {
    setIsAutopilotEnabled(enabled);

    // Send autopilot setting to extension
    onSendMessage({
      type: 'SET_AUTOPILOT_MODE',
      payload: {
        enabled,
      },
    });
  };

  const handleCopyMessage = (message: Message): void => {
    console.log('Copy message:', message.id);
  };

  const handleRegenerate = (message: Message): void => {
    console.log('Regenerate message:', message.id);

    if (!activeTabId) return;

    // Find the message index
    const messageIndex = messages.findIndex(m => m.id === message.id);
    if (messageIndex === -1) return;

    // Find the last user message before this assistant message
    let userMessageContent = '';
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        userMessageContent = messages[i].content;
        break;
      }
    }

    if (!userMessageContent) {
      console.error('No user message found to regenerate from');
      return;
    }

    // Delete the current assistant message
    useStore.getState().deleteMessage(activeTabId, message.id);

    // Clear any existing error
    setChatError(null);

    // Set streaming state
    useStore.getState().setStreaming(true, `streaming-${Date.now()}`);

    // Resend the user message to get a new response
    onSendMessage({
      type: MESSAGE_TYPES.SEND_MESSAGE,
      payload: {
        content: userMessageContent,
      },
    });

    // Set timeout for response (5 minutes)
    const timeout = setTimeout(() => {
      console.error('Message response timeout');
      useStore.getState().setStreaming(false);
      setStreamingContent('');

      setChatError({
        title: 'Request Timeout',
        message: 'The AI did not respond within 5 minutes. Please try again.',
        timestamp: new Date(),
      });
    }, UI_CONFIG.MESSAGE_TIMEOUT);
    setMessageTimeout(timeout);
  };

  const handleDeleteMessage = (message: Message): void => {
    if (activeTabId) {
      useStore.getState().deleteMessage(activeTabId, message.id);
    }
  };

  const handleRetryError = (): void => {
    // Clear the error
    setChatError(null);

    // Retry with the last failed message
    if (lastFailedMessage) {
      setInputValue(lastFailedMessage);
      // Trigger send after a brief delay to ensure state is updated
      setTimeout(() => {
        handleSendMessage();
      }, 100);
    }
  };

  const handleDismissError = (): void => {
    setChatError(null);
  };

  const handleInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Arrow Up: Navigate to previous message in history
      if (event.key === 'ArrowUp' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        // Only navigate if we're at the top of the input (single line or cursor at start)
        const target = event.currentTarget;
        if (target.value === '' || (target.selectionStart === 0 && target.selectionEnd === 0)) {
          event.preventDefault();
          const newIndex = Math.min(historyIndex + 1, messageHistory.length - 1);
          if (newIndex >= 0 && newIndex < messageHistory.length) {
            setHistoryIndex(newIndex);
            setInputValue(messageHistory[messageHistory.length - 1 - newIndex]);
          }
        }
      }
      // Arrow Down: Navigate to next message in history
      else if (event.key === 'ArrowDown' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1;
          setHistoryIndex(newIndex);
          setInputValue(messageHistory[messageHistory.length - 1 - newIndex]);
        } else if (historyIndex === 0) {
          setHistoryIndex(-1);
          setInputValue('');
        }
      }
    },
    [historyIndex, messageHistory]
  );

  const handleDismissAnnouncement = (id: string): void => {
    useStore.getState().removeAnnouncement(id);
  };

  const handleImportConversation = (importedMessages: Message[]): void => {
    console.log('Importing conversation with', importedMessages.length, 'messages');

    // Create a new conversation for the imported messages
    const conversationId = useStore
      .getState()
      .createConversation(models.activeModel || DEFAULT_MODEL);

    // Add all imported messages to the new conversation
    importedMessages.forEach(msg => {
      useStore.getState().addMessage(conversationId, {
        role: msg.role,
        content: msg.content,
      });
    });

    console.log('Conversation imported successfully');
  };

  // Intelligent System Handlers
  const handleShowAnalysis = (): void => {
    setShowAnalysis(true);
  };

  const handleCloseAnalysis = (): void => {
    setShowAnalysis(false);
  };

  const handleShowLearningFeedback = (): void => {
    setShowLearningFeedback(true);
  };

  const handleCloseLearningFeedback = (): void => {
    setShowLearningFeedback(false);
  };

  const handleUserCorrection = (
    correctionType: string,
    originalValue: any,
    correctedValue: any,
    feedback: string
  ): void => {
    if (!currentEventId) return;

    onSendMessage({
      type: 'userCorrection',
      payload: {
        eventId: currentEventId,
        correctionType,
        originalValue,
        correctedValue,
        feedback,
      },
    });
  };

  const handleUserSatisfaction = (satisfaction: number): void => {
    if (!currentEventId) return;

    onSendMessage({
      type: 'userSatisfaction',
      payload: {
        eventId: currentEventId,
        satisfaction,
      },
    });
  };

  const handlePermissionResponse = (
    approved: boolean,
    selectedAlternative?: string,
    userFeedback?: string
  ): void => {
    if (!pendingPermissionRequest) return;

    onSendMessage({
      type: 'permissionResponse',
      payload: {
        requestId: pendingPermissionRequest.id,
        approved,
        selectedAlternative,
        userFeedback,
      },
    });
  };

  const handleClosePermissionDialog = (): void => {
    setPendingPermissionRequest(null);
  };

  const hasMessages = messages.length > 0 || streamingContent;

  return (
    <div className="chat-main-content">
      {/* Context Usage Indicator - show when context usage is available */}
      {contextUsage && (
        <div className="px-4 py-2">
          <ContextUsageIndicator
            usage={contextUsage}
            isVisible={true}
            className="mb-2"
            showDetails={false}
          />
        </div>
      )}

      {/* Token Usage Indicator - show during streaming or when usage is available */}
      {(tokenUsage || isStreaming) && tokenUsage && (
        <div className="px-4 py-2">
          <TokenUsageIndicator usage={tokenUsage} isVisible={true} className="mb-2" />
        </div>
      )}

      {hasMessages ? (
        <>
          <MessageList
            messages={messages}
            isStreaming={isStreaming}
            streamingContent={streamingContent}
            chatError={chatError}
            activeConversationId={activeTabId}
            toolExecutions={toolExecutions}
            onCopyMessage={handleCopyMessage}
            onRegenerate={handleRegenerate}
            onDeleteMessage={handleDeleteMessage}
            onRetryError={handleRetryError}
            onDismissError={handleDismissError}
            onImportConversation={handleImportConversation}
          />

          {/* Checkpoint Visualization - show when checkpoint data is available */}
          {checkpointData && (
            <div className="px-4 py-2">
              <CheckpointVisualization
                checkpoint={checkpointData}
                isVisible={true}
                className="mb-2"
              />
            </div>
          )}

          {/* Context-Aware Continuation Controls - show when context threshold is reached */}
          {showContinuationControls && (
            <div className="px-4 py-2">
              <ContinuationControls
                isVisible={true}
                canContinue={true}
                isAutopilotEnabled={isAutopilotEnabled}
                isLoading={isContinuing}
                checkpointId={currentCheckpointId || undefined}
                onContinue={handleContextAwareContinue}
                onToggleAutopilot={handleToggleAutopilot}
                className="mb-2"
              />
            </div>
          )}

          {/* Legacy Continuation Button - show when response is truncated (fallback) */}
          {isTruncated && canContinue && !isStreaming && !showContinuationControls && (
            <div className="px-4 py-2">
              <ContinuationButton
                onContinue={handleContinueResponse}
                isLoading={isContinuing}
                tokensRemaining={
                  tokenUsage?.limit ? tokenUsage.limit - tokenUsage.current : undefined
                }
              />
            </div>
          )}
        </>
      ) : (
        <div className="flex-1 overflow-y-auto w-full">
          <WelcomeMessage />
        </div>
      )}

      <div className="message-input-container">
        <MessageInput
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSendMessage}
          disabled={false}
          inputRef={inputRef}
          onKeyDown={handleInputKeyDown}
        />

        {/* Intelligent System Controls */}
        {currentAnalysis && (
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleShowAnalysis}
              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1"
            >
              [THINKING] View Analysis ({(currentAnalysis.confidence * 100).toFixed(0)}% confidence)
            </button>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <button
              onClick={handleShowLearningFeedback}
              className="text-xs text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 flex items-center gap-1"
            >
              🎓 Provide Feedback
            </button>
          </div>
        )}
      </div>

      {/* Intelligent System Dialogs */}
      {currentAnalysis && (
        <PromptAnalysisDisplay
          analysis={currentAnalysis}
          isVisible={showAnalysis}
          onClose={handleCloseAnalysis}
        />
      )}

      {currentAnalysis && currentResponsePlan && currentEventId && (
        <LearningFeedback
          eventId={currentEventId}
          analysis={currentAnalysis}
          responsePlan={currentResponsePlan}
          onCorrection={handleUserCorrection}
          onSatisfaction={handleUserSatisfaction}
          isVisible={showLearningFeedback}
          onClose={handleCloseLearningFeedback}
        />
      )}

      {pendingPermissionRequest && (
        <PermissionDialog
          request={pendingPermissionRequest}
          onResponse={handlePermissionResponse}
          onClose={handleClosePermissionDialog}
        />
      )}
    </div>
  );
};
