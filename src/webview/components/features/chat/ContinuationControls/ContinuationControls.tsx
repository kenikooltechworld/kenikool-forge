/**
 * Continuation Controls Component
 *
 * Displays "Continue" button when summary is shown and autopilot mode toggle.
 * Handles user continuation requests and sends continuation messages to extension.
 *
 * Requirements: 6.1, 6.2, 10.4, 10.5
 */

import { Play, RotateCcw, Settings } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../../ui/Button/Button';

interface ContinuationControlsProps {
  isVisible?: boolean;
  canContinue?: boolean;
  isAutopilotEnabled?: boolean;
  isLoading?: boolean;
  checkpointId?: string;
  onContinue?: () => void;
  onToggleAutopilot?: (enabled: boolean) => void;
  className?: string;
}

export const ContinuationControls: React.FC<ContinuationControlsProps> = ({
  isVisible = false,
  canContinue = false,
  isAutopilotEnabled = false,
  isLoading = false,
  checkpointId,
  onContinue,
  onToggleAutopilot,
  className = '',
}) => {
  const [showSettings, setShowSettings] = useState(false);

  if (!isVisible) {
    return null;
  }

  const handleContinue = () => {
    if (onContinue && !isLoading) {
      onContinue();
    }
  };

  const handleAutopilotToggle = () => {
    if (onToggleAutopilot) {
      onToggleAutopilot(!isAutopilotEnabled);
    }
  };

  return (
    <div className={`p-3 rounded-lg border border-vscode-input bg-vscode-input/20 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <RotateCcw size={16} className="text-vscode opacity-70" />
          <h3 className="text-sm font-medium text-vscode">Continue Work</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={<Settings size={14} />}
          onClick={() => setShowSettings(!showSettings)}
          title="Continuation Settings"
        />
      </div>

      {/* Instructions */}
      <div className="mb-3">
        <p className="text-xs text-vscode opacity-70 mb-2">
          The context window has reached its limit. A checkpoint has been created to preserve your
          work.
        </p>
        {checkpointId && (
          <p className="text-xs text-vscode opacity-50 font-mono">
            Checkpoint: {checkpointId.substring(0, 8)}...
          </p>
        )}
      </div>

      {/* Main Controls */}
      <div className="flex items-center gap-2 mb-3">
        <Button
          variant="primary"
          size="md"
          icon={<Play size={14} />}
          onClick={handleContinue}
          disabled={!canContinue || isLoading}
          className="flex-1"
        >
          {isLoading ? 'Continuing...' : 'Continue Work'}
        </Button>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="pt-3 border-t border-vscode-input">
          <div className="space-y-3">
            {/* Autopilot Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-vscode">Autopilot Mode</label>
                <p className="text-xs text-vscode opacity-60">
                  Automatically continue when context limit is reached
                </p>
              </div>
              <button
                type="button"
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-vscode-focus ${
                  isAutopilotEnabled ? 'bg-blue-500' : 'bg-vscode-input'
                }`}
                onClick={handleAutopilotToggle}
                aria-label="Toggle autopilot mode"
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                    isAutopilotEnabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Autopilot Info */}
            {isAutopilotEnabled && (
              <div className="p-2 rounded bg-blue-500/10 border border-blue-500/30">
                <p className="text-xs text-blue-400">
                  ⚡ Autopilot enabled: Work will continue automatically when context limits are
                  reached.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="mt-3 pt-3 border-t border-vscode-input">
        <p className="text-xs text-vscode opacity-50">
          💡 Tip: All your progress, completed tasks, and context will be preserved when you
          continue.
        </p>
      </div>
    </div>
  );
};
