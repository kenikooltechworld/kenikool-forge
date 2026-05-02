import { BarChart3, PieChart as PieChartIcon, TrendingUp, Zap } from 'lucide-react';
import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AgentPerformanceChartProps,
  LearningEffectivenessProps,
  MetricCardProps,
  QualityAnalyticsDashboardProps,
  QualityScoreTrendProps,
  SuccessRateVisualizationProps,
  TrendAnalysisProps,
} from './QualityAnalyticsDashboard.types';

/**
 * MetricCard - Individual metric display
 */
const MetricCard: React.FC<MetricCardProps> = React.memo(
  ({ label, value, unit, trend, color = 'blue' }) => {
    const colorConfig = {
      green: 'bg-green-50 border-green-200 text-green-700',
      blue: 'bg-blue-50 border-blue-200 text-blue-700',
      orange: 'bg-orange-50 border-orange-200 text-orange-700',
      red: 'bg-red-50 border-red-200 text-red-700',
    };

    const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';
    const trendColor =
      trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-600';

    return (
      <div className={`p-4 rounded-lg border ${colorConfig[color]}`}>
        <p className="text-xs font-semibold text-gray-700 mb-2">{label}</p>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold">{value}</p>
            {unit && <p className="text-xs text-gray-600">{unit}</p>}
          </div>
          {trend && <span className={`text-lg font-bold ${trendColor}`}>{trendIcon}</span>}
        </div>
      </div>
    );
  }
);

MetricCard.displayName = 'MetricCard';

/**
 * QualityScoreTrend - Line chart showing quality scores over time
 */
