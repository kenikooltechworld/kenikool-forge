/**
 * Conversation tab bar component
 *
 * Implements Requirement 1: Tab-Based Conversation Interface
 * - Displays all conversations as individual tabs
 * - Highlights active conversation with distinct styling
 * - Supports horizontal scrolling when tabs exceed available width
 * - Provides "+" button for creating new conversations
 * - Implements keyboard navigation (arrow keys)
 */

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { ContextUsageIndicator } from '../ContextUsageIndicator';
import { ConversationTab } from '../ConversationTab';
import { ConversationTabBarProps } from './ConversationTabBar.types';

// Use the existing VS Code API that was already acquired
const sendMessage = (message: any) => {
  if ((window as any).vscodePostMessage) {
    (window as any).vscodePostMessage(message);
  }
};

export const ConversationTabBar: React.FC<ConversationTabBarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCloseConversation,
  onNewConversation,
  className = '',
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Check scroll state
  const updateScrollState = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(container.scrollLeft < container.scrollWidth - container.clientWidth);
  };

  useEffect(() => {
    updateScrollState();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', updateScrollState);
      return () => container.removeEventListener('scroll', updateScrollState);
    }
  }, [conversations]);

  // Scroll functions
  const scrollLeft = () => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  // Handle new conversation with extension notification
  const handleNewConversation = () => {
    console.log('[ConversationTabBar] Creating new conversation');
    sendMessage({ type: 'createTab' });
    // Don't call onNewConversation() - let the extension handle it
    // The extension will create the conversation and send back the updated tabs
  };

  // Handle conversation selection with extension notification
  const handleSelectConversation = (id: string) => {
    console.log('[ConversationTabBar] Selecting conversation:', id);
    sendMessage({ type: 'switchTab', payload: { tabId: id } });
    onSelectConversation(id);
  };

  // Handle conversation close with extension notification
  const handleCloseConversation = (id: string) => {
    console.log('[ConversationTabBar] Closing conversation:', id);
    sendMessage({ type: 'closeTab', payload: { tabId: id } });
    onCloseConversation(id);
  };

  // Keyboard navigation (Requirement 14.1: Arrow keys to move between tabs)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!conversations || !Array.isArray(conversations) || conversations.length === 0) return;

    const currentIndex = conversations.findIndex(c => c.id === activeConversationId);

    if (e.key === 'ArrowLeft' && currentIndex > 0) {
      e.preventDefault();
      handleSelectConversation(conversations[currentIndex - 1].id);
    } else if (e.key === 'ArrowRight' && currentIndex < conversations.length - 1) {
      e.preventDefault();
      handleSelectConversation(conversations[currentIndex + 1].id);
    } else if (e.key === 'Home') {
      // Jump to first tab
      e.preventDefault();
      handleSelectConversation(conversations[0].id);
    } else if (e.key === 'End') {
      // Jump to last tab
      e.preventDefault();
      handleSelectConversation(conversations[conversations.length - 1].id);
    }
  };

  // Scroll active tab into view
  useEffect(() => {
    if (activeConversationId) {
      const activeTabElement = document.querySelector(
        `[data-conversation-id="${activeConversationId}"]`
      );
      if (activeTabElement) {
        activeTabElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, [activeConversationId]);

  return (
    <div
      className={`
        flex items-center bg-vscode-tab-border border-b border-vscode-tab-border
        ${className}
      `}
      onKeyDown={handleKeyDown}
      role="tablist"
      aria-label="Conversation tabs"
      aria-orientation="horizontal"
    >
      {/* Left scroll button (Requirement 14.3: ARIA labels) */}
      {canScrollLeft && (
        <button
          className="
            shrink-0 p-2 hover:bg-vscode-toolbar-hoverBackground
            transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-kf-primary focus:ring-inset
          "
          onClick={scrollLeft}
          aria-label="Scroll tabs left"
          tabIndex={0}
        >
          <ChevronLeft size={16} className="text-vscode-icon-foreground" aria-hidden="true" />
        </button>
      )}

      {/* Scrollable tabs container */}
      <div
        ref={scrollContainerRef}
        className="
          flex-1 flex overflow-x-auto scrollbar-none
          scroll-smooth
        "
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        role="presentation"
      >
        {Array.isArray(conversations) &&
          conversations.map(conversation => (
            <ConversationTab
              key={conversation.id}
              id={conversation.id}
              title={conversation.title}
              isActive={conversation.id === activeConversationId}
              onSelect={handleSelectConversation}
              onClose={handleCloseConversation}
              className="shrink-0"
              data-conversation-id={conversation.id}
            />
          ))}
      </div>

      {/* Right scroll button (Requirement 14.3: ARIA labels) */}
      {canScrollRight && (
        <button
          className="
            shrink-0 p-2 hover:bg-vscode-toolbar-hoverBackground
            transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-kf-primary focus:ring-inset
          "
          onClick={scrollRight}
          aria-label="Scroll tabs right"
          tabIndex={0}
        >
          <ChevronRight size={16} className="text-vscode-icon-foreground" aria-hidden="true" />
        </button>
      )}

      {/* New conversation button (Requirement 14.3: ARIA labels) */}
      <button
        className="
          shrink-0 p-2 hover:bg-vscode-toolbar-hoverBackground
          transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-kf-primary focus:ring-inset
          border-l border-vscode-tab-border
        "
        onClick={handleNewConversation}
        aria-label="Create new conversation"
        tabIndex={0}
      >
        <Plus size={16} className="text-vscode-icon-foreground" aria-hidden="true" />
      </button>

      {/* Context Usage Indicator - Implements Requirement 7: Context Usage Visualization */}
      <div className="border-l border-vscode-tab-border">
        <ContextUsageIndicator conversationId={activeConversationId} className="shrink-0" />
      </div>
    </div>
  );
};
