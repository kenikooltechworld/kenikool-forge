/**
 * RequirementExtractionUI Component
 * Displays extracted requirements from codebase analysis
 */

import { CheckCircle2, FileText, GitCommit, MessageSquare, Zap } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import { RequirementExtractionUIProps } from './RequirementExtractionUI.types';

export class RequirementExtractionUI extends React.Component<RequirementExtractionUIProps> {
  private _getSourceIcon = (source: string): React.ReactNode => {
    switch (source) {
      case 'comment':
        return <MessageSquare className="w-4 h-4" />;
      case 'commit':
        return <GitCommit className="w-4 h-4" />;
      case 'test':
        return <FileText className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  private _getSourceLabel = (source: string): string => {
    switch (source) {
      case 'comment':
        return 'Code Comment';
      case 'commit':
        return 'Commit Message';
      case 'test':
        return 'Test File';
      default:
        return 'Unknown';
    }
  };

  private _getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      default:
        return 'bg-vscode-background-secondary text-vscode-foreground-secondary';
    }
  };

  render(): React.ReactNode {
    const { specId, isLoading, requirements, onExtract, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">Extract Requirements</h2>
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
                <p className="text-vscode-foreground-secondary">Extracting requirements...</p>
              </div>
            </div>
          ) : requirements && requirements.length > 0 ? (
            <div className="space-y-2 p-4">
              {/* Summary */}
              <div className="mb-4 p-3 bg-vscode-background-secondary rounded border border-vscode-border">
                <p className="text-sm font-medium text-vscode-foreground">
                  Found {requirements.length} requirement{requirements.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Requirements List */}
              {requirements.map((req, idx) => (
                <div
                  key={idx}
                  className="p-3 border border-vscode-border rounded hover:bg-vscode-hover transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1 text-kf-primary">
                      {this._getSourceIcon(req.source)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-vscode-foreground truncate">
                        {req.title}
                      </h3>
                      <p className="text-xs text-vscode-foreground-secondary mt-1 line-clamp-2">
                        {req.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs px-2 py-1 bg-vscode-background rounded text-vscode-foreground-secondary">
                          {this._getSourceLabel(req.source)}
                        </span>
                        <span
                          className={`text-xs px-2 py-1 rounded border ${this._getPriorityColor(req.priority)}`}
                        >
                          {req.priority.charAt(0).toUpperCase() + req.priority.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No requirements extracted</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Click "Extract" to analyze your codebase for requirements
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border flex gap-2">
          <Button
            onClick={() => onExtract(specId)}
            disabled={isLoading}
            className="flex-1"
            variant="primary"
          >
            {isLoading ? 'Extracting...' : 'Extract Requirements'}
          </Button>
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
