/**
 * DecisionJustification Component
 * Displays the final decision with detailed justification
 *
 * Implements FR10: Webview UI Components
 * Follows Kenikool Forge steering: TailwindCSS v4, accessibility compliance
 */

import React from 'react';
import type { DecisionJustificationProps } from './DeliberationViewer.types';

/**
 * DecisionJustification - Displays final decision with justification
 *
 * Shows:
 * - Decision status (approved/blocked)
 * - Selected approach details
 * - Full reasoning explanation
 * - Confidence level
 * - Block reason if applicable
 */
export const DecisionJustification: React.FC<DecisionJustificationProps> = ({
  decision,
  reasoning,
  wasBlocked,
  blockReason,
  confidence,
}) => {
  return (
    <div className="p-6 space-y-6">
      {/* Decision Status Banner */}
      {wasBlocked ? (
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
          <div className="flex gap-4">
            <div className="text-4xl">[BLOCKED]</div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-red-900 mb-2">Decision Blocked</h2>
              <p className="text-red-700 mb-3">
                {blockReason ||
                  'The deliberation process identified unacceptable risks or constraint violations.'}
              </p>
              <p className="text-sm text-red-600">
                Please review the risks and mitigations tabs to understand the blocking factors.
              </p>
            </div>
          </div>
        </div>
      ) : decision ? (
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6">
          <div className="flex gap-4">
            <div className="text-4xl">[CHECK]</div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-green-900 mb-2">Decision Approved</h2>
              <p className="text-green-700 mb-3">
                The deliberation process has selected the best approach based on comprehensive
                analysis.
              </p>
              <div className="flex gap-4 text-sm">
                <div>
                  <span className="text-green-600 font-medium">Confidence:</span>
                  <span className="ml-2 text-green-900 font-bold">
                    {(confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
          <div className="flex gap-4">
            <div className="text-4xl">⏳</div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-yellow-900 mb-2">Decision Pending</h2>
              <p className="text-yellow-700">
                The deliberation process is still analyzing approaches and risks.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Selected Approach Details */}
      {decision && (
        <div className="bg-vscode-button-bg rounded-lg p-6 border border-vscode-border">
          <h2 className="text-lg font-semibold text-vscode-fg mb-4">Selected Approach</h2>

          <div className="space-y-4">
            {/* Approach Name and Description */}
            <div>
              <h3 className="text-base font-bold text-kf-primary mb-2">{decision.name}</h3>
              <p className="text-sm text-vscode-fg-muted">{decision.description}</p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <MetricCard label="Feasibility" value={decision.feasibility} max={10} />
              <MetricCard label="Quality" value={decision.quality} max={10} />
              <MetricCard label="Risk" value={decision.risk} max={10} inverted />
            </div>

            {/* Time Estimate */}
            <div className="bg-vscode-bg rounded p-3">
              <p className="text-xs text-vscode-fg-muted mb-1">Estimated Implementation Time</p>
              <p className="text-sm font-medium text-vscode-fg">{decision.timeEstimate}</p>
            </div>

            {/* Key Advantages */}
            {decision.pros.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-green-600 mb-2">Key Advantages</p>
                <ul className="space-y-1">
                  {decision.pros.slice(0, 3).map((pro, i) => (
                    <li key={i} className="text-sm text-vscode-fg-muted flex gap-2">
                      <span className="text-green-600">[CHECK]</span>
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Important Considerations */}
            {decision.cons.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-orange-600 mb-2">
                  Important Considerations
                </p>
                <ul className="space-y-1">
                  {decision.cons.slice(0, 3).map((con, i) => (
                    <li key={i} className="text-sm text-vscode-fg-muted flex gap-2">
                      <span className="text-orange-600">⚠</span>
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Reasoning */}
      <div className="bg-vscode-button-bg rounded-lg p-6 border border-vscode-border">
        <h2 className="text-lg font-semibold text-vscode-fg mb-4">Detailed Reasoning</h2>
        <div className="bg-vscode-bg rounded p-4 border border-vscode-border">
          <div className="prose prose-invert max-w-none text-sm">
            <pre className="text-vscode-fg-muted whitespace-pre-wrap wrap-break-word font-mono text-xs">
              {reasoning}
            </pre>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      {decision && !wasBlocked && (
        <div className="bg-vscode-button-bg rounded-lg p-6 border border-vscode-border">
          <h2 className="text-lg font-semibold text-vscode-fg mb-4">Next Steps</h2>
          <ol className="space-y-3">
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-kf-primary text-white flex items-center justify-center text-sm font-bold">
                1
              </span>
              <div>
                <p className="text-sm font-medium text-vscode-fg">Review the selected approach</p>
                <p className="text-xs text-vscode-fg-muted mt-1">
                  Ensure the approach aligns with your project requirements and constraints
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-kf-primary text-white flex items-center justify-center text-sm font-bold">
                2
              </span>
              <div>
                <p className="text-sm font-medium text-vscode-fg">Address identified risks</p>
                <p className="text-xs text-vscode-fg-muted mt-1">
                  Implement the suggested mitigations to reduce risk exposure
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-kf-primary text-white flex items-center justify-center text-sm font-bold">
                3
              </span>
              <div>
                <p className="text-sm font-medium text-vscode-fg">Begin implementation</p>
                <p className="text-xs text-vscode-fg-muted mt-1">
                  Start implementing the approach with the estimated timeline in mind
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-kf-primary text-white flex items-center justify-center text-sm font-bold">
                4
              </span>
              <div>
                <p className="text-sm font-medium text-vscode-fg">Monitor and adjust</p>
                <p className="text-xs text-vscode-fg-muted mt-1">
                  Track progress and adjust the approach if new constraints or risks emerge
                </p>
              </div>
            </li>
          </ol>
        </div>
      )}

      {/* Confidence Explanation */}
      <div className="bg-vscode-button-bg rounded-lg p-6 border border-vscode-border">
        <h2 className="text-lg font-semibold text-vscode-fg mb-3">Confidence Level</h2>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-vscode-fg-muted">Overall Confidence</span>
              <span className="text-2xl font-bold text-kf-primary">
                {(confidence * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-3 bg-vscode-border rounded-full overflow-hidden">
              <div
                className="h-full bg-kf-primary transition-all"
                style={{ width: `${confidence * 100}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-vscode-fg-muted mt-3">
            {confidence >= 0.8
              ? 'High confidence in this decision based on comprehensive analysis and risk assessment.'
              : confidence >= 0.6
                ? 'Moderate confidence in this decision. Consider reviewing alternatives if concerns arise.'
                : 'Lower confidence in this decision. Additional analysis or expert review is recommended.'}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * MetricCard - Reusable metric display component
 */
interface MetricCardProps {
  label: string;
  value: number;
  max: number;
  inverted?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, max, inverted = false }) => {
  const percentage = (value / max) * 100;
  const displayValue = inverted ? max - value : value;
  const color =
    percentage > 66 ? 'text-green-600' : percentage > 33 ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="bg-vscode-bg rounded p-3 text-center">
      <p className="text-xs text-vscode-fg-muted mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{displayValue.toFixed(1)}</p>
      <p className="text-xs text-vscode-fg-muted mt-1">/ {max}</p>
    </div>
  );
};

export default DecisionJustification;