const QualityScoreTrend: React.FC<QualityScoreTrendProps> = React.memo(({ data }) => {
  const chartData = useMemo(
    () =>
      data.map(point => ({
        timestamp: new Date(point.timestamp).toLocaleDateString(),
        score: point.score,
      })),
    [data]
  );

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <TrendingUp className="w-4 h-4" />
        Quality Score Trend
      </h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="timestamp" />
          <YAxis domain={[0, 100]} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#3b82f6"
            dot={{ fill: '#3b82f6' }}
            name="Quality Score"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

QualityScoreTrend.displayName = 'QualityScoreTrend';

/**
 * AgentPerformanceChart - Bar chart showing agent performance
 */
const AgentPerformanceChart: React.FC<AgentPerformanceChartProps> = React.memo(({ metrics }) => {
  const chartData = useMemo(() => {
    return Array.from(metrics.entries())
      .slice(0, 10)
      .map(([agentId, metric]) => ({
        agent: agentId.substring(0, 8),
        successRate:
          metric.totalExecutions > 0
            ? (metric.successfulExecutions / metric.totalExecutions) * 100
            : 0,
        avgResponse: metric.averageResponseTime,
      }));
  }, [metrics]);

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <BarChart3 className="w-4 h-4" />
        Agent Performance
      </h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="agent" />
          <YAxis yAxisId="left" />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="successRate" fill="#10b981" name="Success Rate %" />
          <Bar yAxisId="right" dataKey="avgResponse" fill="#f59e0b" name="Avg Response (ms)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

AgentPerformanceChart.displayName = 'AgentPerformanceChart';

/**
 * SuccessRateVisualization - Pie chart showing success rates
 */
const SuccessRateVisualization: React.FC<SuccessRateVisualizationProps> = React.memo(
  ({ metrics }) => {
    const data = useMemo(() => {
      let totalSuccess = 0;
      let totalFailed = 0;

      metrics.forEach(metric => {
        totalSuccess += metric.successfulExecutions;
        totalFailed += metric.failedExecutions;
      });

      return [
        { name: 'Successful', value: totalSuccess, color: '#10b981' },
        { name: 'Failed', value: totalFailed, color: '#ef4444' },
      ];
    }, [metrics]);

    const total = data.reduce((sum, item) => sum + item.value, 0);
    const successPercentage = total > 0 ? ((data[0].value / total) * 100).toFixed(1) : 0;

    return (
      <div className="p-4 bg-white border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <PieChartIcon className="w-4 h-4" />
          Execution Success Rate
        </h3>
        <div className="flex items-center justify-between">
          <ResponsiveContainer width="50%" height={200}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">{successPercentage}%</p>
              <p className="text-xs text-gray-600">Success Rate</p>
            </div>
            {data.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-gray-700">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
);

SuccessRateVisualization.displayName = 'SuccessRateVisualization';

/**
 * LearningEffectiveness - Shows learning metrics
 */
const LearningEffectiveness: React.FC<LearningEffectivenessProps> = React.memo(({ reports }) => {
  const metrics = useMemo(() => {
    if (reports.length === 0) return { avgScore: 0, improvement: 0, totalTests: 0 };

    const avgScore = reports.reduce((sum, r) => sum + r.score, 0) / reports.length;
    const improvement =
      reports.length > 1
        ? ((reports[reports.length - 1].score - reports[0].score) / reports[0].score) * 100
        : 0;

    return {
      avgScore: avgScore.toFixed(1),
      improvement: improvement.toFixed(1),
      totalTests: reports.length,
    };
  }, [reports]);

  return (
    <div className="grid grid-cols-3 gap-3">
      <MetricCard label="Avg Quality Score" value={metrics.avgScore} unit="points" color="blue" />
      <MetricCard label="Improvement" value={`${metrics.improvement}%`} trend="up" color="green" />
      <MetricCard label="Total Reports" value={metrics.totalTests} color="orange" />
    </div>
  );
});

LearningEffectiveness.displayName = 'LearningEffectiveness';

/**
 * TrendAnalysis - Analyzes trends in quality data
 */
const TrendAnalysis: React.FC<TrendAnalysisProps> = React.memo(({ trendData }) => {
  const analysis = useMemo(() => {
    if (trendData.length < 2) return { trend: 'stable', change: 0, direction: 'stable' as const };

    const recent = trendData.slice(-5);
    const older = trendData.slice(-10, -5);

    const recentAvg = recent.reduce((sum, p) => sum + p.score, 0) / recent.length;
    const olderAvg =
      older.length > 0 ? older.reduce((sum, p) => sum + p.score, 0) / older.length : recentAvg;

    const change = ((recentAvg - olderAvg) / olderAvg) * 100;
    const direction =
      change > 2 ? ('up' as const) : change < -2 ? ('down' as const) : ('stable' as const);

    return { trend: direction, change: Math.abs(change), direction };
  }, [trendData]);

  return (
    <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Zap className="w-4 h-4" />
        Trend Analysis
      </h3>
      <div className="space-y-2">
        <p className="text-sm text-gray-700">
          <span className="font-semibold">Current Trend:</span>{' '}
          <span
            className={
              analysis.direction === 'up'
                ? 'text-green-600'
                : analysis.direction === 'down'
                  ? 'text-red-600'
                  : 'text-gray-600'
            }
          >
            {analysis.direction === 'up'
              ? '📈 Improving'
              : analysis.direction === 'down'
                ? '📉 Declining'
                : '➡️ Stable'}
          </span>
        </p>
        <p className="text-sm text-gray-700">
          <span className="font-semibold">Change:</span> {analysis.change.toFixed(1)}%
        </p>
        <p className="text-xs text-gray-600 mt-2">
          {analysis.direction === 'up'
            ? 'Quality metrics are improving. Keep up the good work!'
            : analysis.direction === 'down'
              ? 'Quality metrics are declining. Review recent changes.'
              : 'Quality metrics are stable. Maintain current practices.'}
        </p>
      </div>
    </div>
  );
});

TrendAnalysis.displayName = 'TrendAnalysis';

/**
 * QualityAnalyticsDashboard - Main analytics dashboard
 */
export const QualityAnalyticsDashboard: React.FC<QualityAnalyticsDashboardProps> = React.memo(
  ({ qualityReports, trendData, agentMetrics, isLoading = false }) => {
    const summaryMetrics = useMemo(() => {
      if (qualityReports.length === 0) {
        return { avgScore: 0, totalTests: 0, passRate: 0 };
      }

      const avgScore = qualityReports.reduce((sum, r) => sum + r.score, 0) / qualityReports.length;
      const passedTests = qualityReports.filter(r => r.score >= 70).length;
      const passRate = (passedTests / qualityReports.length) * 100;

      return {
        avgScore: avgScore.toFixed(1),
        totalTests: qualityReports.length,
        passRate: passRate.toFixed(1),
      };
    }, [qualityReports]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <BarChart3 className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Loading analytics...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6 h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Quality Analytics Dashboard</h2>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <MetricCard
            label="Average Quality Score"
            value={summaryMetrics.avgScore}
            unit="points"
            color="blue"
          />
          <MetricCard label="Pass Rate" value={summaryMetrics.passRate} unit="%" color="green" />
          <MetricCard label="Total Reports" value={summaryMetrics.totalTests} color="orange" />
        </div>

        {/* Quality Score Trend */}
        {trendData.length > 0 && <QualityScoreTrend data={trendData} />}

        {/* Agent Performance */}
        {agentMetrics.size > 0 && <AgentPerformanceChart metrics={agentMetrics} />}

        {/* Success Rate */}
        {agentMetrics.size > 0 && <SuccessRateVisualization metrics={agentMetrics} />}

        {/* Learning Effectiveness */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Learning Effectiveness</h3>
          <LearningEffectiveness reports={qualityReports} />
        </div>

        {/* Trend Analysis */}
        {trendData.length > 0 && <TrendAnalysis trendData={trendData} />}

        {/* Empty State */}
        {qualityReports.length === 0 && trendData.length === 0 && agentMetrics.size === 0 && (
          <div className="p-8 text-center text-gray-500">
            <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm">No analytics data available yet</p>
            <p className="text-xs text-gray-400 mt-1">Run quality tests to see analytics</p>
          </div>
        )}
      </div>
    );
  }
);

QualityAnalyticsDashboard.displayName = 'QualityAnalyticsDashboard';
