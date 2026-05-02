/**
 * ValidationPanel Component
 * Panel displaying validation errors with click-to-navigate
 */

import React from 'react';
import type { ValidationPanelProps } from './SpecEditor.types';

/**
 * ValidationPanel - Display validation errors
 */
export const ValidationPanel: React.FC<ValidationPanelProps> = ({ errors, onErrorClick }) => {
  const getSeverityIcon = (severity: string) => {
    switch (severity) {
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
      case 'info':
        return (
          <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'border-red-500/30 bg-red-500/10';
      case 'warning':
        return 'border-yellow-500/30 bg-yellow-500/10';
      case 'info':
        return 'border-blue-500/30 bg-blue-500/10';
      default:
        return 'border-vscode-border bg-vscode-bg';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'ears':
        return 'EARS';
      case 'incose':
        return 'INCOSE';
      case 'markdown':
        return 'Markdown';
      case 'syntax':
        return 'Syntax';
      default:
        return 'Unknown';
    }
  };

  return (
    <div className="border-t border-vscode-border bg-vscode-bg max-h-48 overflow-y-auto">
      <div className="px-6 py-2 border-b border-vscode-border">
        <h3 className="text-sm font-semibold text-vscode-fg">
          Validation Issues ({errors.length})
        </h3>
      </div>

      <div className="divide-y divide-vscode-border">
        {errors.map((error, index) => (
          <button
            key={index}
            onClick={() => onErrorClick(error)}
            className={`w-full text-left px-6 py-3 hover:bg-vscode-list-hover-bg transition-colors border-l-2 ${getSeverityColor(error.severity)}`}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className="flex-shrink-0 mt-0.5">{getSeverityIcon(error.severity)}</div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-vscode-fg-muted">
                    Line {error.line}:{error.column}
                  </span>
                  <span className="text-xs px-2 py-0.5 bg-vscode-button-bg text-vscode-button-fg rounded">
                    {getTypeLabel(error.type)}
                  </span>
                </div>
                <p className="text-sm text-vscode-fg">{error.message}</p>
              </div>

              {/* Navigate icon */}
              <div className="flex-shrink-0">
                <svg
                  className="w-4 h-4 text-vscode-fg-muted"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
