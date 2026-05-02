/**
 * ReasoningTraceViewer Component
 * Displays step-by-step reasoning trace from deliberation engine
 *
 * Implements FR10: Webview UI Components
 * Follows Kenikool Forge steering: TailwindCSS v4, accessibility compliance
 */

import React, { useMemo } from 'react';
import type { ReasoningTraceViewerProps } from './DeliberationViewer.types';

/**
 * ReasoningTraceViewer - Displays detailed reasoning trace
 *
 * Parses markdown reasoning output and displays as structured steps
 */
export const ReasoningTraceViewer: React.FC<ReasoningTraceViewerProps> = ({
  reasoning,
  confidence,
  thinkingDuration,
}) => {
  // Parse reasoning markdown into steps
  const steps = useMemo(() => {
    const lines = reasoning.split('\n');
    const parsedSteps: Array<{ step: number; title: string; content: string }> = [];
    let currentStep: { step: number; title: string; content: string } | null = null;

    for (const line of lines) {
      const stepMatch = line.match(/\*\*Step (\d+): (.+?)\*\*/);
      if (stepMatch) {
        if (currentStep) {
          parsedSteps.push(currentStep);
        }
        currentStep = {
          step: parseInt(stepMatch[1], 10),
          title: stepMatch[2],
          content: '',
        };
      } else if (currentStep && line.trim()) {
        currentStep.content += (currentStep.content ? '\n' : '') + line;
      }
    }

    if (currentStep) {
      parsedSteps.push(currentStep);
    }

    return parsedSteps;
  }, [reasoning]);

  const getStepIcon = (step: number): string => {
    const icons = ['🔍', '💡', '⚖️', '[WARNING]', '[CHECK]'];
    return icons[step - 1] || '•';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-vscode-fg">Reasoning Trace</h2>
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-vscode-fg-muted">Confidence:</span>
              <span className="ml-2 font-medium text-kf-primary">
                {(confidence * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span className="text-vscode-fg-muted">Duration:</span>
              <span className="ml-2 font-medium text-vscode-fg">{thinkingDuration}ms</span>
            </div>
          </div>
        </div>
        <p className="text-sm text-vscode-fg-muted">
          Step-by-step reasoning process from problem analysis to final decision
        </p>
      </div>

      {/* Steps Timeline */}
      <div className="space-y-4">
        {steps.length > 0 ? (
          steps.map((step, index) => (
            <div key={step.step} className="relative">
              {/* Timeline connector */}
              {index < steps.length - 1 && (
                <div className="absolute left-6 top-12 w-0.5 h-8 bg-vscode-border" />
              )}

              {/* Step card */}
              <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border hover:border-kf-primary transition-colors">
                <div className="flex gap-4">
                  {/* Step icon */}
                  <div className="shrink-0">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-kf-primary text-white font-bold text-lg">
                      {getStepIcon(step.step)}
                    </div>
                  </div>

                  {/* Step content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-vscode-fg mb-2">
                      Step {step.step}: {step.title}
                    </h3>
                    <p className="text-sm text-vscode-fg-muted whitespace-pre-wrap wrap-break-word">
                      {step.content}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border text-center">
            <p className="text-sm text-vscode-fg-muted">No reasoning steps available</p>
          </div>
        )}
      </div>

      {/* Full Reasoning */}
      <details className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
        <summary className="cursor-pointer font-semibold text-vscode-fg hover:text-kf-primary transition-colors">
          View Full Reasoning
        </summary>
        <div className="mt-4 p-3 bg-vscode-bg rounded border border-vscode-border">
          <pre className="text-xs text-vscode-fg-muted overflow-x-auto whitespace-pre-wrap wrap-break-word">
            {reasoning}
          </pre>
        </div>
      </details>
    </div>
  );
};

export default ReasoningTraceViewer;
