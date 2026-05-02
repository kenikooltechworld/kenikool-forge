/**
 * Action Announcements Component
 * Manages and displays multiple tool execution announcements
 * Following 2026 AI streaming UX best practices
 */

import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ThinkingIndicator } from '../ThinkingIndicator';
import { ToolStatusCard } from '../ToolStatusCard';

export interface ActionAnnouncementItem {
  id: string;
  type: 'tool_execution' | 'file_operation' | 'analysis' | 'generation';
  title: string;
  description?: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface ToolStatusItem {
  toolName: string;
  status: 'starting' | 'in_progress' | 'completed' | 'error';
  announcement: string;
  progress?: number;
  metadata?: {
    filePath?: string;
    operation?: string;
    duration?: number;
    error?: string;
  };
}

export interface ThinkingState {
  isThinking: boolean;
  message?: string;
  stage?: 'analyzing' | 'planning' | 'executing' | 'reviewing';
}

export interface ActionAnnouncementsProps {
  announcements: ActionAnnouncementItem[];
  toolStatuses: ToolStatusItem[];
  thinkingState: ThinkingState;
  onDismissAnnouncement?: (id: string) => void;
  className?: string;
}

export const ActionAnnouncements: React.FC<ActionAnnouncementsProps> = ({
  announcements,
  toolStatuses,
  thinkingState,
  onDismissAnnouncement,
  className = '',
}) => {
  const [visibleAnnouncements, setVisibleAnnouncements] = useState<ActionAnnouncementItem[]>([]);
  const [visibleToolStatuses, setVisibleToolStatuses] = useState<ToolStatusItem[]>([]);

  // Auto-dismiss completed announcements after 3 seconds
  useEffect(() => {
    const completedAnnouncements = announcements.filter(
      a => a.status === 'completed' || a.status === 'error'
    );

    completedAnnouncements.forEach(announcement => {
      const timer = setTimeout(() => {
        setVisibleAnnouncements(prev => prev.filter(a => a.id !== announcement.id));
      }, 3000);

      return () => clearTimeout(timer);
    });
  }, [announcements]);

  // Update visible announcements
  useEffect(() => {
    setVisibleAnnouncements(announcements);
  }, [announcements]);

  // Update visible tool statuses (keep only recent ones)
  useEffect(() => {
    // Keep only the last 5 tool statuses and active ones
    const activeStatuses = toolStatuses.filter(
      ts => ts.status === 'starting' || ts.status === 'in_progress'
    );
    const recentStatuses = toolStatuses
      .filter(ts => ts.status === 'completed' || ts.status === 'error')
      .slice(-3); // Keep last 3 completed/error statuses

    setVisibleToolStatuses([...activeStatuses, ...recentStatuses]);
  }, [toolStatuses]);

  const handleDismiss = (id: string) => {
    setVisibleAnnouncements(prev => prev.filter(a => a.id !== id));
    onDismissAnnouncement?.(id);
  };

  // Don't render if nothing to show
  if (
    !thinkingState.isThinking &&
    visibleAnnouncements.length === 0 &&
    visibleToolStatuses.length === 0
  ) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Thinking Indicator */}
      <ThinkingIndicator
        isVisible={thinkingState.isThinking}
        message={thinkingState.message}
        stage={thinkingState.stage}
      />

      {/* Tool Status Cards */}
      {visibleToolStatuses.map((toolStatus, index) => (
        <ToolStatusCard
          key={`${toolStatus.toolName}-${index}`}
          toolName={toolStatus.toolName}
          status={toolStatus.status}
          announcement={toolStatus.announcement}
          progress={toolStatus.progress}
          metadata={toolStatus.metadata}
        />
      ))}

      {/* Action Announcements */}
      {visibleAnnouncements.map(announcement => (
        <div
          key={announcement.id}
          className={`
            flex items-center gap-3 p-3 rounded-lg border
            ${
              announcement.status === 'completed'
                ? 'border-green-500/30 bg-green-500/5'
                : announcement.status === 'error'
                  ? 'border-red-500/30 bg-red-500/5'
                  : announcement.status === 'active'
                    ? 'border-blue-500/30 bg-blue-500/5'
                    : 'border-gray-500/30 bg-gray-500/5'
            }
            transition-all duration-300 ease-in-out
          `}
          role="status"
          aria-live="polite"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-vscode-foreground">
                {announcement.title}
              </span>
              {announcement.status === 'active' && (
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              )}
              {announcement.status === 'completed' && (
                <div className="w-2 h-2 bg-green-500 rounded-full" />
              )}
              {announcement.status === 'error' && (
                <div className="w-2 h-2 bg-red-500 rounded-full" />
              )}
            </div>

            {announcement.description && (
              <div className="text-xs text-vscode-foreground/60 mt-1">
                {announcement.description}
              </div>
            )}
          </div>

          {/* Dismiss button for completed/error announcements */}
          {(announcement.status === 'completed' || announcement.status === 'error') && (
            <button
              onClick={() => handleDismiss(announcement.id)}
              className="flex-shrink-0 p-1 rounded hover:bg-vscode-background/50 transition-colors"
              aria-label="Dismiss announcement"
            >
              <X className="w-3 h-3 text-vscode-foreground/60" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default ActionAnnouncements;
