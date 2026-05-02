import { Agent, AgentPerformanceMetrics } from '@/core/intelligent-spec-system-v2/types';
import { Activity, AlertCircle, Clock, Zap } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import { FixedSizeList as List } from 'react-window';
import {
  AgentActivityMonitorProps,
  AgentStatusBadgeProps,
  PerformanceMetricsDisplayProps,
} from './AgentActivityMonitor.types';

/**
 * AgentStatusBadge - Color-coded status indicator for agent state
 */
const AgentStatusBadge: React.FC<AgentStatusBadgeProps> = React.memo(({ status, label }) => {
  const statusConfig = {
    idle: { bg: 'bg-gray-100', text: 'text-gray-700', icon: Clock, border: 'border-gray-300' },
    thinking: { bg: 'bg-blue-100', text: 'text-blue-700', icon: Zap, border: 'border-blue-300' },
    executing: {
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      icon: Activity,
      border: 'border-amber-300',
    },
    error: { bg: 'bg-red-100', text: 'text-red-700', icon: AlertCircle, border: 'border-red-300' },
  };

  const config = statusConfig[status];
  const IconComponent = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${config.bg} border ${config.border}`}
    >
      <IconComponent className="w-3.5 h-3.5" />
      <span className={`text-xs font-medium ${config.text}`}>{label}</span>
    </div>
  );
});

AgentStatusBadge.displayName = 'AgentStatusBadge';

/**
 * PerformanceMetricsDisplay - Shows agent performance metrics
 */
const PerformanceMetricsDisplay: React.FC<PerformanceMetricsDisplayProps> = React.memo(
  ({ metrics, agentName }) => {
    const successRate =
      metrics.totalExecutions > 0
        ? ((metrics.successfulExecutions / metrics.totalExecutions) * 100).toFixed(1)
        : 0;

    return (
      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Success Rate:</span>
          <span className="font-semibold text-gray-900">{successRate}%</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Avg Response:</span>
          <span className="font-semibold text-gray-900">
            {metrics.averageResponseTime.toFixed(0)}ms
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Total Tasks:</span>
          <span className="font-semibold text-gray-900">{metrics.totalExecutions}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Errors:</span>
          <span
            className={`font-semibold ${metrics.failedExecutions > 0 ? 'text-red-600' : 'text-green-600'}`}
          >
            {metrics.failedExecutions}
          </span>
        </div>
      </div>
    );
  }
);

PerformanceMetricsDisplay.displayName = 'PerformanceMetricsDisplay';

/**
 * AgentCard - Individual agent status card with metrics
 */
interface AgentCardProps {
  agent: Agent;
  metrics: AgentPerformanceMetrics;
  isActive: boolean;
  onSelect: (agentId: string) => void;
}

const AgentCard: React.FC<AgentCardProps> = React.memo(({ agent, metrics, isActive, onSelect }) => {
  const getAgentStatus = (): 'idle' | 'thinking' | 'executing' | 'error' => {
    if (metrics.failedExecutions > 0 && metrics.totalExecutions > 0) {
      const errorRate = metrics.failedExecutions / metrics.totalExecutions;
      if (errorRate > 0.3) return 'error';
    }
    if (metrics.isCurrentlyExecuting) return 'executing';
    if (metrics.lastExecutionTime && Date.now() - metrics.lastExecutionTime.getTime() < 5000) {
      return 'thinking';
    }
    return 'idle';
  };

  const status = getAgentStatus();

  return (
    <button
      onClick={() => onSelect(agent.id)}
      className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
        isActive
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
      }`}
      aria-label={`Agent ${agent.name} - Status: ${status}`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">{agent.name}</h3>
            <p className="text-xs text-gray-500 truncate">{agent.tier}</p>
          </div>
          <AgentStatusBadge
            status={status}
            label={status.charAt(0).toUpperCase() + status.slice(1)}
          />
        </div>

        <PerformanceMetricsDisplay metrics={metrics} agentName={agent.name} />

        <div className="pt-2 border-t border-gray-200">
          <p className="text-xs text-gray-600">
            <span className="font-medium">Capabilities:</span> {agent.capabilities.length}
          </p>
        </div>
      </div>
    </button>
  );
});

AgentCard.displayName = 'AgentCard';

/**
 * InterAgentCommunicationVisualization - Shows communication between agents
 */
interface InterAgentCommunicationVisualizationProps {
  communications: Array<{
    sourceAgentId: string;
    targetAgentId: string;
    messageCount: number;
    lastCommunicationTime: Date;
  }>;
  agents: Agent[];
}

