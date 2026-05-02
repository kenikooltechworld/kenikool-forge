import { Pattern } from '@/core/intelligent-spec-system-v2/types';
import { Award, Download, Filter, TrendingUp, Zap } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  LearningHistoryViewerProps,
  LearningMetricsProps,
  LearningRecord,
  PatternFilterProps,
  PatternRecommendationsProps,
  SuccessFailureFactorsProps,
} from './LearningHistoryViewer.types';

/**
 * LearningMetrics - Display overall learning statistics
 */
const LearningMetrics: React.FC<LearningMetricsProps> = React.memo(({ records }) => {
  const metrics = useMemo(() => {
    const totalPatterns = new Set(records.map(r => r.pattern.id)).size;
    const avgConfidence =
      records.length > 0
        ? ((records.reduce((sum, r) => sum + r.confidence, 0) / records.length) * 100).toFixed(1)
        : 0;
    const totalApplications = records.reduce((sum, r) => sum + r.applicationCount, 0);
    const avgSuccessRate =
      records.length > 0
        ? ((records.reduce((sum, r) => sum + r.successRate, 0) / records.length) * 100).toFixed(1)
        : 0;

    return {
      totalPatterns,
      avgConfidence,
      totalApplications,
      avgSuccessRate,
      totalRecords: records.length,
    };
  }, [records]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 bg-linear-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg">
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Total Patterns</p>
        <p className="text-2xl font-bold text-emerald-600">{metrics.totalPatterns}</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Avg Confidence</p>
        <p className="text-2xl font-bold text-teal-600">{metrics.avgConfidence}%</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Applications</p>
        <p className="text-2xl font-bold text-cyan-600">{metrics.totalApplications}</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Success Rate</p>
        <p className="text-2xl font-bold text-blue-600">{metrics.avgSuccessRate}%</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Records</p>
        <p className="text-2xl font-bold text-indigo-600">{metrics.totalRecords}</p>
      </div>
    </div>
  );
});

LearningMetrics.displayName = 'LearningMetrics';

/**
 * SuccessFailureFactors - Display factors contributing to success or failure
 */
const SuccessFailureFactors: React.FC<SuccessFailureFactorsProps> = React.memo(({ record }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Success Factors */}
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Success Factors
        </h4>
        <ul className="space-y-2">
          {record.successFactors.length > 0 ? (
            record.successFactors.map((factor, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-green-800">
                <span className="text-green-600 font-bold mt-0.5">[CHECK]</span>
                <span>{factor}</span>
              </li>
            ))
          ) : (
            <li className="text-sm text-gray-600">No success factors recorded</li>
          )}
        </ul>
      </div>

      {/* Failure Factors */}
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <h4 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Failure Factors
        </h4>
        <ul className="space-y-2">
          {record.failureFactors.length > 0 ? (
            record.failureFactors.map((factor, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-red-800">
                <span className="text-red-600 font-bold mt-0.5">✕</span>
                <span>{factor}</span>
              </li>
            ))
          ) : (
            <li className="text-sm text-gray-600">No failure factors recorded</li>
          )}
        </ul>
      </div>
    </div>
  );
});

SuccessFailureFactors.displayName = 'SuccessFailureFactors';

/**
 * PatternFilter - Filter learning records by pattern type
 */
const PatternFilter: React.FC<PatternFilterProps> = React.memo(
  ({ patterns, selectedPatternId, onPatternSelect }) => {
    return (
      <div className="p-4 bg-white border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filter by Pattern Type
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onPatternSelect(null)}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              selectedPatternId === null
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Patterns
          </button>
          {patterns.map(pattern => (
            <button
              key={pattern.id}
              onClick={() => onPatternSelect(pattern.id)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                selectedPatternId === pattern.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {pattern.name}
            </button>
          ))}
        </div>
      </div>
    );
  }
);

PatternFilter.displayName = 'PatternFilter';

/**
 * PatternRecommendations - Show recommended patterns based on learning history
 */
