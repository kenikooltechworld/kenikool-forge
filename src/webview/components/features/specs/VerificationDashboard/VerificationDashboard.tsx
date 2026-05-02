import { Issue, VerificationLayer } from '@/core/intelligent-spec-system-v2/types';
import { AlertCircle, CheckCircle, ChevronDown, Lightbulb, XCircle } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  IssueDetailsProps,
  QualityScoreDisplayProps,
  RecommendationsProps,
  VerificationDashboardProps,
  VerificationLayerCardProps,
  VerificationSummaryProps,
} from './VerificationDashboard.types';

/**
 * QualityScoreDisplay - Shows quality score with visual indicator
 */
const QualityScoreDisplay: React.FC<QualityScoreDisplayProps> = React.memo(
  ({ score, maxScore, label }) => {
    const percentage = (score / maxScore) * 100;
    const color =
      percentage >= 80 ? 'text-green-600' : percentage >= 60 ? 'text-yellow-600' : 'text-red-600';
    const bgColor =
      percentage >= 80 ? 'bg-green-100' : percentage >= 60 ? 'bg-yellow-100' : 'bg-red-100';

    return (
      <div className={`p-3 rounded-lg border ${bgColor}`}>
        <p className="text-xs font-semibold text-gray-700 mb-2">{label}</p>
        <div className="flex items-end justify-between">
          <div>
            <p className={`text-2xl font-bold ${color}`}>{score}</p>
            <p className="text-xs text-gray-600">of {maxScore}</p>
          </div>
          <div className="text-right">
            <p className={`text-lg font-bold ${color}`}>{percentage.toFixed(0)}%</p>
          </div>
        </div>
      </div>
    );
  }
);

QualityScoreDisplay.displayName = 'QualityScoreDisplay';

/**
 * VerificationLayerCard - Individual verification layer with expandable issues
 */
