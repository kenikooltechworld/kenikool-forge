/**
 * PatternSuggestionUI Component
 * Displays suggested design patterns based on codebase analysis
 */

import { ChevronDown, ChevronUp, Lightbulb, Zap } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import { PatternSuggestionUIProps } from './PatternSuggestionUI.types';

export class PatternSuggestionUI extends React.Component<PatternSuggestionUIProps> {
  private _expandedPatterns: Set<string> = new Set();

  constructor(props: PatternSuggestionUIProps) {
    super(props);
    this.state = {
      expandedPatterns: new Set(),
    };
  }

  private _togglePattern = (patternName: string): void => {
    const expanded = new Set(this._expandedPatterns);
    if (expanded.has(patternName)) {
      expanded.delete(patternName);
    } else {
      expanded.add(patternName);
    }
    this._expandedPatterns = expanded;
    this.forceUpdate();
  };

  render(): React.ReactNode {
    const { specId, isLoading, patterns, onSuggest, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">Design Patterns</h2>
          </div>
          <button
            onClick={onClose}
            className="text-vscode-foreground-secondary hover:text-vscode-foreground transition-colors"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="inline-block animate-spin mb-3">
                  <Zap className="w-6 h-6 text-kf-primary" />
                </div>
                <p className="text-vscode-foreground-secondary">Analyzing patterns...</p>
              </div>
            </div>
          ) : patterns && patterns.length > 0 ? (
            <div className="space-y-2 p-4">
              {/* Summary */}
              <div className="mb-4 p-3 bg-vscode-background-secondary rounded border border-vscode-border">
                <p className="text-sm font-medium text-vscode-foreground">
                  Suggested {patterns.length} design pattern{patterns.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Patterns List */}
              {patterns.map((pattern, idx) => {
                const isExpanded = this._expandedPatterns.has(pattern.name);
                return (
                  <div key={idx} className="border border-vscode-border rounded overflow-hidden">
                    <button
                      onClick={() => this._togglePattern(pattern.name)}
                      className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
                    >
                      <div className="flex items-center gap-2 flex-1 text-left">
                        <Lightbulb className="w-4 h-4 text-kf-primary shrink-0" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-vscode-foreground truncate">
                            {pattern.name}
                          </h3>
                          <p className="text-xs text-vscode-foreground-secondary truncate">
                            {pattern.description}
                          </p>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-vscode-foreground shrink-0 ml-2" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-vscode-foreground shrink-0 ml-2" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-4 py-3 bg-vscode-background-secondary border-t border-vscode-border space-y-3">
                        {/* Rationale */}
                        <div>
                          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                            Rationale
                          </p>
                          <p className="text-sm text-vscode-foreground mt-1">{pattern.rationale}</p>
                        </div>

                        {/* Examples */}
                        {pattern.examples.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                              Examples
                            </p>
                            <ul className="mt-2 space-y-1">
                              {pattern.examples.map((example, exIdx) => (
                                <li
                                  key={exIdx}
                                  className="text-sm text-vscode-foreground flex items-start gap-2"
                                >
                                  <span className="text-kf-primary flex-shrink-0 mt-0.5">•</span>
                                  <span>{example}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Compatibility */}
                        {pattern.compatibility.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                              Compatible With
                            </p>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {pattern.compatibility.map((compat, cIdx) => (
                                <span
                                  key={cIdx}
                                  className="px-2 py-1 bg-kf-primary/10 text-kf-primary text-xs rounded border border-kf-primary/20"
                                >
                                  {compat}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Lightbulb className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No patterns suggested</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Click "Suggest" to analyze your codebase for design patterns
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border flex gap-2">
          <Button
            onClick={() => onSuggest(specId)}
            disabled={isLoading}
            className="flex-1"
            variant="primary"
          >
            {isLoading ? 'Analyzing...' : 'Suggest Patterns'}
          </Button>
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
