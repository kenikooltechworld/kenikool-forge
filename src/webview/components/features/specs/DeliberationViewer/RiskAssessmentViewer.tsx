/**
 * RiskAssessmentViewer Component
 * Displays identified risks and mitigation strategies
 *
 * Implements FR10: Webview UI Components
 * Follows Kenikool Forge steering: TailwindCSS v4, accessibility compliance
 */

import React, { useMemo } from 'react';
import type { Mitigation, Risk } from '../../../../core/intelligent-spec-system-v2/types';
import type { RiskAssessmentViewerProps, RiskSeverity } from './DeliberationViewer.types';

/**
 * RiskAssessmentViewer - Displays risks and mitigations
 *
 * Shows:
 * - Risk identification with probability and impact scores
 * - Risk categorization (technical, security, performance, etc.)
 * - Mitigation strategies with effectiveness ratings
 * - Decision blocking status
 */
export const RiskAssessmentViewer: React.FC<RiskAssessmentViewerProps> = ({
  risks,
  mitigations,
  wasBlocked,
  blockReason,
}) => {
  // Categorize risks by severity
  const risksByCategory = useMemo(() => {
    const categories: Record<string, Risk[]> = {
      technical: [],
      security: [],
      performance: [],
      integration: [],
      business: [],
    };

    risks.forEach(risk => {
      if (categories[risk.category]) {
        categories[risk.category].push(risk);
      }
    });

    return categories;
  }, [risks]);

  // Sort risks by score (highest first)
  const sortedRisks = useMemo(() => {
    return [...risks].sort((a, b) => b.score - a.score);
  }, [risks]);

  // Get mitigations for a specific risk
  const getMitigationsForRisk = (riskId: string): Mitigation[] => {
    return mitigations.filter(m => m.riskId === riskId);
  };

  // Determine risk severity based on score
  const getRiskSeverity = (score: number): RiskSeverity => {
    if (score >= 7) return 'critical';
    if (score >= 5) return 'high';
    if (score >= 3) return 'medium';
    return 'low';
  };

  // Get color for severity
  const getSeverityColor = (severity: RiskSeverity): string => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Decision Status */}
      {wasBlocked && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex gap-3">
            <div className="text-2xl">[BLOCKED]</div>
            <div>
              <h2 className="font-semibold text-red-900">Decision Blocked</h2>
              <p className="text-sm text-red-700 mt-1">
                {blockReason || 'Unacceptable risks detected'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Risk Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
          <p className="text-sm text-vscode-fg-muted mb-1">Total Risks</p>
          <p className="text-2xl font-bold text-vscode-fg">{risks.length}</p>
        </div>
        <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
          <p className="text-sm text-vscode-fg-muted mb-1">High Risk</p>
          <p className="text-2xl font-bold text-orange-600">
            {risks.filter(r => r.score >= 5).length}
          </p>
        </div>
        <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
          <p className="text-sm text-vscode-fg-muted mb-1">Mitigations</p>
          <p className="text-2xl font-bold text-vscode-fg">{mitigations.length}</p>
        </div>
      </div>

      {/* Risks by Category */}
      {sortedRisks.length > 0 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-vscode-fg">Identified Risks</h2>

          {sortedRisks.map(risk => {
            const severity = getRiskSeverity(risk.score);
            const riskMitigations = getMitigationsForRisk(risk.id);

            return (
              <div
                key={risk.id}
                className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border hover:border-kf-primary transition-colors"
              >
                {/* Risk Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(severity)}`}
                      >
                        {severity.toUpperCase()}
                      </span>
                      <span className="text-xs text-vscode-fg-muted capitalize">
                        {risk.category}
                      </span>
                    </div>
                    <h3 className="font-semibold text-vscode-fg">{risk.description}</h3>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-kf-primary">{risk.score.toFixed(1)}</p>
                    <p className="text-xs text-vscode-fg-muted">Risk Score</p>
                  </div>
                </div>

                {/* Risk Metrics */}
                <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                  <div>
                    <p className="text-vscode-fg-muted">Probability</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-2 bg-vscode-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-kf-primary"
                          style={{ width: `${risk.probability * 100}%` }}
                        />
                      </div>
                      <span className="font-medium text-vscode-fg">
                        {(risk.probability * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-vscode-fg-muted">Impact</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-2 bg-vscode-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500"
                          style={{ width: `${(risk.impact / 10) * 100}%` }}
                        />
                      </div>
                      <span className="font-medium text-vscode-fg">{risk.impact}/10</span>
                    </div>
                  </div>
                </div>

                {/* Mitigations */}
                {riskMitigations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-vscode-border">
                    <p className="text-xs font-semibold text-vscode-fg-muted mb-2">Mitigations</p>
                    <div className="space-y-2">
                      {riskMitigations.map(mitigation => (
                        <div key={mitigation.riskId} className="text-sm bg-vscode-bg rounded p-2">
                          <p className="text-vscode-fg">{mitigation.description}</p>
                          <div className="flex gap-3 mt-1 text-xs text-vscode-fg-muted">
                            <span>Effort: {mitigation.effort}</span>
                            <span>
                              Effectiveness: {(mitigation.effectiveness * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border text-center">
          <p className="text-sm text-vscode-fg-muted">[CHECK] No significant risks identified</p>
        </div>
      )}

      {/* Risk Categories Summary */}
      {Object.entries(risksByCategory).some(([_, categoryRisks]) => categoryRisks.length > 0) && (
        <details className="bg-vscode-button-bg rounded-lg p-4 border border-vscode-border">
          <summary className="cursor-pointer font-semibold text-vscode-fg hover:text-kf-primary transition-colors">
            View by Category
          </summary>
          <div className="mt-4 space-y-3">
            {Object.entries(risksByCategory).map(
              ([category, categoryRisks]) =>
                categoryRisks.length > 0 && (
                  <div key={category}>
                    <p className="text-sm font-medium text-vscode-fg capitalize mb-2">{category}</p>
                    <ul className="space-y-1 ml-4">
                      {categoryRisks.map(risk => (
                        <li key={risk.id} className="text-sm text-vscode-fg-muted">
                          • {risk.description} (Score: {risk.score.toFixed(1)})
                        </li>
                      ))}
                    </ul>
                  </div>
                )
            )}
          </div>
        </details>
      )}
    </div>
  );
};

export default RiskAssessmentViewer;
