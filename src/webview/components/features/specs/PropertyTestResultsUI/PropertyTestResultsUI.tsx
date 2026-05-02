/**
 * PropertyTestResultsUI Component
 * Displays comprehensive property test results and summary statistics
 */

import { BarChart3, CheckCircle2, XCircle } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import {
  PropertyTestResultsUIProps,
  PropertyTestSummary,
  TestSummary,
} from './PropertyTestResultsUI.types';

export class PropertyTestResultsUI extends React.Component<PropertyTestResultsUIProps> {
  private _renderSummaryStats = (summary: TestSummary): React.ReactNode => {
    const passColor = summary.overallPassRate >= 90 ? 'text-green-500' : 'text-yellow-500';

    return (
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Overall Pass Rate
          </p>
          <p className={`text-2xl font-bold mt-1 ${passColor}`}>
            {summary.overallPassRate.toFixed(1)}%
          </p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Tests Passed
          </p>
          <p className="text-2xl font-bold mt-1 text-green-500">{summary.passedTests}</p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Tests Failed
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${summary.failedTests > 0 ? 'text-red-500' : 'text-green-500'}`}
          >
            {summary.failedTests}
          </p>
        </div>
        <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
          <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
            Total Iterations
          </p>
          <p className="text-2xl font-bold mt-1 text-vscode-foreground">
            {summary.totalIterations.toLocaleString()}
          </p>
        </div>
      </div>
    );
  };

  private _renderTestResult = (result: PropertyTestSummary): React.ReactNode => {
    const statusIcon = result.passed ? (
      <CheckCircle2 className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );

    return (
      <div
        key={result.propertyId}
        className="p-3 border border-vscode-border rounded hover:bg-vscode-hover transition-colors"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1">
            {statusIcon}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-vscode-foreground truncate">
                {result.name}
              </h3>
              <p className="text-xs text-vscode-foreground-secondary">
                {result.iterations} iterations
              </p>
            </div>
          </div>
          <div className="text-right">
            <p
              className={`text-sm font-semibold ${result.passed ? 'text-green-500' : 'text-red-500'}`}
            >
              {result.passRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
    );
  };

  render(): React.ReactNode {
    const { specId, summary, testResults, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">Test Results Summary</h2>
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
          {summary && testResults ? (
            <div className="p-4 space-y-4">
              {/* Summary Stats */}
              {this._renderSummaryStats(summary)}

              {/* Key Metrics */}
              <div className="p-3 bg-vscode-background-secondary rounded border border-vscode-border">
                <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide mb-2">
                  Key Metrics
                </p>
                <div className="space-y-1 text-sm text-vscode-foreground">
                  <div className="flex justify-between">
                    <span>Total Properties:</span>
                    <span className="font-semibold">{summary.totalTests}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Counterexamples Found:</span>
                    <span className="font-semibold text-orange-500">
                      {summary.counterexamplesFound}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Success Rate:</span>
                    <span className="font-semibold text-green-500">
                      {summary.overallPassRate.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Individual Results */}
              <div>
                <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide mb-2">
                  Individual Property Results
                </p>
                <div className="space-y-2">
                  {testResults.map((result, idx) => (
                    <div key={idx}>{this._renderTestResult(result)}</div>
                  ))}
                </div>
              </div>

              {/* Recommendations */}
              {summary.failedTests > 0 && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded">
                  <p className="text-xs font-semibold text-red-500 uppercase tracking-wide mb-1">
                    ⚠ Issues Detected
                  </p>
                  <p className="text-sm text-vscode-foreground">
                    {summary.failedTests} propert{summary.failedTests !== 1 ? 'ies' : 'y'} failed
                    validation. Review counterexamples and fix the implementation.
                  </p>
                </div>
              )}

              {summary.failedTests === 0 && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded">
                  <p className="text-xs font-semibold text-green-500 uppercase tracking-wide mb-1">
                    [CHECK] All Tests Passed
                  </p>
                  <p className="text-sm text-vscode-foreground">
                    All {summary.totalTests} properties passed validation across{' '}
                    {summary.totalIterations.toLocaleString()} iterations.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No test results available</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Run property tests to see results
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border">
          <Button onClick={onClose} variant="secondary" className="w-full">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
