/**
 * SpecCard Component
 * Individual spec card with status, info, and actions
 */

import React, { useState } from 'react';
import type { SpecCardProps } from './SpecDashboard.types';

/**
 * SpecCard - Individual spec card
 */
export const SpecCard: React.FC<SpecCardProps> = ({
  spec,
  onOpen,
  onExecute,
  onDelete,
  onDuplicate,
}) => {
  const [showActions, setShowActions] = useState(false);

  /**
   * Get status badge color
   */
  const getStatusColor = () => {
    switch (spec.status) {
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'in-progress':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'draft':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  /**
   * Get workflow type icon
   */
  const getWorkflowIcon = () => {
    switch (spec.workflowType) {
      case 'requirements-first':
        return '📋';
      case 'design-first':
        return '🎨';
      case 'bugfix':
        return '🐛';
      default:
        return '📄';
    }
  };

  /**
   * Format date
   */
  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div
      className="relative group bg-vscode-bg border border-vscode-border rounded-lg p-4 hover:border-kf-primary transition-colors cursor-pointer"
      onClick={() => onOpen(spec.id)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{getWorkflowIcon()}</span>
          <div>
            <h3 className="text-base font-semibold text-vscode-fg">{spec.featureName}</h3>
            <p className="text-xs text-vscode-fg-muted">{spec.workflowType}</p>
          </div>
        </div>

        {/* Status badge */}
        <span className={`px-2 py-1 text-xs font-medium rounded-md border ${getStatusColor()}`}>
          {spec.status}
        </span>
      </div>

      {/* Current phase */}
      <div className="mb-3">
        <div className="flex items-center gap-2 text-sm text-vscode-fg-muted">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <span>Phase: {spec.currentPhase}</span>
        </div>
      </div>

      {/* Progress bar (if available) */}
      {spec.progress && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-vscode-fg-muted mb-1">
            <span>Progress</span>
            <span>
              {spec.progress.completed}/{spec.progress.total} tasks
            </span>
          </div>
          <div className="w-full h-2 bg-vscode-input-bg rounded-full overflow-hidden">
            <div
              className="h-full bg-kf-primary transition-all duration-300"
              style={{ width: `${spec.progress.percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Dates */}
      <div className="flex items-center justify-between text-xs text-vscode-fg-muted mb-3">
        <div className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>Created {formatDate(spec.createdAt)}</span>
        </div>
        <div className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          <span>Updated {formatDate(spec.updatedAt)}</span>
        </div>
      </div>

      {/* Actions (shown on hover) */}
      {showActions && (
        <div
          className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3 bg-vscode-bg border-t border-vscode-border rounded-b-lg"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => onOpen(spec.id)}
            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs bg-kf-primary hover:bg-kf-primary-hover text-white rounded-md transition-colors"
            title="Open spec"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            <span>Open</span>
          </button>

          <button
            onClick={() => onExecute(spec.id)}
            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg rounded-md transition-colors"
            title="Execute tasks"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>Execute</span>
          </button>

          <button
            onClick={() => onDuplicate(spec.id)}
            className="px-2 py-1.5 text-xs bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg rounded-md transition-colors"
            title="Duplicate spec"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>

          <button
            onClick={() => onDelete(spec.id)}
            className="px-2 py-1.5 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-md transition-colors"
            title="Delete spec"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};
