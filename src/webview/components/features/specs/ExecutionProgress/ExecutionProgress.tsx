/**
 * ExecutionProgress Component
 * Real-time display of spec task execution progress
 */

import React, { useEffect, useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import { ExecutionControls } from './ExecutionControls';
import { ExecutionLog } from './ExecutionLog';
import type { ExecutionProgressProps, ExecutionState } from './ExecutionProgress.types';
import { ProgressBar } from './ProgressBar';
import { TaskList } from './TaskList';

/**
 * ExecutionProgress - Main component for execution progress display
 *
 * Requirements: FR4.4 - Execution Progress UI
 */
export const ExecutionProgress: React.FC<ExecutionProgressProps> = ({ specId, onClose }) => {
  const [executionState, setExecutionState] = useState<ExecutionState>({
    specId,
    status: 'idle',
    currentTask: null,
    tasks: [],
    completedCount: 0,
    failedCount: 0,
    totalCount: 0,
    logs: [],
  });

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load execution progress
   */
  useEffect(() => {
    loadExecutionProgress();
  }, [specId]);

  /**
   * Load execution progress from backend
   */
  const loadExecutionProgress = () => {
    appInitializer.sendMessage({
      type: 'getExecutionProgress',
      payload: { specId },
    });
  };

  /**
   * Listen for execution progress updates
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'executionProgressUpdate') {
        if (message.payload.specId === specId) {
          setExecutionState(message.payload.state);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId]);

  /**
   * Handle pause execution
   */
  const handlePause = () => {
    appInitializer.sendMessage({
      type: 'pauseExecution',
      payload: { specId },
    });
  };

  /**
   * Handle resume execution
   */
  const handleResume = () => {
    appInitializer.sendMessage({
      type: 'resumeExecution',
      payload: { specId },
    });
  };

  /**
   * Handle stop execution
   */
  const handleStop = () => {
    if (confirm('Are you sure you want to stop execution? This cannot be undone.')) {
      appInitializer.sendMessage({
        type: 'stopExecution',
        payload: { specId },
      });
    }
  };

  /**
   * Calculate completion percentage
   */
  const completionPercentage =
    executionState.totalCount > 0
      ? Math.round((executionState.completedCount / executionState.totalCount) * 100)
      : 0;

  /**
   * Format estimated time remaining
   */
  const formatTimeRemaining = (seconds?: number) => {
    if (!seconds) return 'Calculating...';
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  /**
   * Get status color
   */
  const getStatusColor = () => {
    switch (executionState.status) {
      case 'running':
        return 'text-blue-400';
      case 'paused':
        return 'text-yellow-400';
      case 'completed':
        return 'text-green-400';
      case 'failed':
        return 'text-red-400';
      case 'stopped':
        return 'text-gray-400';
      default:
        return 'text-vscode-fg-muted';
    }
  };

  /**
   * Get status label
   */
  const getStatusLabel = () => {
    switch (executionState.status) {
      case 'running':
        return 'Running';
      case 'paused':
        return 'Paused';
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'stopped':
        return 'Stopped';
      default:
        return 'Idle';
    }
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg">Execution Progress</h1>
          <p className="text-sm text-vscode-fg-muted">Spec ID: {specId}</p>
        </div>

        <div className="flex items-center gap-4">
          {/* Status badge */}
          <div className={`flex items-center gap-2 ${getStatusColor()}`}>
            {executionState.status === 'running' && (
              <div className="w-2 h-2 rounded-full bg-current animate-pulse" />
            )}
            <span className="text-sm font-medium">{getStatusLabel()}</span>
          </div>

          {/* Close button */}
          {onClose && (
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Progress Overview */}
      <div className="px-6 py-4 border-b border-vscode-border">
        <div className="mb-4">
          <ProgressBar
            value={executionState.completedCount}
            max={executionState.totalCount}
            label={`${executionState.completedCount} of ${executionState.totalCount} tasks completed`}
            showPercentage
          />
        </div>

        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-vscode-fg-muted mb-1">Completed</div>
            <div className="text-lg font-semibold text-green-400">
              {executionState.completedCount}
            </div>
          </div>
          <div>
            <div className="text-vscode-fg-muted mb-1">Failed</div>
            <div className="text-lg font-semibold text-red-400">{executionState.failedCount}</div>
          </div>
          <div>
            <div className="text-vscode-fg-muted mb-1">Remaining</div>
            <div className="text-lg font-semibold text-vscode-fg">
              {executionState.totalCount -
                executionState.completedCount -
                executionState.failedCount}
            </div>
          </div>
          <div>
            <div className="text-vscode-fg-muted mb-1">Est. Time</div>
            <div className="text-lg font-semibold text-vscode-fg">
              {formatTimeRemaining(executionState.estimatedTimeRemaining)}
            </div>
          </div>
        </div>
      </div>

      {/* Current Task */}
      {executionState.currentTask && (
        <div className="px-6 py-4 border-b border-vscode-border bg-blue-500/10">
          <div className="text-sm text-vscode-fg-muted mb-1">Current Task</div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <div className="text-vscode-fg font-medium">
              {executionState.currentTask.description}
            </div>
          </div>
        </div>
      )}

      {/* Execution Controls */}
      <div className="px-6 py-3 border-b border-vscode-border">
        <ExecutionControls
          status={executionState.status}
          onPause={handlePause}
          onResume={handleResume}
          onStop={handleStop}
        />
      </div>

      {/* Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Task List */}
        <div className="w-1/2 border-r border-vscode-border overflow-y-auto">
          <div className="px-6 py-3 border-b border-vscode-border bg-vscode-bg sticky top-0">
            <h2 className="text-sm font-semibold text-vscode-fg">Tasks</h2>
          </div>
          <TaskList tasks={executionState.tasks} currentTaskId={executionState.currentTask?.id} />
        </div>

        {/* Execution Log */}
        <div className="w-1/2 overflow-y-auto">
          <div className="px-6 py-3 border-b border-vscode-border bg-vscode-bg sticky top-0">
            <h2 className="text-sm font-semibold text-vscode-fg">Execution Log</h2>
          </div>
          <ExecutionLog logs={executionState.logs} />
        </div>
      </div>
    </div>
  );
};
