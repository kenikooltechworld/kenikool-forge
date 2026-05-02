/**
 * Research Progress Component
 * Displays research progress with animated indicators
 * Implements FR2: Research-First Capability
 */

import { BookOpen, CheckCircle2, Loader, TrendingUp, Zap } from 'lucide-react';
import React from 'react';
import type { ResearchProgressProps } from './ResearchPanel.types';

/**
 * ResearchProgress - Shows research progress with phase indicators
 */
export const ResearchProgress: React.FC<ResearchProgressProps> = ({ status, progress, phase }) => {
  const phaseSteps = [
    { id: 'initializing', label: 'Initializing', icon: Loader },
    { id: 'searching', label: 'Searching', icon: BookOpen },
    { id: 'analyzing', label: 'Analyzing', icon: TrendingUp },
    { id: 'synthesizing', label: 'Synthesizing', icon: Zap },
    { id: 'complete', label: 'Complete', icon: CheckCircle2 },
  ];

  const currentPhaseIndex = phaseSteps.findIndex(step => step.id === phase);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-8">
      {/* Phase Indicator */}
      <div className="w-full max-w-md">
        <div className="flex justify-between mb-4">
          {phaseSteps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentPhaseIndex;
            const isComplete = index < currentPhaseIndex;

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all ${
                    isActive
                      ? 'bg-kf-primary text-white animate-pulse'
                      : isComplete
                        ? 'bg-green-600 text-white'
                        : 'bg-vscode-hover text-vscode-secondary'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs text-center text-vscode-secondary">{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-vscode-border rounded-full h-2">
          <div
            className="bg-kf-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Status Message */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Loader className="w-5 h-5 text-kf-primary animate-spin" />
          <p className="text-lg font-medium">{status}</p>
        </div>
        <p className="text-sm text-vscode-secondary">{Math.round(progress)}% complete</p>
      </div>

      {/* Phase Details */}
      <div className="bg-vscode-hover rounded-lg p-4 w-full max-w-md text-sm">
        <p className="text-vscode-secondary">
          {phase === 'initializing' && 'Preparing research queries and checking knowledge base...'}
          {phase === 'searching' &&
            'Searching web for best practices, documentation, and code examples...'}
          {phase === 'analyzing' && 'Analyzing sources and extracting key information...'}
          {phase === 'synthesizing' && 'Synthesizing findings and storing in knowledge base...'}
          {phase === 'complete' && 'Research complete! Review findings in the panel.'}
        </p>
      </div>
    </div>
  );
};
