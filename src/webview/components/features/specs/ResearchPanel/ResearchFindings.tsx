/**
 * Research Findings Component
 * Displays research findings with expandable details
 * Implements FR2: Research-First Capability
 */

import { AlertCircle, ChevronDown, ChevronRight, Lightbulb } from 'lucide-react';
import React from 'react';
import type { Knowledge, Source } from '../../../../core/intelligent-spec-system-v2/types';

interface ResearchFindingsProps {
  findings: Knowledge[];
  sources: Source[];
  confidence: number;
  gaps: string[];
  expandedFindings: Set<string>;
  onToggleExpanded: (findingId: string) => void;
}

/**
 * ResearchFindings - Displays research findings with source citations
 */
export const ResearchFindings: React.FC<ResearchFindingsProps> = ({
  findings,
  sources,
  confidence,
  gaps,
  expandedFindings,
  onToggleExpanded,
}) => {
  const getSourceForFinding = (findingId: string): Source | undefined => {
    // In a real implementation, findings would have source references
    return sources[0];
  };

  const getKnowledgeTypeColor = (type: string): string => {
    switch (type) {
      case 'best-practice':
        return 'bg-blue-900 text-blue-200';
      case 'design-pattern':
        return 'bg-purple-900 text-purple-200';
      case 'anti-pattern':
        return 'bg-red-900 text-red-200';
      case 'code-example':
        return 'bg-green-900 text-green-200';
      case 'documentation':
        return 'bg-yellow-900 text-yellow-200';
      case 'learned-pattern':
        return 'bg-indigo-900 text-indigo-200';
      case 'research-finding':
        return 'bg-cyan-900 text-cyan-200';
      case 'technology-trend':
        return 'bg-orange-900 text-orange-200';
      default:
        return 'bg-vscode-hover text-vscode-fg';
    }
  };

  return (
    <div className="p-4 space-y-3">
      {findings.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-vscode-secondary">
          <AlertCircle className="w-5 h-5 mr-2" />
          No findings available
        </div>
      ) : (
        <>
          {/* Confidence Summary */}
          <div className="bg-vscode-hover rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Overall Confidence</span>
              <span className="text-sm text-vscode-secondary">{Math.round(confidence * 100)}%</span>
            </div>
            <div className="w-full bg-vscode-border rounded-full h-2">
              <div
                className="bg-kf-primary h-2 rounded-full transition-all"
                style={{ width: `${confidence * 100}%` }}
              />
            </div>
          </div>

          {/* Findings List */}
          {findings.map(finding => {
            const isExpanded = expandedFindings.has(finding.id);
            const source = getSourceForFinding(finding.id);

            return (
              <div
                key={finding.id}
                className="bg-vscode-hover rounded-lg overflow-hidden hover:bg-vscode-hover-bright transition-colors"
              >
                {/* Finding Header */}
                <button
                  onClick={() => onToggleExpanded(finding.id)}
                  className="w-full px-4 py-3 flex items-start gap-3 text-left"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-kf-primary mt-1 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-vscode-secondary mt-1 shrink-0" />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Lightbulb className="w-4 h-4 text-yellow-500 shrink-0" />
                      <span
                        className={`text-xs px-2 py-1 rounded ${getKnowledgeTypeColor(finding.type)}`}
                      >
                        {finding.type.replace('-', ' ')}
                      </span>
                      <span className="text-xs text-vscode-secondary">
                        Confidence: {Math.round(finding.confidence * 100)}%
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate">
                      {finding.content.substring(0, 100)}
                    </p>
                  </div>
                </button>

                {/* Finding Details */}
                {isExpanded && (
                  <div className="px-4 py-3 border-t border-vscode-border bg-vscode-bg space-y-3">
                    {/* Content */}
                    <div>
                      <h4 className="text-xs font-semibold text-vscode-secondary mb-1">Content</h4>
                      <p className="text-sm text-vscode-fg">{finding.content}</p>
                    </div>

                    {/* Tags */}
                    {finding.tags.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-vscode-secondary mb-1">Tags</h4>
                        <div className="flex flex-wrap gap-1">
                          {finding.tags.map(tag => (
                            <span
                              key={tag}
                              className="text-xs bg-vscode-hover px-2 py-1 rounded text-vscode-secondary"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Source */}
                    {source && (
                      <div>
                        <h4 className="text-xs font-semibold text-vscode-secondary mb-1">Source</h4>
                        <div className="text-xs space-y-1">
                          <p className="font-medium truncate">{source.title}</p>
                          <p className="text-vscode-secondary truncate">{source.url}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-vscode-secondary">
                              Credibility: {Math.round(source.credibilityScore * 100)}%
                            </span>
                            {source.isOfficial && (
                              <span className="bg-green-900 text-green-200 px-2 py-0.5 rounded">
                                Official
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="text-xs text-vscode-secondary">
                      <p>Created: {new Date(finding.createdAt).toLocaleDateString()}</p>
                      <p>Accessed: {finding.accessCount} times</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Knowledge Gaps */}
          {gaps.length > 0 && (
            <div className="mt-4 pt-4 border-t border-vscode-border">
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                Knowledge Gaps
              </h3>
              <div className="space-y-2">
                {gaps.map((gap, index) => (
                  <div
                    key={index}
                    className="text-sm text-vscode-secondary bg-vscode-bg p-2 rounded"
                  >
                    • {gap}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
