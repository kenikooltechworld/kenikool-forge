/**
 * CodebaseAnalysisUI Component
 * Displays codebase analysis results including architecture, technology stack, and patterns
 */

import { ChevronDown, ChevronUp, Code2, Layers, Package, Zap } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import { CodebaseAnalysis, CodebaseAnalysisUIProps } from './CodebaseAnalysisUI.types';

export class CodebaseAnalysisUI extends React.Component<CodebaseAnalysisUIProps> {
  private _expandedSections: Set<string> = new Set();

  constructor(props: CodebaseAnalysisUIProps) {
    super(props);
    this.state = {
      expandedSections: new Set(['architecture', 'technology']),
    };
  }

  private _toggleSection = (section: string): void => {
    const expanded = new Set(this._expandedSections);
    if (expanded.has(section)) {
      expanded.delete(section);
    } else {
      expanded.add(section);
    }
    this._expandedSections = expanded;
    this.forceUpdate();
  };

  private _renderArchitecture = (analysis: CodebaseAnalysis): React.ReactNode => {
    const { architecture } = analysis;
    const isExpanded = this._expandedSections.has('architecture');

    return (
      <div key="architecture" className="border-b border-vscode-border last:border-b-0">
        <button
          onClick={() => this._toggleSection('architecture')}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
        >
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-kf-primary" />
            <span className="font-medium text-vscode-foreground">Architecture</span>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-vscode-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-vscode-foreground" />
          )}
        </button>
        {isExpanded && (
          <div className="px-4 py-3 bg-vscode-background-secondary space-y-2">
            <div>
              <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                Type
              </p>
              <p className="text-sm text-vscode-foreground mt-1">{architecture.type}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                Description
              </p>
              <p className="text-sm text-vscode-foreground mt-1">{architecture.description}</p>
            </div>
            {architecture.layers.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                  Layers
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {architecture.layers.map((layer, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-kf-primary/10 text-kf-primary text-xs rounded border border-kf-primary/20"
                    >
                      {layer}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  private _renderTechnologyStack = (analysis: CodebaseAnalysis): React.ReactNode => {
    const { technologyStack } = analysis;
    const isExpanded = this._expandedSections.has('technology');

    return (
      <div key="technology" className="border-b border-vscode-border last:border-b-0">
        <button
          onClick={() => this._toggleSection('technology')}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
        >
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-kf-primary" />
            <span className="font-medium text-vscode-foreground">Technology Stack</span>
            <span className="ml-auto text-xs text-vscode-foreground-secondary">
              {technologyStack.length} technologies
            </span>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-vscode-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-vscode-foreground" />
          )}
        </button>
        {isExpanded && (
          <div className="px-4 py-3 bg-vscode-background-secondary space-y-2">
            {technologyStack.map((tech, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-vscode-foreground">{tech.name}</p>
                  <p className="text-xs text-vscode-foreground-secondary">{tech.category}</p>
                </div>
                {tech.version && (
                  <span className="text-xs bg-vscode-background px-2 py-1 rounded text-vscode-foreground-secondary">
                    {tech.version}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  private _renderCodePatterns = (analysis: CodebaseAnalysis): React.ReactNode => {
    const { codePatterns } = analysis;
    const isExpanded = this._expandedSections.has('patterns');

    return (
      <div key="patterns" className="border-b border-vscode-border last:border-b-0">
        <button
          onClick={() => this._toggleSection('patterns')}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
        >
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-kf-primary" />
            <span className="font-medium text-vscode-foreground">Code Patterns</span>
            <span className="ml-auto text-xs text-vscode-foreground-secondary">
              {codePatterns.length} patterns
            </span>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-vscode-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-vscode-foreground" />
          )}
        </button>
        {isExpanded && (
          <div className="px-4 py-3 bg-vscode-background-secondary space-y-2">
            {codePatterns.map((pattern, idx) => (
              <div key={idx} className="border-l-2 border-kf-primary/30 pl-3 py-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-vscode-foreground">{pattern.name}</p>
                  <span className="text-xs bg-kf-primary/10 text-kf-primary px-2 py-1 rounded">
                    {pattern.count}x
                  </span>
                </div>
                <p className="text-xs text-vscode-foreground-secondary mt-1">
                  {pattern.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  render(): React.ReactNode {
    const { specId, isLoading, analysis, onAnalyze, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">Codebase Analysis</h2>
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
                <p className="text-vscode-foreground-secondary">Analyzing codebase...</p>
              </div>
            </div>
          ) : analysis ? (
            <div className="divide-y divide-vscode-border">
              {/* Summary */}
              <div className="px-4 py-3 bg-vscode-background-secondary">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                      Total Files
                    </p>
                    <p className="text-2xl font-bold text-vscode-foreground mt-1">
                      {analysis.fileCount}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                      Analyzed
                    </p>
                    <p className="text-sm text-vscode-foreground-secondary mt-1">
                      {new Date(analysis.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Sections */}
              {this._renderArchitecture(analysis)}
              {this._renderTechnologyStack(analysis)}
              {this._renderCodePatterns(analysis)}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Code2 className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No analysis available</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Click "Analyze" to scan your codebase
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border flex gap-2">
          <Button
            onClick={() => onAnalyze(specId)}
            disabled={isLoading}
            className="flex-1"
            variant="primary"
          >
            {isLoading ? 'Analyzing...' : 'Analyze Codebase'}
          </Button>
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
