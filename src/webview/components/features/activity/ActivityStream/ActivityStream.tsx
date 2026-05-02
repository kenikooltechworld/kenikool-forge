/**
 * Activity Stream Component
 * Persistent history of all AI operations, tool executions, and events
 * Matches Kiro's Activity panel functionality
 */

import { Activity, CheckCircle2, Clock, Filter, Search, XCircle } from 'lucide-react';
import React, { useState } from 'react';

export interface ActivityStreamProps {
  activities: ActivityItem[];
  isVisible: boolean;
  onClose: () => void;
  className?: string;
}

export interface ActivityItem {
  id: string;
  type: 'tool_execution' | 'file_operation' | 'analysis' | 'generation' | 'error' | 'system';
  title: string;
  description?: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  timestamp: Date;
  duration?: number;
  metadata?: {
    toolName?: string;
    filePath?: string;
    operation?: string;
    error?: string;
    result?: any;
  };
}

export const ActivityStream: React.FC<ActivityStreamProps> = ({
  activities,
  isVisible,
  onClose,
  className = '',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  if (!isVisible) return null;

  // Filter activities
  const filteredActivities = activities.filter(activity => {
    const matchesSearch =
      searchQuery === '' ||
      activity.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      activity.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      activity.metadata?.toolName?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === 'all' || activity.status === filterStatus;
    const matchesType = filterType === 'all' || activity.type === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'active':
        return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'border-green-500/30 bg-green-500/5';
      case 'error':
        return 'border-red-500/30 bg-red-500/5';
      case 'active':
        return 'border-blue-500/30 bg-blue-500/5';
      default:
        return 'border-gray-500/30 bg-gray-500/5';
    }
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleString();
  };

  return (
    <div
      className={`fixed right-0 top-0 h-full w-96 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-2xl z-50 flex flex-col ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-kf-primary" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Activity Stream
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
          aria-label="Close activity stream"
        >
          <XCircle className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Search and Filters */}
      <div className="p-4 space-y-3 border-b border-gray-200 dark:border-gray-700">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search activities..."
            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-kf-primary"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="flex-1 px-2 py-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs focus:outline-none focus:ring-2 focus:ring-kf-primary"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="active">Active</option>
            <option value="error">Error</option>
          </select>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="flex-1 px-2 py-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs focus:outline-none focus:ring-2 focus:ring-kf-primary"
          >
            <option value="all">All Types</option>
            <option value="tool_execution">Tools</option>
            <option value="file_operation">Files</option>
            <option value="analysis">Analysis</option>
            <option value="generation">Generation</option>
          </select>
        </div>
      </div>

      {/* Activity List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredActivities.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No activities found</p>
          </div>
        ) : (
          filteredActivities.map(activity => (
            <div
              key={activity.id}
              className={`p-3 rounded-lg border ${getStatusColor(activity.status)} transition-all hover:shadow-md`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {getStatusIcon(activity.status)}
                  <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {activity.title}
                  </h3>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {formatTimestamp(activity.timestamp)}
                </span>
              </div>

              {/* Description */}
              {activity.description && (
                <p className="text-xs text-gray-600 dark:text-gray-300 mb-2 line-clamp-2">
                  {activity.description}
                </p>
              )}

              {/* Metadata */}
              {activity.metadata && (
                <div className="space-y-1">
                  {activity.metadata.toolName && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-gray-500 dark:text-gray-400">Tool:</span>
                      <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-kf-primary font-mono">
                        {activity.metadata.toolName}
                      </code>
                    </div>
                  )}
                  {activity.metadata.filePath && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-gray-500 dark:text-gray-400">File:</span>
                      <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-blue-600 dark:text-blue-400 font-mono truncate">
                        {activity.metadata.filePath}
                      </code>
                    </div>
                  )}
                  {activity.metadata.operation && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-gray-500 dark:text-gray-400">Operation:</span>
                      <span className="text-gray-700 dark:text-gray-300">
                        {activity.metadata.operation}
                      </span>
                    </div>
                  )}
                  {activity.metadata.error && (
                    <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded text-xs text-red-700 dark:text-red-300">
                      {activity.metadata.error}
                    </div>
                  )}
                  {activity.duration && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{formatDuration(activity.duration)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer Stats */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
          <span>{filteredActivities.length} activities</span>
          <span>
            {activities.filter(a => a.status === 'completed').length} completed •{' '}
            {activities.filter(a => a.status === 'error').length} errors
          </span>
        </div>
      </div>
    </div>
  );
};