const PatternRecommendations: React.FC<PatternRecommendationsProps> = React.memo(
  ({ records, onPatternClick }) => {
    const recommendations = useMemo(() => {
      // Sort patterns by success rate and confidence
      const patternStats = new Map<string, { pattern: Pattern; score: number; count: number }>();

      records.forEach(record => {
        const key = record.pattern.id;
        const existing = patternStats.get(key);
        const score = record.successRate * record.confidence;

        if (existing) {
          existing.score += score;
          existing.count += 1;
        } else {
          patternStats.set(key, {
            pattern: record.pattern,
            score,
            count: 1,
          });
        }
      });

      return Array.from(patternStats.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    }, [records]);

    if (recommendations.length === 0) {
      return (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center">
          <p className="text-sm text-gray-600">No pattern recommendations available</p>
        </div>
      );
    }

    return (
      <div className="p-4 bg-white border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Award className="w-4 h-4" />
          Recommended Patterns
        </h3>
        <div className="space-y-3">
          {recommendations.map(({ pattern, score, count }) => (
            <button
              key={pattern.id}
              onClick={() => onPatternClick(pattern)}
              className="w-full text-left p-3 bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-semibold text-gray-900">{pattern.name}</h4>
                <span className="inline-block px-2 py-1 bg-blue-600 text-white rounded text-xs font-bold">
                  {(score * 100).toFixed(0)}%
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-2">{pattern.description}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>Applied {count} times</span>
                <span>Success Rate: {(pattern.successRate * 100).toFixed(0)}%</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }
);

PatternRecommendations.displayName = 'PatternRecommendations';

/**
 * LearningTimeline - Chronological view of learning events
 */
const LearningTimeline: React.FC<{
  records: LearningRecord[];
  onRecordClick: (record: LearningRecord) => void;
}> = React.memo(({ records, onRecordClick }) => {
  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
    [records]
  );

  const chartData = useMemo(() => {
    return sortedRecords.slice(0, 10).map(record => ({
      timestamp: new Date(record.timestamp).toLocaleDateString(),
      confidence: (record.confidence * 100).toFixed(0),
      successRate: (record.successRate * 100).toFixed(0),
    }));
  }, [sortedRecords]);

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4">Learning Timeline</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="timestamp" />
          <YAxis domain={[0, 100]} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="confidence"
            stroke="#3b82f6"
            name="Confidence %"
            dot={{ fill: '#3b82f6' }}
          />
          <Line
            type="monotone"
            dataKey="successRate"
            stroke="#10b981"
            name="Success Rate %"
            dot={{ fill: '#10b981' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

LearningTimeline.displayName = 'LearningTimeline';

/**
 * LearningHistoryViewer - Main component for viewing learning history and patterns
 */
export const LearningHistoryViewer: React.FC<LearningHistoryViewerProps> = React.memo(
  ({ learningHistory, onPatternClick, onExport }) => {
    const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
    const [selectedRecord, setSelectedRecord] = useState<LearningRecord | null>(null);

    // Get unique patterns
    const patterns = useMemo(() => {
      const patternMap = new Map<string, Pattern>();
      learningHistory.forEach(record => {
        if (!patternMap.has(record.pattern.id)) {
          patternMap.set(record.pattern.id, record.pattern);
        }
      });
      return Array.from(patternMap.values());
    }, [learningHistory]);

    // Filter records by selected pattern
    const filteredRecords = useMemo(() => {
      if (!selectedPatternId) return learningHistory;
      return learningHistory.filter(r => r.pattern.id === selectedPatternId);
    }, [learningHistory, selectedPatternId]);

    const handlePatternClick = useCallback(
      (pattern: Pattern) => {
        onPatternClick(pattern);
        setSelectedPatternId(pattern.id);
      },
      [onPatternClick]
    );

    const handleExport = useCallback(
      (format: 'md' | 'json') => {
        onExport(format);
      },
      [onExport]
    );

    return (
      <div className="space-y-4">
        {/* Header with controls */}
        <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
          <h2 className="text-lg font-bold text-gray-900">Learning History Viewer</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('json')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              onClick={() => handleExport('md')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export Markdown
            </button>
          </div>
        </div>

        {/* Learning metrics */}
        <LearningMetrics records={learningHistory} />

        {/* Pattern filter */}
        <PatternFilter
          patterns={patterns}
          selectedPatternId={selectedPatternId}
          onPatternSelect={setSelectedPatternId}
        />

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Learning timeline and recommendations */}
          <div className="lg:col-span-2 space-y-4">
            <LearningTimeline records={filteredRecords} onRecordClick={setSelectedRecord} />
          </div>

          {/* Pattern recommendations */}
          <div>
            <PatternRecommendations records={filteredRecords} onPatternClick={handlePatternClick} />
          </div>
        </div>

        {/* Pattern application statistics */}
        <div className="p-4 bg-white border border-gray-200 rounded-lg">
          <h3 className="font-semibold text-gray-900 mb-4">Pattern Application Statistics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={patterns.map(p => ({
                name: p.name.substring(0, 15),
                applications: learningHistory
                  .filter(r => r.pattern.id === p.id)
                  .reduce((sum, r) => sum + r.applicationCount, 0),
                successRate: (
                  (learningHistory
                    .filter(r => r.pattern.id === p.id)
                    .reduce((sum, r) => sum + r.successRate, 0) /
                    Math.max(1, learningHistory.filter(r => r.pattern.id === p.id).length)) *
                  100
                ).toFixed(0),
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="applications" fill="#3b82f6" name="Applications" />
              <Bar yAxisId="right" dataKey="successRate" fill="#10b981" name="Success Rate %" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Selected record details */}
        {selectedRecord && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-4">Learning Record Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Pattern</p>
                <p className="font-semibold text-gray-900">{selectedRecord.pattern.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Learned</p>
                <p className="font-semibold text-gray-900">
                  {new Date(selectedRecord.timestamp).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Confidence</p>
                <p className="font-semibold text-gray-900">
                  {(selectedRecord.confidence * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Success Rate</p>
                <p className="font-semibold text-gray-900">
                  {(selectedRecord.successRate * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Applications</p>
                <p className="font-semibold text-gray-900">{selectedRecord.applicationCount}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Context</p>
                <p className="font-semibold text-gray-900">{selectedRecord.context}</p>
              </div>
            </div>

            {/* Success and failure factors */}
            <SuccessFailureFactors record={selectedRecord} />
          </div>
        )}
      </div>
    );
  }
);

LearningHistoryViewer.displayName = 'LearningHistoryViewer';
