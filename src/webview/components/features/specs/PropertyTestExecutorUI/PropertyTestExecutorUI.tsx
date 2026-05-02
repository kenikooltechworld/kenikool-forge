/**
 * PropertyTestExecutorUI Component
 * Displays property test execution results and coverage statistics
 */

import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Play, Zap } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import {
  CoverageStats,
  PropertyTestExecutorUIProps,
  PropertyTestResult,
} from './PropertyTestExecutorUI.types';

export class PropertyTestExecutorUI extends React.Component<PropertyTestExecutorUIProps> {
  private _expandedResults: Set<string> = new Set();
  private _iterations: number = 100;

  constructor(props: PropertyTestExecutorUIProps) {
    super(props);
    this.state = {
      expandedResults: new Set(),
    };
  }

  private _toggleResult = (propertyId: string): void => {
    const expanded = new Set(this._expandedResults);
    if (expanded.has(propertyId)) {
      expanded.delete(propertyId);
    } else {
      expanded.add(propertyId);
    }
    this._expandedResults = expanded;
    this.forceUpdate();
  };

  private _renderCoverageStats = (coverage: CoverageStats): React.ReactNode => {
    const passColor = coverage.passRate >= 90 ? 'text-green-500' : 'text-yellow-500';
    const failColor = coverage.failedTests > 0 ? 'text-red-500' : 'text-green-500';

    return (
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Pass Rate
          </p>
          <p className={`text-2xl font-bold mt-1 ${passColor}`}>{coverage.passRate.toFixed(1)}%</p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Results
          </p>
          <p className="text-sm text-vscode-foreground mt-1">
            <span className="text-green-500 font-semibold">{coverage.passedTests}</span>
            <span className="text-vscode-foreground-secondary"> / </span>
            <span className="text-vscode-foreground font-semibold">{coverage.totalTests}</span>
          </p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Failed
          </p>
          <p className={`text-2xl font-bold mt-1 ${failColor}`}>{coverage.failedTests}</p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Counterexamples
          </p>
          <p className="text-2xl font-bold mt-1 text-orange-500">{coverage.counterexamples}</p>
        </div>
      </div>
    );
  };

  private _renderResult = (result: PropertyTestResult): React.ReactNode => {
    const isExpanded = this._expandedResults.has(result.propertyId);
    const statusIcon = result.passed ? (
      <CheckCircle2 className="w-4 h-4 text-green-500" />
    ) : (
      <AlertCircle className="w-4 h-4 text-red-500" />
    );

    return (
      <div key={result.propertyId} className="border border-vscode-border rounded overflow-hidden">
        <button
          onClick={() => this._toggleResult(result.propertyId)}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
        >
          <div className="flex items-center gap-2 flex-1 text-left">
            {statusIcon}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-vscode-foreground truncate">
                {result.propertyId}
              </h3>
              <p className="text-xs text-vscode-foreground-secondary">
                {result.iterations} iterations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs px-2 py-1 rounded ${result.passed ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}
            >
              {result.passed ? 'PASSED' : 'FAILED'}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-vscode-foreground shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-vscode-foreground shrink-0" />
            )}
          </div>
        </button>

        {isExpanded && (
          <div className="px-4 py-3 bg-vscode-background-secondary border-t border-vscode-border space-y-3">
            {/* Timestamp */}
            <div>
              <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                Timestamp
              </p>
              <p className="text-sm text-vscode-foreground mt-1">
                {new Date(result.timestamp).toLocaleString()}
              </p>
            </div>

            {/* Counterexample */}
            {result.counterexample && (
              <div>
                <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                  Counterexample
                </p>
                <div className="mt-2 p-2 bg-vscode-background rounded border border-red-500/20">
                  <p className="text-xs text-vscode-foreground-secondary">
                    Found at iteration: {result.counterexample.iterationFound}
                  </p>
                  <p className="text-xs text-vscode-foreground mt-1">
                    Input: {JSON.stringify(result.counterexample.input)}
                  </p>
                  <p className="text-xs text-vscode-foreground mt-1">
                    Output: {result.counterexample.output}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  render(): React.ReactNode {
    const { specId, isLoading, results, coverage, onExecute, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <Play className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">Execute Property Tests</h2>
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
                <p className="text-vscode-foreground-secondary">Executing property tests...</p>
              </div>
            </div>
          ) : results && results.length > 0 && coverage ? (
            <div className="p-4 space-y-4">
              {/* Coverage Stats */}
              {this._renderCoverageStats(coverage)}

              {/* Results List */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                  Test Results
                </p>
                {results.map((result, idx) => (
                  <div key={idx}>{this._renderResult(result)}</div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Play className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No test results</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Click "Execute" to run property tests
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border flex gap-2">
          <Button
            onClick={() => onExecute(specId, 'property-tests.ts', this._iterations)}
            disabled={isLoading}
            className="flex-1"
            variant="primary"
          >
            {isLoading ? 'Executing...' : 'Execute Tests'}
          </Button>
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
