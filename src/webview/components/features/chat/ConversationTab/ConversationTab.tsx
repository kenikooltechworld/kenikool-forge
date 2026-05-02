/**
 * Individual conversation tab component
 *
 * Implements Requirement 1: Tab-Based Conversation Interface
 * - Displays conversation title (truncated to 50 characters)
 * - Shows active state with distinct visual styling
 * - Provides close button functionality
 * - Supports keyboard navigation and accessibility
 */

import { X } from 'lucide-react';
import React, { useState } from 'react';
import { ConversationTabProps } from './ConversationTab.types';

export const ConversationTab: React.FC<ConversationTabProps> = ({
  id,
  title,
  isActive,
  onSelect,
  onClose,
  className = '',
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Truncate title to 50 characters with "..." (Requirement 1.6)
  const displayTitle = title.length > 50 ? `${title.substring(0, 47)}...` : title;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onSelect(id);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Requirement 14.2: Support Enter key to activate and Delete key to close
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      onClose(id);
    }
  };

  return (
    <div
      className={`
        relative flex items-center gap-2 px-3 py-2 min-w-0 max-w-48
        cursor-pointer select-none transition-colors duration-200
        border-b-2 border-transparent
        focus:outline-none focus:ring-2 focus:ring-kf-primary focus:ring-inset
        ${
          isActive
            ? 'bg-vscode-tab-activeBackground text-vscode-tab-activeForeground border-kf-primary'
            : 'bg-vscode-tab-inactiveBackground text-vscode-tab-inactiveForeground hover:bg-vscode-tab-hoverBackground'
        }
        ${className}
      `}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="tab"
      aria-selected={isActive}
      aria-label={`Conversation: ${title}`}
      aria-controls={`conversation-panel-${id}`}
    >
      {/* Tab title */}
      <span className="flex-1 truncate text-sm font-medium" title={title}>
        {displayTitle}
      </span>

      {/* Close button - visible on hover or when active */}
      {(isHovered || isActive) && (
        <button
          className="
            shrink-0 p-1 rounded hover:bg-vscode-button-hoverBackground
            transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-kf-primary
          "
          onClick={handleClose}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onClose(id);
            }
          }}
          aria-label={`Close conversation: ${title}`}
          tabIndex={0}
        >
          <X size={12} className="text-vscode-icon-foreground" />
        </button>
      )}
    </div>
  );
};
