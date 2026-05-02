/**
 * ProgressBar Component
 * Visual progress bar with percentage display
 */

import React from 'react';
import type { ProgressBarProps } from './ExecutionProgress.types';

/**
 * ProgressBar - Visual progress indicator
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max,
  label,
  showPercentage = false,
}) => {
  const percentage = max > 0 ? Math.round((value / max) * 100) : 0;

  return (
    <div className="w-full">
      {/* Label and percentage */}
      {(label || showPercentage) && (
        <div className="flex items-center justify-between mb-2 text-sm">
          {label && <span className="text-vscode-fg">{label}</span>}
          {showPercentage && <span className="text-vscode-fg-muted">{percentage}%</span>}
        </div>
      )}

      {/* Progress bar */}
      <div className="w-full h-2 bg-vscode-button-bg rounded-full overflow-hidden">
        <div
          className="h-full bg-kf-primary transition-all duration-300 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
