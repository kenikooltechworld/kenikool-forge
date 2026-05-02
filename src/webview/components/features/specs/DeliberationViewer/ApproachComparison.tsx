/**
 * ApproachComparison Component
 * Side-by-side comparison of selected and alternative approaches
 *
 * Implements FR10: Webview UI Components
 * Follows Kenikool Forge steering: TailwindCSS v4, accessibility compliance
 */

import React, { useMemo } from 'react';
import type { ApproachComparisonProps } from './DeliberationViewer.types';

/**
 * ApproachComparison - Displays side-by-side approach comparison
 *
 * Shows:
 * - Selected approach highlighted
 * - Alternative approaches for comparison
 * - Pros and cons for each approach
 * - Tradeoffs analysis
 * - Scoring breakdown
 */
export const ApproachComparison: React.FC<ApproachComparisonProps> = ({
  selectedApproach,
  alternatives,
  confidence,
}) => {
  // Combine selected and alternatives for display
  const allApproaches = useMemo(() => {
    return [selectedApproach, ...alternatives];
  }, [selectedApproach, alternatives]);

  // Calculate average scores for comparison
  const avgScores = useMemo(() => {
    const scores = allApproaches.map(a => ({
      feasibility: a.feasibility,
      risk: a.risk,
      quality: a.quality,
    }));

    return {
      feasibility: scores.reduce((sum, s) => sum + s.feasibility, 0) / scores.length,
      risk: scores.reduce((sum, s) => sum + s.risk, 0) / scores.length,
      quality: scores.reduce((sum, s) => sum + s.quality, 0) / scores.length,
    };
  }, [allApproaches]);

  return (
    <div className="p-6 space-y-6">
      {/* Comparison Header */}
      <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
        <h2 className="text-lg font-semibold text-vscode-fg mb-2">Approach Comparison</h2>
        <p className="text-sm text-vscode-fg-muted">
          {allApproaches.length} approach{allApproaches.length !== 1 ? 's' : ''} analyzed with{' '}
          {(confidence * 100).toFixed(0)}% confidence
        </p>
      </div>

      {/* Approaches Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {allApproaches.map((approach, index) => {
          const isSelected = index === 0;

          return (
            <div
              key={approach.id}
              className={`rounded-lg p-4 border-2 transition-all ${
                isSelected
                  ? 'border-kf-primary bg-vscode-button-bg shadow-lg'
                  : 'border-vscode-border bg-vscode-button-bg hover:border-kf-primary'
              }`}
            >
              {/* Header */}
              <div className="mb-4">
                {isSelected && (
                  <div className="inline-block px-2 py-1 bg-kf-primary text-white text-xs font-bold rounded mb-2">
                    [CHECK] SELECTED
                  </div>
                )}
                <h3 className="text-base font-semibold text-vscode-fg">{approach.name}</h3>
                <p className="text-sm text-vscode-fg-muted mt-1">{approach.description}</p>
              </div>

              {/* Scores */}
              <div className="space-y-2 mb-4 pb-4 border-b border-vscode-border">
                <ScoreBar label="Feasibility" value={approach.feasibility} max={10} />
                <ScoreBar label="Quality" value={approach.quality} max={10} />
                <ScoreBar label="Risk" value={approach.risk} max={10} inverted />
              </div>

              {/* Time Estimate */}
              <div className="mb-4 pb-4 border-b border-vscode-border">
                <p className="text-xs text-vscode-fg-muted mb-1">Time Estimate</p>
                <p className="text-sm font-medium text-vscode-fg">{approach.timeEstimate}</p>
              </div>

              {/* Pros */}
              {approach.pros.length > 0 && (
                <div className="mb-4 pb-4 border-b border-vscode-border">
                  <p className="text-xs font-semibold text-green-600 mb-2">[CHECK] Advantages</p>
                  <ul className="space-y-1">
                    {approach.pros.map((pro, i) => (
                      <li key={i} className="text-xs text-vscode-fg-muted">
                        • {pro}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Cons */}
              {approach.cons.length > 0 && (
                <div className="mb-4 pb-4 border-b border-vscode-border">
                  <p className="text-xs font-semibold text-orange-600 mb-2">✗ Disadvantages</p>
                  <ul className="space-y-1">
                    {approach.cons.map((con, i) => (
                      <li key={i} className="text-xs text-vscode-fg-muted">
                        • {con}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Assumptions */}
              {approach.assumptions.length > 0 && (
                <div className="mb-4 pb-4 border-b border-vscode-border">
                  <p className="text-xs font-semibold text-vscode-fg mb-2">Assumptions</p>
                  <ul className="space-y-1">
                    {approach.assumptions.map((assumption, i) => (
                      <li key={i} className="text-xs text-vscode-fg-muted">
                        • {assumption}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tradeoffs */}
              {approach.tradeoffs.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-vscode-fg mb-2">Tradeoffs</p>
                  <div className="space-y-2">
                    {approach.tradeoffs.map((tradeoff, i) => (
                      <div key={i} className="text-xs bg-vscode-bg rounded p-2">
                        <p className="text-vscode-fg">
                          <span className="text-green-600">Gain:</span> {tradeoff.gain}
                        </p>
                        <p className="text-vscode-fg-muted mt-1">
                          <span className="text-orange-600">Cost:</span> {tradeoff.cost}
                        </p>
                        <p className="text-vscode-fg-muted text-xs mt-1">
                          Severity: <span className="capitalize">{tradeoff.severity}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Comparison Summary */}
      <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
        <h3 className="text-base font-semibold text-vscode-fg mb-4">Average Scores</h3>
        <div className="space-y-3">
          <ScoreBar label="Feasibility" value={avgScores.feasibility} max={10} />
          <ScoreBar label="Quality" value={avgScores.quality} max={10} />
          <ScoreBar label="Risk" value={avgScores.risk} max={10} inverted />
        </div>
      </div>

      {/* Selection Rationale */}
      <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
        <h3 className="text-base font-semibold text-vscode-fg mb-2">Why This Approach?</h3>
        <p className="text-sm text-vscode-fg-muted">
          The selected approach "{selectedApproach.name}" was chosen based on the highest combined
          score across feasibility, quality, and risk factors. It provides the best balance of
          implementation practicality, solution quality, and acceptable risk levels.
        </p>
      </div>
    </div>
  );
};

/**
 * ScoreBar - Reusable score visualization component
 */
interface ScoreBarProps {
  label: string;
  value: number;
  max: number;
  inverted?: boolean;
}

const ScoreBar: React.FC<ScoreBarProps> = ({ label, value, max, inverted = false }) => {
  const percentage = (value / max) * 100;
  const displayValue = inverted ? max - value : value;

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-vscode-fg-muted">{label}</span>
        <span className="text-xs font-medium text-vscode-fg">
          {displayValue.toFixed(1)}/{max}
        </span>
      </div>
      <div className="w-full h-2 bg-vscode-border rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            inverted
              ? percentage > 66
                ? 'bg-green-500'
                : percentage > 33
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              : percentage > 66
                ? 'bg-green-500'
                : percentage > 33
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default ApproachComparison;
