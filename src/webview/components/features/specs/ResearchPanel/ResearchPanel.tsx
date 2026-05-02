import { Source } from '@/core/intelligent-spec-system-v2/types';
import { AlertCircle, CheckCircle, Database, ExternalLink, Search, TrendingUp } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActiveQueryProps,
  CacheStatsDisplayProps,
  ResearchFindingsProps,
  ResearchPanelProps,
  SourceCardProps,
} from './ResearchPanel.types';

/**
 * SourceCard - Individual source with credibility score
 */
const SourceCard: React.FC<SourceCardProps> = React.memo(
  ({ source, credibilityScore, onSourceClick }) => {
    const credibilityColor =
      credibilityScore >= 0.8
        ? 'text-green-600'
        : credibilityScore >= 0.6
          ? 'text-yellow-600'
          : 'text-orange-600';

    return (
      <button
        onClick={onSourceClick}
        className="w-full p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all text-left"
        aria-label={`Source: ${source.title}`}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-medium text-gray-900 text-sm truncate flex-1">{source.title}</h4>
            <div className="flex-shrink-0 flex items-center gap-1">
              <span className={`text-xs font-semibold ${credibilityColor}`}>
                {(credibilityScore * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <p className="text-xs text-gray-600 line-clamp-2">{source.summary}</p>

          <div className="flex items-center justify-between pt-2 border-t border-gray-200">
            <span className="text-xs text-gray-500">{source.domain}</span>
            <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
          </div>
        </div>
      </button>
    );
  }
);

SourceCard.displayName = 'SourceCard';

/**
 * ResearchFindings - Organized findings by category
 */
const ResearchFindings: React.FC<ResearchFindingsProps> = React.memo(
  ({ findings, totalSources }) => {
    if (findings.size === 0) {
      return <div className="p-4 text-center text-gray-500 text-sm">No findings available yet</div>;
    }

    return (
      <div className="space-y-3">
        {Array.from(findings.entries()).map(([category, items]) => (
          <div key={category} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <h4 className="font-semibold text-gray-900 text-sm mb-2 capitalize">{category}</h4>
            <ul className="space-y-1">
              {items.slice(0, 3).map((item, idx) => (
                <li key={idx} className="text-xs text-gray-700 flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
              {items.length > 3 && (
                <li className="text-xs text-gray-500 italic">+{items.length - 3} more findings</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    );
  }
);

ResearchFindings.displayName = 'ResearchFindings';

/**
 * ActiveQuery - Shows active research query with progress
 */
const ActiveQuery: React.FC<ActiveQueryProps> = React.memo(({ query, progress, status }) => {
  const statusConfig = {
    pending: { icon: AlertCircle, color: 'text-gray-500', bg: 'bg-gray-100' },
    searching: { icon: Search, color: 'text-blue-500', bg: 'bg-blue-100' },
    completed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100' },
    failed: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-100' },
  };

  const config = statusConfig[status];
  const IconComponent = config.icon;

  return (
    <div className="p-3 rounded-lg border border-gray-200 bg-white">
      <div className="flex items-start gap-2 mb-2">
        <IconComponent className={`w-4 h-4 ${config.color} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{query.query}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {status === 'completed' ? 'Completed' : status === 'failed' ? 'Failed' : 'In progress'}
          </p>
        </div>
      </div>

      {status !== 'completed' && status !== 'failed' && (
        <div className="w-full bg-gray-200 rounded-full h-1.5">
          <div
            className="h-1.5 rounded-full bg-blue-500 transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </div>
  );
});

ActiveQuery.displayName = 'ActiveQuery';

/**
 * CacheStatsDisplay - Shows cache statistics
 */
const CacheStatsDisplay: React.FC<CacheStatsDisplayProps> = React.memo(({ stats }) => {
  const storagePercent = Math.min((stats.storageUsed / (100 * 1024 * 1024)) * 100, 100);

  return (
    <div className="p-3 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">Cache Hit Rate</span>
          <span className="text-sm font-bold text-purple-600">
            {(stats.cacheHitRate * 100).toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">Cached Items</span>
          <span className="text-sm font-bold text-purple-600">{stats.totalCached}</span>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-gray-700">Storage Used</span>
            <span className="text-xs text-gray-600">
              {(stats.storageUsed / 1024 / 1024).toFixed(1)}MB
            </span>
          </div>
          <div className="w-full bg-gray-300 rounded-full h-1.5">
            <div
              className="h-1.5 rounded-full bg-purple-500 transition-all"
              style={{ width: `${storagePercent}%` }}
            />
          </div>
        </div>

        <p className="text-xs text-gray-600 pt-1 border-t border-purple-200">
          Last updated: {stats.lastUpdated.toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
});

CacheStatsDisplay.displayName = 'CacheStatsDisplay';

/**
 * ResearchPanel - Main component showing research queries, sources, and findings
 */
export const ResearchPanel: React.FC<ResearchPanelProps> = React.memo(
  ({ reports, activeQueries, cacheStats, onSourceClick, isLoading = false }) => {
    const [selectedReportId, setSelectedReportId] = useState<string | null>(reports[0]?.id || null);
    const [expandedSources, setExpandedSources] = useState<Set<string>>(new Set());

    const selectedReport = useMemo(
      () => reports.find(r => r.id === selectedReportId),
      [reports, selectedReportId]
    );

    const findingsByCategory = useMemo(() => {
      if (!selectedReport) return new Map<string, string[]>();

      const grouped = new Map<string, string[]>();
      selectedReport.findings.forEach(finding => {
        const category = finding.category || 'General';
        if (!grouped.has(category)) grouped.set(category, []);
        grouped.get(category)!.push(finding.description);
      });
      return grouped;
    }, [selectedReport]);

    const toggleSourceExpanded = useCallback((sourceId: string) => {
      setExpandedSources(prev => {
        const next = new Set(prev);
        if (next.has(sourceId)) {
          next.delete(sourceId);
        } else {
          next.add(sourceId);
        }
        return next;
      });
    }, []);

    const handleSourceClick = useCallback(
      (source: Source) => {
        toggleSourceExpanded(source.id);
        onSourceClick?.(source);
      },
      [toggleSourceExpanded, onSourceClick]
    );

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Search className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Conducting research...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4 h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Research Panel</h2>
        </div>

        {/* Active Queries */}
        {activeQueries.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Active Queries</h3>
            <div className="space-y-2">
              {activeQueries.map((query, idx) => (
                <ActiveQuery
                  key={query.id}
                  query={query}
                  progress={Math.random()}
                  status={idx % 3 === 0 ? 'completed' : idx % 3 === 1 ? 'searching' : 'pending'}
                />
              ))}
            </div>
          </div>
        )}

        {/* Cache Statistics */}
        {cacheStats && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm flex items-center gap-2">
              <Database className="w-4 h-4" />
              Cache Statistics
            </h3>
            <CacheStatsDisplay stats={cacheStats} />
          </div>
        )}

        {/* Research Reports */}
        {reports.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Research Reports</h3>
            <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
              {reports.map(report => (
                <button
                  key={report.id}
                  onClick={() => setSelectedReportId(report.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedReportId === report.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  aria-pressed={selectedReportId === report.id}
                >
                  {report.query.query.substring(0, 20)}...
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selected Report Details */}
        {selectedReport && (
          <div className="space-y-4">
            {/* Findings */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Findings
              </h3>
              <ResearchFindings
                findings={findingsByCategory}
                totalSources={selectedReport.sources.length}
              />
            </div>

            {/* Sources */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 text-sm">
                Sources ({selectedReport.sources.length})
              </h3>
              <div className="space-y-2">
                {selectedReport.sources.map(source => (
                  <SourceCard
                    key={source.id}
                    source={source}
                    credibilityScore={source.credibilityScore}
                    onSourceClick={() => handleSourceClick(source)}
                  />
                ))}
              </div>
            </div>

            {/* Report Metadata */}
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-600">
              <p>
                <span className="font-semibold">Completed:</span>{' '}
                {selectedReport.completedAt?.toLocaleString() || 'In progress'}
              </p>
              <p className="mt-1">
                <span className="font-semibold">Confidence:</span>{' '}
                {(selectedReport.confidence * 100).toFixed(0)}%
              </p>
            </div>
          </div>
        )}

        {reports.length === 0 && (
          <div className="p-4 text-center text-gray-500 text-sm">No research reports available</div>
        )}
      </div>
    );
  }
);

ResearchPanel.displayName = 'ResearchPanel';