const VerificationLayerCard: React.FC<VerificationLayerCardProps> = React.memo(
  ({ layer, result, isExpanded, onToggle }) => {
    const statusIcon =
      result.passed === true ? (
        <CheckCircle className="w-5 h-5 text-green-600" />
      ) : result.passed === false ? (
        <XCircle className="w-5 h-5 text-red-600" />
      ) : (
        <AlertCircle className="w-5 h-5 text-yellow-600" />
      );

    const statusText =
      result.passed === true ? 'Passed' : result.passed === false ? 'Failed' : 'Warning';
    const statusColor =
      result.passed === true
        ? 'bg-green-50 border-green-200'
        : result.passed === false
          ? 'bg-red-50 border-red-200'
          : 'bg-yellow-50 border-yellow-200';

    return (
      <div className={`border rounded-lg overflow-hidden ${statusColor}`}>
        <button
          onClick={onToggle}
          className="w-full p-4 flex items-center justify-between hover:opacity-80 transition-opacity"
          aria-expanded={isExpanded}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {statusIcon}
            <div className="text-left flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 capitalize">{layer}</h3>
              <p className="text-xs text-gray-600">{statusText}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xs font-semibold text-gray-700">
              {result.issues.length} issue{result.issues.length !== 1 ? 's' : ''}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {isExpanded && result.issues.length > 0 && (
          <div className="px-4 py-3 border-t border-current border-opacity-20 space-y-2">
            {result.issues.map((issue, idx) => (
              <div key={idx} className="p-2 bg-white rounded border border-gray-200 text-sm">
                <p className="font-medium text-gray-900">{issue.title}</p>
                <p className="text-xs text-gray-600 mt-1">{issue.description}</p>
                {issue.severity && (
                  <p className="text-xs font-semibold mt-1 capitalize">
                    Severity: <span className="text-red-600">{issue.severity}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);

VerificationLayerCard.displayName = 'VerificationLayerCard';

/**
 * IssueDetails - Detailed view of a specific issue
 */
const IssueDetails: React.FC<IssueDetailsProps> = React.memo(({ issue, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold text-gray-900 text-lg">{issue.title}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <p className="text-sm text-gray-700">{issue.description}</p>

        {issue.severity && (
          <div className="p-3 bg-red-50 border border-red-200 rounded">
            <p className="text-xs font-semibold text-red-700 capitalize">
              Severity: {issue.severity}
            </p>
          </div>
        )}

        {issue.suggestion && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="text-xs font-semibold text-blue-700 mb-1">Suggestion</p>
            <p className="text-sm text-blue-900">{issue.suggestion}</p>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
});

IssueDetails.displayName = 'IssueDetails';

/**
 * Recommendations - Shows improvement recommendations
 */
const Recommendations: React.FC<RecommendationsProps> = React.memo(({ recommendations }) => {
  if (recommendations.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">No recommendations at this time</div>
    );
  }

  return (
    <div className="space-y-2">
      {recommendations.map((rec, idx) => (
        <div key={idx} className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex gap-3">
          <Lightbulb className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-900">{rec}</p>
        </div>
      ))}
    </div>
  );
});

Recommendations.displayName = 'Recommendations';

/**
 * VerificationSummary - Overall verification summary
 */
const VerificationSummary: React.FC<VerificationSummaryProps> = React.memo(
  ({ totalIssues, passedLayers, totalLayers, overallScore }) => {
    const passPercentage = (passedLayers / totalLayers) * 100;

    return (
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
          <p className="text-xs font-semibold text-gray-700 mb-1">Layers Passed</p>
          <p className="text-2xl font-bold text-blue-600">
            {passedLayers}/{totalLayers}
          </p>
          <p className="text-xs text-gray-600 mt-1">{passPercentage.toFixed(0)}% complete</p>
        </div>

        <div className="p-3 bg-gradient-to-br from-red-50 to-orange-50 border border-red-200 rounded-lg">
          <p className="text-xs font-semibold text-gray-700 mb-1">Issues Found</p>
          <p
            className={`text-2xl font-bold ${totalIssues > 0 ? 'text-red-600' : 'text-green-600'}`}
          >
            {totalIssues}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {totalIssues === 0 ? 'No issues' : `${totalIssues} to resolve`}
          </p>
        </div>

        <div className="col-span-2 p-3 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg">
          <p className="text-xs font-semibold text-gray-700 mb-2">Overall Quality Score</p>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold text-purple-600">{overallScore.toFixed(1)}</p>
              <p className="text-xs text-gray-600">out of 100</p>
            </div>
            <div className="w-24 h-24 rounded-full border-4 border-purple-200 flex items-center justify-center">
              <p className="text-lg font-bold text-purple-600">{overallScore.toFixed(0)}%</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

VerificationSummary.displayName = 'VerificationSummary';

/**
 * VerificationDashboard - Main component showing all verification layers
 */
export const VerificationDashboard: React.FC<VerificationDashboardProps> = React.memo(
  ({ report, onIssueSelect, isLoading = false }) => {
    const [expandedLayers, setExpandedLayers] = useState<Set<VerificationLayer>>(
      new Set([VerificationLayer.IMPLEMENTATION])
    );
    const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

    const toggleLayer = useCallback((layer: VerificationLayer) => {
      setExpandedLayers(prev => {
        const next = new Set(prev);
        if (next.has(layer)) {
          next.delete(layer);
        } else {
          next.add(layer);
        }
        return next;
      });
    }, []);

    const allIssues = useMemo(() => {
      const issues: Issue[] = [];
      report.layers.forEach(layer => {
        issues.push(...layer.issues);
      });
      return issues;
    }, [report.layers]);

    const passedLayers = useMemo(
      () => report.layers.filter(layer => layer.passed === true).length,
      [report.layers]
    );

    const overallScore = useMemo(() => {
      const passedCount = passedLayers;
      const totalCount = report.layers.length;
      const baseScore = (passedCount / totalCount) * 100;
      const issueDeduction = Math.min(allIssues.length * 5, 30);
      return Math.max(0, baseScore - issueDeduction);
    }, [passedLayers, report.layers.length, allIssues.length]);

    const recommendations = useMemo(() => {
      const recs: string[] = [];

      if (allIssues.length > 0) {
        recs.push(`Fix ${allIssues.length} identified issue${allIssues.length !== 1 ? 's' : ''}`);
      }

      const failedLayers = report.layers.filter(l => l.passed === false);
      if (failedLayers.length > 0) {
        recs.push(
          `Review and fix ${failedLayers.length} failed verification layer${failedLayers.length !== 1 ? 's' : ''}`
        );
      }

      if (overallScore < 70) {
        recs.push('Consider a comprehensive review of the implementation');
      }

      if (recs.length === 0) {
        recs.push('All verification checks passed successfully!');
      }

      return recs;
    }, [allIssues, report.layers, overallScore]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <CheckCircle className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Verifying implementation...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6 h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Verification Dashboard</h2>
        </div>

        {/* Summary */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Summary</h3>
          <VerificationSummary
            totalIssues={allIssues.length}
            passedLayers={passedLayers}
            totalLayers={report.layers.length}
            overallScore={overallScore}
          />
        </div>

        {/* Verification Layers */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Verification Layers</h3>
          <div className="space-y-2">
            {report.layers.map(layer => (
              <VerificationLayerCard
                key={layer.layer}
                layer={layer.layer}
                result={layer}
                isExpanded={expandedLayers.has(layer.layer)}
                onToggle={() => toggleLayer(layer.layer)}
              />
            ))}
          </div>
        </div>

        {/* Recommendations */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm flex items-center gap-2">
            <Lightbulb className="w-4 h-4" />
            Recommendations
          </h3>
          <Recommendations recommendations={recommendations} />
        </div>

        {/* Issue Details Modal */}
        {selectedIssue && (
          <IssueDetails issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
        )}
      </div>
    );
  }
);

VerificationDashboard.displayName = 'VerificationDashboard';
