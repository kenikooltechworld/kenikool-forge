/**
 * Chat Panel Page Component
 * Main chat interface with tabs, messages, and input
 * Follows AIML pattern exactly - uses store hook for reactive updates
 */

import React, { lazy, Suspense } from 'react';
import { StateManager } from '../../services/StateManager';
import { ThemeInfo } from '../../shared/types';
import { ChatInterface } from '../features/chat/ChatInterface';
import { ConversationTabBar } from '../features/chat/ConversationTabBar';
import { Header } from '../layout/Header/Header';

const NotificationContainer = lazy(() =>
  import('../ui/NotificationContainer').then(module => ({
    default: module.NotificationContainer,
  }))
);

interface ChatPanelProps {
  theme: ThemeInfo;
  onSendMessage: (message: any) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ theme, onSendMessage }) => {
  // All hooks MUST be at top level - NEVER inside try-catch or conditionals
  const stateManager = StateManager.getInstance();
  const useStore = stateManager.getStore();

  const tabs = useStore((state: any) => state.ui?.tabs || []);
  const activeTabId = useStore((state: any) => state.ui?.activeTabId || null);
  const conversations = useStore((state: any) => state.conversations?.conversations || {});
  const activeConversationId = useStore((state: any) => state.conversations?.activeConversationId);
  const models = useStore((state: any) => state.models || { activeModel: null });

  const allConversations = Object.values(conversations);

  console.log('[ChatPanel] Rendering with tabs:', tabs.length, 'active:', activeTabId);

  // Get store methods - this is safe because it's after all hooks
  const store = useStore.getState?.() || useStore;

  // Conversation management handlers
  const handleSelectConversation = (tabId: string): void => {
    try {
      console.log('Selecting conversation via tab:', tabId);

      // CRITICAL FIX: Don't treat tab ID as conversation ID
      // Instead, send switchTab message and let the extension handle the conversation mapping
      onSendMessage({
        type: 'switchTab',
        payload: { tabId },
      });
    } catch (err) {
      console.error('Error selecting conversation:', err);
    }
  };

  const handleCloseConversation = (tabId: string): void => {
    try {
      console.log('Closing conversation via tab:', tabId);

      if (tabs.length <= 1) {
        console.log('Cannot close the last remaining tab');
        return;
      }

      // CRITICAL FIX: Don't treat tab ID as conversation ID
      // Instead, send closeTab message and let the extension handle the conversation cleanup
      onSendMessage({
        type: 'closeTab',
        payload: { tabId },
      });
    } catch (err) {
      console.error('Error closing conversation:', err);
    }
  };

  const handleNewConversation = (): void => {
    try {
      console.log('Creating new conversation via backend');

      // CRITICAL FIX: Just send createTab message, don't create anything in frontend
      onSendMessage({
        type: 'createTab',
        payload: {},
      });
    } catch (err) {
      console.error('Error creating conversation:', err);
    }
  };

  return (
    <div className="chat-panel-container">
      <Suspense fallback={null}>
        <NotificationContainer />
      </Suspense>

      {/* Header with tabs and controls */}
      <Header />

      {/* Legacy tab bar - only show if no tabs in header */}
      {tabs && tabs.length > 0 && (
        <ConversationTabBar
          conversations={tabs}
          activeConversationId={activeTabId}
          onSelectConversation={handleSelectConversation}
          onCloseConversation={handleCloseConversation}
          onNewConversation={handleNewConversation}
        />
      )}

      <main className="chat-main-content">
        <ChatInterface theme={theme} onSendMessage={onSendMessage} />
      </main>
    </div>
  );
};
