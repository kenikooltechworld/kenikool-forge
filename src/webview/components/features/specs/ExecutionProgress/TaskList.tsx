/**
 * TaskList Component
 * List of tasks with status indicators
 */

import React from 'react';
import type { TaskListProps, TaskProgress } from './ExecutionProgress.types';

/**
 * TaskList - Display list of tasks with status
 */
export const TaskList: React.FC<TaskListProps> = ({ tasks, currentTaskId, onTaskClick }) => {
  /**
   * Get status icon
   */
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'in_progress':
        return (
          <div className="w-5 h-5 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
        );
      case 'failed':
        return (
          <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'queued':
        return (
          <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'skipped':
        return (
          <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5 text-vscode-fg-muted" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12z"
              clipRule="evenodd"
            />
          </svg>
        );
    }
  };

  /**
   * Get status color
   */
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'border-green-500/30 bg-green-500/10';
      case 'in_progress':
        return 'border-blue-500/30 bg-blue-500/10';
      case 'failed':
        return 'border-red-500/30 bg-red-500/10';
      case 'queued':
        return 'border-yellow-500/30 bg-yellow-500/10';
      case 'skipped':
        return 'border-gray-500/30 bg-gray-500/10';
      default:
        return 'border-vscode-border bg-vscode-bg';
    }
  };

  /**
   * Render task item
   */
  const renderTask = (task: TaskProgress, level: number = 0) => {
    const isCurrentTask = task.id === currentTaskId;

    return (
      <div key={task.id}>
        <button
          onClick={() => onTaskClick?.(task)}
          className={`w-full text-left px-6 py-3 hover:bg-vscode-list-hover-bg transition-colors border-l-2 ${
            isCurrentTask ? 'border-blue-500 bg-blue-500/10' : getStatusColor(task.status)
          }`}
          style={{ paddingLeft: `${1.5 + level * 1.5}rem` }}
        >
          <div className="flex items-start gap-3">
            {/* Status icon */}
            <div className="flex-shrink-0 mt-0.5">{getStatusIcon(task.status)}</div>

            {/* Task info */}
            <div className="flex-1 min-w-0">
              <div className="text-sm text-vscode-fg mb-1">{task.description}</div>

              {/* Duration */}
              {task.duration && (
                <div className="text-xs text-vscode-fg-muted">
                  Duration: {Math.round(task.duration / 1000)}s
                </div>
              )}

              {/* Error message */}
              {task.error && (
                <div className="text-xs text-red-400 mt-1 p-2 bg-red-500/10 rounded">
                  {task.error}
                </div>
              )}
            </div>

            {/* Task ID */}
            <div className="flex-shrink-0 text-xs text-vscode-fg-muted">{task.id}</div>
          </div>
        </button>

        {/* Subtasks */}
        {task.subtasks && task.subtasks.length > 0 && (
          <div>{task.subtasks.map(subtask => renderTask(subtask, level + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="divide-y divide-vscode-border">
      {tasks.length === 0 ? (
        <div className="px-6 py-12 text-center text-vscode-fg-muted">No tasks to display</div>
      ) : (
        tasks.map(task => renderTask(task))
      )}
    </div>
  );
};
