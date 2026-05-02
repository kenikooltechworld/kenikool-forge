/**
 * Performance Monitor Component
 * Real-time display of performance metrics during task execution
 * Implements NFR1: Performance monitoring UI
 */

import React, { useEffect, useState } from 'react';
import type { PerformanceMetrics } from '../../../../../core/specs/PerformanceMonitor';
import { AppInitializer } from '../../../../services/AppInitializer';
import { AlertsPanel } from './AlertsPanel';
import { ExecutionChart } from './ExecutionChart';
import { MemoryChart } from './MemoryChart';
import { MetricsPanel } from './MetricsPanel';

export interface PerformanceMonitorProps {
  specId: string;
  isMonitoring: boolean;
  onClose?: () => void;
}

/**
 * Performance Monitor - Main component for performance monitoring
 */
export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  specId,
  isMonitoring,
  onClose,
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [metricsHistory, setMetricsHistory] = useState<PerformanceMetrics[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<'memory' | 'execution' | 'alerts'>('memory');

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load initial metrics
   */
  useEffect(() => {
    if (isMonitoring) {
      loadMetrics();
    }
  }, [specId, isMonitoring]);

  /**
   * Load metrics from backend
   */
  const loadMetrics = () => {
    appInitializer.sendMessage({
      type: 'getPerformanceMetrics',
      payload: { specId },
    });
  };

  /**
   * Listen for metrics updates
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;

      if (message.type === 'performanceMetricsUpdate') {
        if (message.payload.specId === specId) {
          setMetrics(message.payload.metrics);
          setMetricsHistory(prev => [...prev.slice(-99), message.payload.metrics]);
        }
      }

      if (message.type === 'performanceAlert') {
        if (message.payload.specId === specId) {
          setAlerts(prev => [...prev, message.payload.alert]);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId]);

  if (!metrics) {
    return (
      <div className="flex items-center justify-center h-full bg-vscode-bg">
        <div className="text-center">
          <div className="text-vscode-fg-muted mb-2">Loading performance metrics...</div>
          <div className="w-8 h-8 border-2 border-vscode-border border-t-blue-400 rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  /**
   * Format bytes to human readable
   */
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  /**
   * Format milliseconds to human readable
   */
  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    if (ms < 60000) return `${Math.round(ms / 1000)}s`;
    return `${Math.round(ms / 60000)}m`;
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg">Performance Monitor</h1>
          <p className="text-sm text-vscode-fg-muted">Real-time metrics for Spec ID: {specId}</p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
          >
            Close
          </button>
        )}
      </div>

      {/* Quick Stats */}
      <div className="px-6 py-4 border-b border-vscode-border bg-vscode-bg-secondary">
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-vscode-fg-muted mb-1">Memory Used</div>
            <div className="text-lg font-semibold text-blue-400">
              {formatBytes(metrics.memoryUsage.heapUsed)}
            </div>
            <div className="text-xs text-vscode-fg-muted">
              {Math.round(metrics.memoryUsage.percentageUsed)}% of limit
            </div>
          </div>

          <div>
            <div className="text-vscode-fg-muted mb-1">Avg Task Duration</div>
            <div className="text-lg font-semibold text-green-400">
              {formatTime(metrics.executionMetrics.averageTaskDuration)}
            </div>
            <div className="text-xs text-vscode-fg-muted">
              {Math.round(metrics.executionMetrics.tasksPerSecond * 100) / 100} tasks/sec
            </div>
          </div>

          <div>
            <div className="text-vscode-fg-muted mb-1">Success Rate</div>
            <div className="text-lg font-semibold text-yellow-400">
              {Math.round(metrics.taskMetrics.successRate)}%
            </div>
            <div className="text-xs text-vscode-fg-muted">
              {metrics.taskMetrics.completedTasks}/{metrics.taskMetrics.totalTasks} tasks
            </div>
          </div>

          <div>
            <div className="text-vscode-fg-muted mb-1">Event Loop Lag</div>
            <div className="text-lg font-semibold text-red-400">
              {Math.round(metrics.systemMetrics.eventLoopLag)}ms
            </div>
            <div className="text-xs text-vscode-fg-muted">
              CPU: {Math.round(metrics.systemMetrics.cpuUsage)}%
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-vscode-border px-6">
        <button
          onClick={() => setSelectedTab('memory')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            selectedTab === 'memory'
              ? 'border-blue-400 text-blue-400'
              : 'border-transparent text-vscode-fg-muted hover:text-vscode-fg'
          }`}
        >
          Memory
        </button>
        <button
          onClick={() => setSelectedTab('execution')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            selectedTab === 'execution'
              ? 'border-blue-400 text-blue-400'
              : 'border-transparent text-vscode-fg-muted hover:text-vscode-fg'
          }`}
        >
          Execution
        </button>
        <button
          onClick={() => setSelectedTab('alerts')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
            selectedTab === 'alerts'
              ? 'border-blue-400 text-blue-400'
              : 'border-transparent text-vscode-fg-muted hover:text-vscode-fg'
          }`}
        >
          Alerts
          {alerts.length > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-400 rounded-full" />
          )}
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {selectedTab === 'memory' && (
          <div className="p-6">
            <MemoryChart metrics={metricsHistory} currentMetrics={metrics} />
            <MetricsPanel
              title="Memory Details"
              metrics={{
                'Heap Used': formatBytes(metrics.memoryUsage.heapUsed),
                'Heap Total': formatBytes(metrics.memoryUsage.heapTotal),
                'Heap Limit': formatBytes(metrics.memoryUsage.heapLimit),
                External: formatBytes(metrics.memoryUsage.external),
                RSS: formatBytes(metrics.memoryUsage.rss),
                'Usage %': `${Math.round(metrics.memoryUsage.percentageUsed)}%`,
              }}
            />
          </div>
        )}

        {selectedTab === 'execution' && (
          <div className="p-6">
            <ExecutionChart metrics={metricsHistory} currentMetrics={metrics} />
            <MetricsPanel
              title="Execution Details"
              metrics={{
                'Total Execution Time': formatTime(metrics.executionMetrics.totalExecutionTime),
                'Average Task Duration': formatTime(metrics.executionMetrics.averageTaskDuration),
                'Min Task Duration': formatTime(metrics.executionMetrics.minTaskDuration),
                'Max Task Duration': formatTime(metrics.executionMetrics.maxTaskDuration),
                'Tasks Per Second': `${Math.round(metrics.executionMetrics.tasksPerSecond * 100) / 100}`,
                'Total Tasks': `${metrics.taskMetrics.totalTasks}`,
                Completed: `${metrics.taskMetrics.completedTasks}`,
                Failed: `${metrics.taskMetrics.failedTasks}`,
                'Success Rate': `${Math.round(metrics.taskMetrics.successRate)}%`,
                'Avg Retries': `${Math.round(metrics.taskMetrics.averageRetries * 100) / 100}`,
              }}
            />
          </div>
        )}

        {selectedTab === 'alerts' && <AlertsPanel alerts={alerts} />}
      </div>
    </div>
  );
};
