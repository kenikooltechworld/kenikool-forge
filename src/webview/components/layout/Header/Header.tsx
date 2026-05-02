/**
 * Header component for session management
 *
 * Displays context usage and action buttons
 * Fully responsive design without width constraints
 */

import { ChevronLeft, ClipboardList, Clock, Plus, X } from 'lucide-react';
import React from 'react';
import { AppInitializer } from '../../../services/AppInitializer';
import { StateManager } from '../../../services/StateManager';
import { ContextUsageIndicator } from '../../features/chat/ContextUsageIndicator/ContextUsageIndicator';
import { IconButton } from '../../ui/Button';

export const Header: React.FC = () => {
  const store = StateManager.getInstance().getStore();
  const activeConversationId = store((state: any) => state.conversations?.activeConversationId);

  const handleNewTab = (): void => {
    try {
      AppInitializer.getInstance().sendMessage({
        type: 'createTab',
      });
    } catch (error) {
      console.error('[Header] Error creating new tab:', error);
    }
  };

  const handleTaskList = (): void => {
    try {
      console.log('Task list clicked');
    } catch (error) {
      console.error('[Header] Error opening task list:', error);
    }
  };

  const handleHistory = (): void => {
    try {
      console.log('History clicked');
    } catch (error) {
      console.error('[Header] Error opening history:', error);
    }
  };

  const handleClose = (): void => {
    try {
      console.log('Close clicked');
    } catch (error) {
      console.error('[Header] Error closing:', error);
    }
  };

  return (
    <header className="shrink-0 border-b border-vscode bg-vscode w-full">
      <div className="flex items-center justify-between gap-2 px-2 py-1.5">
        {/* Left side: Back button and context usage */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <IconButton
            icon={<ChevronLeft size={12} />}
            onClick={() => console.log('Back clicked')}
            title="Back"
            aria-label="Go back"
            size="xs"
            className="btn-vscode-secondary shrink-0"
          />

          {/* Context Usage Indicator - replaces conversation tabs */}
          <ContextUsageIndicator conversationId={activeConversationId} className="shrink-0" />
        </div>

        {/* Right side: Action buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <IconButton
            icon={<Plus size={12} />}
            onClick={handleNewTab}
            title="New Conversation"
            aria-label="Create new conversation"
            size="xs"
            className="btn-vscode-secondary"
          />
          <IconButton
            icon={<ClipboardList size={12} />}
            onClick={handleTaskList}
            title="Task List"
            aria-label="Open task list"
            size="xs"
            className="btn-vscode-secondary"
          />
          <IconButton
            icon={<Clock size={12} />}
            onClick={handleHistory}
            title="History"
            aria-label="View history"
            size="xs"
            className="btn-vscode-secondary"
          />
          <IconButton
            icon={<X size={12} />}
            onClick={handleClose}
            title="Close"
            aria-label="Close"
            size="xs"
            className="btn-vscode-secondary"
          />
        </div>
      </div>
    </header>
  );
};
