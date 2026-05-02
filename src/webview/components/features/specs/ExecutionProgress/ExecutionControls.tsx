/**
 * ExecutionControls Component
 * Pause, Resume, Stop buttons for execution control
 */

import React from 'react';
import type { ExecutionControlsProps } from './ExecutionProgress.types';

/**
 * ExecutionControls - Control buttons for execution
 */
export const ExecutionControls: React.FC<ExecutionControlsProps> = ({
  status,
  onPause,
  onResume,
  onStop,
  disabled = false,
}) => {
  const isRunning = status === 'running';
  const isPaused = status === 'paused';
  const isCompleted = status === 'completed' || status === 'failed' || status === 'stopped';

  return (
    <div className="flex items-center gap-2">
      {/* Pause button */}
      {isRunning && (
        <button
          onClick={onPause}
          disabled={disabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-yellow-500 hover:bg-yellow-600 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span>Pause</span>
        </button>
      )}

      {/* Resume button */}
      {isPaused && (
        <button
          onClick={onResume}
          disabled={disabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-green-500 hover:bg-green-600 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
              clipRule="evenodd"
            />
          </svg>
          <span>Resume</span>
        </button>
      )}

      {/* Stop button */}
      {!isCompleted && (
        <button
          onClick={onStop}
          disabled={disabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-red-500 hover:bg-red-600 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z"
              clipRule="evenodd"
            />
          </svg>
          <span>Stop</span>
        </button>
      )}

      {/* Status indicator */}
      <div className="ml-4 text-sm text-vscode-fg-muted">
        {isRunning && 'Execution in progress...'}
        {isPaused && 'Execution paused'}
        {isCompleted && `Execution ${status}`}
      </div>
    </div>
  );
};