const InterAgentCommunicationVisualization: React.FC<InterAgentCommunicationVisualizationProps> =
  React.memo(({ communications, agents }) => {
    const agentMap = useMemo(() => {
      const map = new Map<string, Agent>();
      agents.forEach(agent => map.set(agent.id, agent));
      return map;
    }, [agents]);

    if (communications.length === 0) {
      return (
        <div className="p-4 text-center text-gray-500 text-sm">
          No inter-agent communication detected
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {communications.map((comm, idx) => {
          const sourceAgent = agentMap.get(comm.sourceAgentId);
          const targetAgent = agentMap.get(comm.targetAgentId);

          if (!sourceAgent || !targetAgent) return null;

          const timeSinceComm = Date.now() - comm.lastCommunicationTime.getTime();
          const isRecent = timeSinceComm < 10000;

          return (
            <div
              key={`${comm.sourceAgentId}-${comm.targetAgentId}-${idx}`}
              className={`p-2 rounded border text-xs ${
                isRecent ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {sourceAgent.name} → {targetAgent.name}
                  </p>
                  <p className="text-gray-600">
                    {comm.messageCount} message{comm.messageCount !== 1 ? 's' : ''}
                  </p>
                </div>
                {isRecent && (
                  <div className="ml-2 w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  });

InterAgentCommunicationVisualization.displayName = 'InterAgentCommunicationVisualization';

/**
 * AgentActivityMonitor - Main component displaying all 27 agents with live status
 */
export const AgentActivityMonitor: React.FC<AgentActivityMonitorProps> = React.memo(
  ({ agents, performanceMetrics, communications, onAgentSelect, isLoading = false }) => {
    const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
    const [sortBy, setSortBy] = useState<'name' | 'status' | 'performance'>('name');

    const handleAgentSelect = useCallback(
      (agentId: string) => {
        setSelectedAgentId(agentId);
        onAgentSelect?.(agentId);
      },
      [onAgentSelect]
    );

    const sortedAgents = useMemo(() => {
      const sorted = [...agents];

      if (sortBy === 'status') {
        const statusOrder = { error: 0, executing: 1, thinking: 2, idle: 3 };
        sorted.sort((a, b) => {
          const metricsA = performanceMetrics.get(a.id);
          const metricsB = performanceMetrics.get(b.id);

          const getStatus = (
            metrics: AgentPerformanceMetrics | undefined
          ): keyof typeof statusOrder => {
            if (!metrics) return 'idle';
            if (metrics.failedExecutions > 0 && metrics.totalExecutions > 0) {
              const errorRate = metrics.failedExecutions / metrics.totalExecutions;
              if (errorRate > 0.3) return 'error';
            }
            if (metrics.isCurrentlyExecuting) return 'executing';
            if (
              metrics.lastExecutionTime &&
              Date.now() - metrics.lastExecutionTime.getTime() < 5000
            ) {
              return 'thinking';
            }
            return 'idle';
          };

          const statusA = getStatus(metricsA);
          const statusB = getStatus(metricsB);
          return statusOrder[statusA] - statusOrder[statusB];
        });
      } else if (sortBy === 'performance') {
        sorted.sort((a, b) => {
          const metricsA = performanceMetrics.get(a.id);
          const metricsB = performanceMetrics.get(b.id);

          const getSuccessRate = (metrics: AgentPerformanceMetrics | undefined): number => {
            if (!metrics || metrics.totalExecutions === 0) return 0;
            return metrics.successfulExecutions / metrics.totalExecutions;
          };

          return getSuccessRate(metricsB) - getSuccessRate(metricsA);
        });
      } else {
        sorted.sort((a, b) => a.name.localeCompare(b.name));
      }

      return sorted;
    }, [agents, performanceMetrics, sortBy]);

    const Row = useCallback(
      ({ index, style }: { index: number; style: React.CSSProperties }) => {
        const agent = sortedAgents[index];
        const metrics = performanceMetrics.get(agent.id);

        if (!metrics) return null;

        return (
          <div style={style} className="px-4 py-2">
            <AgentCard
              agent={agent}
              metrics={metrics}
              isActive={selectedAgentId === agent.id}
              onSelect={handleAgentSelect}
            />
          </div>
        );
      },
      [sortedAgents, performanceMetrics, selectedAgentId, handleAgentSelect]
    );

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Activity className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-2" />
            <p className="text-sm text-gray-600">Loading agent activity...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Agent Activity Monitor</h2>
            <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
              {agents.length} agents
            </span>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex gap-2">
          {(['name', 'status', 'performance'] as const).map(option => (
            <button
              key={option}
              onClick={() => setSortBy(option)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                sortBy === option
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              aria-pressed={sortBy === option}
            >
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>

        {/* Agents List with Virtual Scrolling */}
        <div className="flex-1 border border-gray-200 rounded-lg overflow-hidden">
          <List
            height={400}
            itemCount={sortedAgents.length}
            itemSize={180}
            width="100%"
            role="list"
            aria-label="Agent activity list"
          >
            {Row}
          </List>
        </div>

        {/* Inter-Agent Communication */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Inter-Agent Communication</h3>
          <InterAgentCommunicationVisualization communications={communications} agents={agents} />
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              label: 'Active',
              value: agents.filter(a => {
                const m = performanceMetrics.get(a.id);
                return m?.isCurrentlyExecuting;
              }).length,
            },
            {
              label: 'Errors',
              value: Array.from(performanceMetrics.values()).reduce(
                (sum, m) => sum + m.failedExecutions,
                0
              ),
            },
            {
              label: 'Avg Response',
              value: `${(
                Array.from(performanceMetrics.values()).reduce(
                  (sum, m) => sum + m.averageResponseTime,
                  0
                ) / performanceMetrics.size
              ).toFixed(0)}ms`,
            },
          ].map(stat => (
            <div key={stat.label} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600 mb-1">{stat.label}</p>
              <p className="text-lg font-semibold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
);

AgentActivityMonitor.displayName = 'AgentActivityMonitor';
