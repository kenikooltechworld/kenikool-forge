/**
 * ExecutionLog Component
 * Scrollable execution log viewer
 */

import React, { useEffect, useRef } from 'react';
import type { ExecutionLogProps } from './ExecutionProgress.types';

/**
 * ExecutionLog - Display execution log entries
 */
export const ExecutionLog: React.FC<ExecutionLogProps> = ({ logs, maxHeight = '100%' }) => {
  const logEndRef = useRef<HTMLDivElement>(null);

  /**
   * Auto-scroll to bottom when new logs arrive
   */
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  /**
   * Get log level icon
   */
  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'success':
        return (
          <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'error':
        return (
          <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
        );
    }
  };

  /**
   * Get log level color
   */
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'success':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      default:
        return 'text-vscode-fg';
    }
  };

  /**
   * Format timestamp
   */
  const formatTimestamp = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="p-4" style={{ maxHeight }}>
      {logs.length === 0 ? (
        <div className="text-center text-vscode-fg-muted py-12">No log entries yet</div>
      ) : (
        <div className="space-y-2 font-mono text-sm">
          {logs.map((log, index) => (
            <div
              key={index}
              className="flex items-start gap-3 p-2 hover:bg-vscode-list-hover-bg rounded"
            >
              {/* Icon */}
              <div className="flex-shrink-0 mt-0.5">{getLevelIcon(log.level)}</div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-vscode-fg-muted">
                    {formatTimestamp(log.timestamp)}
                  </span>
                  {log.taskId && (
                    <span className="text-xs px-2 py-0.5 bg-vscode-button-bg text-vscode-button-fg rounded">
                      {log.taskId}
                    </span>
                  )}
                </div>
                <div className={`${getLevelColor(log.level)}`}>{log.message}</div>
              </div>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      )}
    </div>
  );
};
