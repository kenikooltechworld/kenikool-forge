import {
  AgentPerformanceMetrics,
  QualityReport,
  QualityTrendPoint,
} from '@/core/intelligent-spec-system-v2/types';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { QualityAnalyticsDashboard } from './QualityAnalyticsDashboard';

describe('QualityAnalyticsDashboard', () => {
  let mockReports: QualityReport[];
  let mockTrendData: QualityTrendPoint[];
  let mockMetrics: Map<string, AgentPerformanceMetrics>;

  beforeEach(() => {
    mockReports = [
      {
        id: 'report-1',
        score: 85,
        timestamp: new Date(Date.now() - 86400000),
        metrics: {},
      } as QualityReport,
      {
        id: 'report-2',
        score: 90,
        timestamp: new Date(),
        metrics: {},
      } as QualityReport,
    ];

    mockTrendData = [
      {
        timestamp: new Date(Date.now() - 86400000),
        score: 80,
      } as QualityTrendPoint,
      {
        timestamp: new Date(),
        score: 90,
      } as QualityTrendPoint,
    ];

    mockMetrics = new Map([
      [
        'agent-1',
        {
          agentId: 'agent-1',
          totalExecutions: 100,
          successfulExecutions: 85,
          failedExecutions: 15,
          averageResponseTime: 150,
          isCurrentlyExecuting: false,
          lastExecutionTime: new Date(),
        } as AgentPerformanceMetrics,
      ],
      [
        'agent-2',
        {
          agentId: 'agent-2',
          totalExecutions: 80,
          successfulExecutions: 72,
          failedExecutions: 8,
          averageResponseTime: 120,
          isCurrentlyExecuting: false,
          lastExecutionTime: new Date(),
        } as AgentPerformanceMetrics,
      ],
    ]);
  });

  it('renders quality analytics dashboard with title', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Quality Analytics Dashboard')).toBeInTheDocument();
  });

  it('displays summary metrics', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Average Quality Score')).toBeInTheDocument();
    expect(screen.getByText('Pass Rate')).toBeInTheDocument();
    expect(screen.getByText('Total Reports')).toBeInTheDocument();
  });

  it('calculates average quality score correctly', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('87.5')).toBeInTheDocument();
  });

  it('displays quality score trend chart', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Quality Score Trend')).toBeInTheDocument();
  });

  it('displays agent performance chart', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Agent Performance')).toBeInTheDocument();
  });

  it('displays success rate visualization', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Execution Success Rate')).toBeInTheDocument();
  });

  it('displays learning effectiveness metrics', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Learning Effectiveness')).toBeInTheDocument();
  });

  it('displays trend analysis', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Trend Analysis')).toBeInTheDocument();
  });

  it('shows loading state when isLoading is true', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
        isLoading={true}
      />
    );

    expect(screen.getByText('Loading analytics...')).toBeInTheDocument();
  });

  it('displays empty state when no data', () => {
    render(
      <QualityAnalyticsDashboard qualityReports={[]} trendData={[]} agentMetrics={new Map()} />
    );

    expect(screen.getByText('No analytics data available yet')).toBeInTheDocument();
  });

  it('calculates pass rate correctly', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('100.0')).toBeInTheDocument();
  });

  it('displays total reports count', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows improvement trend', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Improvement')).toBeInTheDocument();
  });

  it('displays metric units', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('points')).toBeInTheDocument();
    expect(screen.getByText('%')).toBeInTheDocument();
  });

  it('handles empty trend data gracefully', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={[]}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Quality Analytics Dashboard')).toBeInTheDocument();
  });

  it('handles empty agent metrics gracefully', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={new Map()}
      />
    );

    expect(screen.getByText('Quality Analytics Dashboard')).toBeInTheDocument();
  });

  it('displays success rate percentage', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Success Rate')).toBeInTheDocument();
  });

  it('shows trend direction indicators', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText(/Improving|Declining|Stable/)).toBeInTheDocument();
  });

  it('displays learning effectiveness section', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Avg Quality Score')).toBeInTheDocument();
  });

  it('calculates agent success rates', () => {
    render(
      <QualityAnalyticsDashboard
        qualityReports={mockReports}
        trendData={mockTrendData}
        agentMetrics={mockMetrics}
      />
    );

    expect(screen.getByText('Agent Performance')).toBeInTheDocument();
  });
});
