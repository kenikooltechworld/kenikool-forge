/**
 * Streaming Controls Component
 * Provides cancel/stop button during AI streaming
 * Matches Kiro's streaming control functionality
 */

import { Square } from 'lucide-react';
import React from 'react';

export interface StreamingControlsProps {
  isStreaming: boolean;
  onCancel: () => void;
  className?: string;
}

export const StreamingControls: React.FC<StreamingControlsProps> = ({
  isStreaming,
  onCancel,
  className = '',
}) => {
  if (!isStreaming) return null;

  return (
    <div
      className={`fixed bottom-24 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 ${className}`}
    >
      <button
        onClick={onCancel}
        className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg shadow-lg transition-all hover:shadow-xl active:scale-95"
        aria-label="Stop streaming"
      >
        <Square className="w-4 h-4 fill-current" />
        <span className="text-sm font-medium">Stop Generating</span>
      </button>
    </div>
  );
};
