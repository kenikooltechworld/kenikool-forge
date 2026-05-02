/**
 * Execution Chart Component
 * Displays task execution metrics over time
 */

import React from 'react';
import type { PerformanceMetrics } from '../../../../../core/specs/PerformanceMonitor';

export interface ExecutionChartProps {
  metrics: PerformanceMetrics[];
  currentMetrics: PerformanceMetrics;
}

/**
 * Execution Chart - Displays execution metrics trend
 */
export const ExecutionChart: React.FC<ExecutionChartProps> = ({ metrics, currentMetrics }) => {
  const maxDuration = Math.max(
    ...metrics.map(m => m.executionMetrics.averageTaskDuration),
    currentMetrics.executionMetrics.averageTaskDuration
  );

  const chartHeight = 200;
  const chartWidth = 600;
  const pointSpacing = chartWidth / Math.max(metrics.length, 1);

  return (
    <div className="mb-6">
      <h2 className="text-sm font-semibold text-vscode-fg mb-4">Average Task Duration Over Time</h2>

      <div className="bg-vscode-bg-secondary rounded border border-vscode-border p-4">
        <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
            <line
              key={`grid-${i}`}
              x1="0"
              y1={chartHeight - chartHeight * ratio}
              x2={chartWidth}
              y2={chartHeight - chartHeight * ratio}
              stroke="rgba(255,255,255,0.1)"
              strokeDasharray="4"
            />
          ))}

          {/* Duration line */}
          {metrics.length > 1 && (
            <polyline
              points={metrics
                .map((m, i) => {
                  const x = i * pointSpacing;
                  const y =
                    chartHeight -
                    (m.executionMetrics.averageTaskDuration / maxDuration) * chartHeight;
                  return `${x},${y}`;
                })
                .join(' ')}
              fill="none"
              stroke="#34d399"
              strokeWidth="2"
            />
          )}

          {/* Current point */}
          {metrics.length > 0 && (
            <circle
              cx={(metrics.length - 1) * pointSpacing}
              cy={
                chartHeight -
                (currentMetrics.executionMetrics.averageTaskDuration / maxDuration) * chartHeight
              }
              r="4"
              fill="#34d399"
            />
          )}
        </svg>

        <div className="flex justify-between text-xs text-vscode-fg-muted mt-2">
          <span>0 ms</span>
          <span>{Math.round(maxDuration)} ms</span>
        </div>
      </div>
    </div>
  );
};
