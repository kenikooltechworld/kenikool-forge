/**
 * ErrorMessage component for displaying inline chat errors
 *
 * Displays errors within the chat conversation flow, similar to ChatGPT/Claude
 */

import { AlertCircle, RefreshCw, X } from 'lucide-react';
import React from 'react';
import { ErrorMessageProps } from './ErrorMessage.types';

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  title = 'Error',
  timestamp,
  onRetry,
  onDismiss,
  isRetrying = false,
}) => {
  const formatTimestamp = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="flex gap-3">
      {/* Error icon avatar */}
      <div className="shrink-0 w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertCircle size={16} className="text-red-500" />
      </div>

      {/* Error content */}
      <div className="flex-1 min-w-0">
        <div className="inline-block max-w-[80%] rounded-lg p-3 bg-red-500/10 border border-red-500/20">
          {/* Error header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={14} className="text-red-500 shrink-0" />
              <span className="text-sm font-semibold text-red-500">{title}</span>
            </div>
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="p-0.5 hover:bg-red-500/20 rounded transition-colors cursor-pointer"
                title="Dismiss error"
                aria-label="Dismiss error"
              >
                <X size={12} className="text-red-500" />
              </button>
            )}
          </div>

          {/* Error message */}
          <div className="text-sm text-red-400 whitespace-pre-wrap mb-3">{message}</div>

          {/* Action buttons */}
          {onRetry && (
            <div className="flex items-center gap-2">
              <button
                onClick={onRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors cursor-pointer"
                aria-label="Retry"
              >
                <RefreshCw size={12} className={isRetrying ? 'animate-spin' : ''} />
                <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Timestamp */}
        <div className="flex items-center gap-2 mt-1 text-xs text-vscode opacity-50">
          <span title={timestamp.toLocaleString()}>{formatTimestamp(timestamp)}</span>
        </div>
      </div>
    </div>
  );
};
