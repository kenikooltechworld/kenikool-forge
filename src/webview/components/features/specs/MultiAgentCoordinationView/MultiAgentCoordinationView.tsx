import { AgentMessage, MessageType } from '@/core/intelligent-spec-system-v2/types';
import { Download, Filter, GitBranch, MessageSquare, Users, Zap } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AgentStatusDisplayProps,
  ConflictResolutionDisplayProps,
  ConsensusDisplayProps,
  MessageFilterProps,
  MultiAgentCoordinationViewProps,
} from './MultiAgentCoordinationView.types';

/**
 * AgentStatusDisplay - Show status of all agents in coordination
 */
const AgentStatusDisplay: React.FC<AgentStatusDisplayProps> = React.memo(({ agents, messages }) => {
  const agentStats = useMemo(() => {
    const stats = new Map<string, { sent: number; received: number; errors: number }>();

    agents.forEach(agent => {
      stats.set(agent, { sent: 0, received: 0, errors: 0 });
    });

    messages.forEach(msg => {
      const fromStats = stats.get(msg.fromAgent);
      if (fromStats) {
        fromStats.sent++;
      }

      if (msg.toAgent !== 'broadcast') {
        const toStats = stats.get(msg.toAgent);
        if (toStats) {
          toStats.received++;
        }
      }
    });

    return Array.from(stats.entries()).map(([agent, stat]) => ({
      agent: agent.substring(0, 12),
      ...stat,
    }));
  }, [agents, messages]);

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Users className="w-4 h-4" />
        Agent Status
      </h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={agentStats}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="agent" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="sent" fill="#3b82f6" name="Messages Sent" />
          <Bar dataKey="received" fill="#10b981" name="Messages Received" />
          <Bar dataKey="errors" fill="#ef4444" name="Errors" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

AgentStatusDisplay.displayName = 'AgentStatusDisplay';

/**
 * MessageFilter - Filter messages by type
 */
const MessageFilter: React.FC<MessageFilterProps> = React.memo(
  ({ messages, selectedType, onTypeSelect }) => {
    const messageTypes = useMemo(() => {
      const types = new Set<string>();
      messages.forEach(msg => types.add(msg.type));
      return Array.from(types);
    }, [messages]);

    return (
      <div className="p-4 bg-white border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filter by Message Type
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onTypeSelect(null)}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              selectedType === null
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Messages
          </button>
          {messageTypes.map(type => (
            <button
              key={type}
              onClick={() => onTypeSelect(type)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                selectedType === type
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>
    );
  }
);

MessageFilter.displayName = 'MessageFilter';

/**
 * ConsensusDisplay - Show consensus decisions
 */
const ConsensusDisplay: React.FC<ConsensusDisplayProps> = React.memo(({ decisions }) => {
  if (decisions.length === 0) {
    return (
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center">
        <p className="text-sm text-gray-600">No consensus decisions recorded</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Zap className="w-4 h-4" />
        Consensus Decisions ({decisions.length})
      </h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {decisions.map(decision => (
          <div
            key={decision.id}
            className="p-3 bg-linear-to-r from-green-50 to-emerald-50 border border-green-200 rounded"
          >
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-semibold text-gray-900">{decision.description}</h4>
              <span className="inline-block px-2 py-1 bg-green-600 text-white rounded text-xs font-bold">
                {(decision.consensusPercentage * 100).toFixed(0)}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
              <div>
                <p className="font-semibold text-green-700">
                  Agreed: {decision.agentsAgreed.length}
                </p>
                <p className="text-gray-600">{decision.agentsAgreed.join(', ')}</p>
              </div>
              <div>
                <p className="font-semibold text-red-700">
                  Disagreed: {decision.agentsDisagreed.length}
                </p>
                <p className="text-gray-600">{decision.agentsDisagreed.join(', ')}</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {new Date(decision.timestamp).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
});

ConsensusDisplay.displayName = 'ConsensusDisplay';

/**
 * ConflictResolutionDisplay - Show resolved conflicts
 */
const ConflictResolutionDisplay: React.FC<ConflictResolutionDisplayProps> = React.memo(
  ({ conflicts }) => {
    if (conflicts.length === 0) {
      return (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
          <p className="text-sm font-semibold text-green-700">[CHECK] No conflicts detected</p>
        </div>
      );
    }

    return (
      <div className="p-4 bg-white border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <GitBranch className="w-4 h-4" />
          Resolved Conflicts ({conflicts.length})
        </h3>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {conflicts.map(conflict => (
            <div
              key={conflict.id}
              className="p-3 bg-linear-to-r from-orange-50 to-amber-50 border border-orange-200 rounded"
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-semibold text-gray-900">{conflict.description}</h4>
                <span className="inline-block px-2 py-1 bg-orange-600 text-white rounded text-xs font-bold">
                  {conflict.resolutionStrategy}
                </span>
              </div>
              <p className="text-sm text-gray-700 mb-2">
                <span className="font-semibold">Resolution:</span> {conflict.resolution}
              </p>
              <div className="text-xs text-gray-600">
                <p className="font-semibold">
                  Agents Involved: {conflict.agentsInvolved.join(', ')}
                </p>
                <p className="text-gray-500 mt-1">
                  {new Date(conflict.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
);

ConflictResolutionDisplay.displayName = 'ConflictResolutionDisplay';

/**
 * MessageFlow - Display message flow timeline
 */
const MessageFlow: React.FC<{
  messages: AgentMessage[];
  onMessageClick: (msg: AgentMessage) => void;
}> = React.memo(({ messages, onMessageClick }) => {
  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()),
    [messages]
  );

  const messageTypeColors: Record<MessageType, string> = {
    'task-request': '#3b82f6',
    'task-result': '#10b981',
    'knowledge-share': '#8b5cf6',
    'status-update': '#f59e0b',
    'error-report': '#ef4444',
    'coordination-request': '#ec4899',
    'broadcast-announcement': '#06b6d4',
  };

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <MessageSquare className="w-4 h-4" />
        Message Flow Timeline
      </h3>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {sortedMessages.slice(0, 20).map((msg, idx) => (
          <button
            key={msg.id}
            onClick={() => onMessageClick(msg)}
            className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded transition-colors"
          >
            <div className="flex items-start justify-between mb-1">
              <div className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: messageTypeColors[msg.type] }}
                />
                <span className="font-semibold text-gray-900 text-sm">
                  {msg.fromAgent} → {msg.toAgent}
                </span>
              </div>
              <span className="text-xs text-gray-500">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <p className="text-xs text-gray-600 mb-1">{msg.type}</p>
            <p className="text-xs text-gray-500 truncate">
              {typeof msg.payload === 'string'
                ? msg.payload
                : JSON.stringify(msg.payload).substring(0, 60)}
            </p>
          </button>
        ))}
      </div>
      {sortedMessages.length > 20 && (
        <p className="text-xs text-gray-500 mt-3">Showing 20 of {sortedMessages.length} messages</p>
      )}
    </div>
  );
});

MessageFlow.displayName = 'MessageFlow';

/**
 * MultiAgentCoordinationView - Main component for agent coordination visualization
 */
export const MultiAgentCoordinationView: React.FC<MultiAgentCoordinationViewProps> = React.memo(
  ({ coordination, onMessageClick, onExport }) => {
    const [selectedMessageType, setSelectedMessageType] = useState<string | null>(null);
    const [selectedMessage, setSelectedMessage] = useState<AgentMessage | null>(null);

    // Filter messages by type
    const filteredMessages = useMemo(() => {
      if (!selectedMessageType) return coordination.messages;
      return coordination.messages.filter(m => m.type === selectedMessageType);
    }, [coordination.messages, selectedMessageType]);

    const handleMessageClick = useCallback(
      (msg: AgentMessage) => {
        setSelectedMessage(msg);
        onMessageClick(msg);
      },
      [onMessageClick]
    );

    const handleExport = useCallback(
      (format: 'json' | 'txt') => {
        onExport(format);
      },
      [onExport]
    );

    // Calculate coordination statistics
    const stats = useMemo(() => {
      const messageTypeCounts = new Map<string, number>();
      coordination.messages.forEach(msg => {
        messageTypeCounts.set(msg.type, (messageTypeCounts.get(msg.type) || 0) + 1);
      });

      return {
        totalMessages: coordination.messages.length,
        activeAgents: coordination.activeAgents.length,
        consensusDecisions: coordination.consensusDecisions.length,
        resolvedConflicts: coordination.resolvedConflicts.length,
        messageTypes: Array.from(messageTypeCounts.entries()).map(([type, count]) => ({
          type,
          count,
        })),
      };
    }, [coordination]);

    return (
      <div className="space-y-4">
        {/* Header with controls */}
        <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
          <h2 className="text-lg font-bold text-gray-900">Multi-Agent Coordination View</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('json')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              onClick={() => handleExport('txt')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export Text
            </button>
          </div>
        </div>

        {/* Coordination statistics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 bg-linear-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-600 mb-1">Total Messages</p>
            <p className="text-2xl font-bold text-blue-600">{stats.totalMessages}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-600 mb-1">Active Agents</p>
            <p className="text-2xl font-bold text-indigo-600">{stats.activeAgents}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-600 mb-1">Consensus</p>
            <p className="text-2xl font-bold text-purple-600">{stats.consensusDecisions}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-600 mb-1">Conflicts</p>
            <p className="text-2xl font-bold text-orange-600">{stats.resolvedConflicts}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-600 mb-1">Status</p>
            <p
              className={`text-lg font-bold ${coordination.status === 'active' ? 'text-green-600' : 'text-gray-600'}`}
            >
              {coordination.status}
            </p>
          </div>
        </div>

        {/* Message filter */}
        <MessageFilter
          messages={coordination.messages}
          selectedType={selectedMessageType}
          onTypeSelect={setSelectedMessageType}
        />

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Message flow and agent status */}
          <div className="lg:col-span-2 space-y-4">
            <MessageFlow messages={filteredMessages} onMessageClick={handleMessageClick} />
            <AgentStatusDisplay agents={coordination.activeAgents} messages={filteredMessages} />
          </div>

          {/* Consensus and conflicts */}
          <div className="space-y-4">
            <ConsensusDisplay decisions={coordination.consensusDecisions} />
            <ConflictResolutionDisplay conflicts={coordination.resolvedConflicts} />
          </div>
        </div>

        {/* Message type distribution chart */}
        <div className="p-4 bg-white border border-gray-200 rounded-lg">
          <h3 className="font-semibold text-gray-900 mb-4">Message Type Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={stats.messageTypes}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="type" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Selected message details */}
        {selectedMessage && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-4">Message Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">From Agent</p>
                <p className="font-mono font-semibold text-gray-900">{selectedMessage.fromAgent}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">To Agent</p>
                <p className="font-mono font-semibold text-gray-900">{selectedMessage.toAgent}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Message Type</p>
                <p className="font-semibold text-gray-900">{selectedMessage.type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Priority</p>
                <p className="font-semibold text-gray-900">{selectedMessage.priority}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Timestamp</p>
                <p className="font-semibold text-gray-900">
                  {new Date(selectedMessage.timestamp).toLocaleString()}
                </p>
              </div>
              {selectedMessage.correlationId && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Correlation ID</p>
                  <p className="font-mono text-xs text-gray-900">{selectedMessage.correlationId}</p>
                </div>
              )}
            </div>
            <div className="mt-4">
              <p className="text-sm text-gray-600 mb-2">Payload</p>
              <pre className="p-3 bg-gray-900 text-gray-100 rounded text-xs overflow-x-auto max-h-48">
                {JSON.stringify(selectedMessage.payload, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    );
  }
);

MultiAgentCoordinationView.displayName = 'MultiAgentCoordinationView';
