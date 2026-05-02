/**
 * Research Stats Component
 * Displays research statistics and metrics
 * Implements FR2: Research-First Capability
 */

import { BarChart3, Clock, Target, Zap } from 'lucide-react';
import React from 'react';
import type { ResearchStatsProps } from './ResearchPanel.types';

/**
 * ResearchStats - Displays research operation statistics
 */
export const ResearchStats: React.FC<ResearchStatsProps> = ({
  totalSources,
  totalFindings,
  duration,
  cacheHitRate,
  confidence,
}) => {
  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const stats = [
    {
      label: 'Sources Found',
      value: totalSources,
      icon: Target,
      color: 'text-blue-400',
    },
    {
      label: 'Knowledge Items',
      value: totalFindings,
      icon: BarChart3,
      color: 'text-green-400',
    },
    {
      label: 'Research Time',
      value: formatDuration(duration),
      icon: Clock,
      color: 'text-yellow-400',
    },
    {
      label: 'Cache Hit Rate',
      value: `${Math.round(cacheHitRate * 100)}%`,
      icon: Zap,
      color: 'text-purple-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div key={index} className="bg-vscode-bg rounded-lg p-3 border border-vscode-border">
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-xs text-vscode-secondary">{stat.label}</span>
            </div>
            <p className="text-lg font-semibold text-vscode-fg">{stat.value}</p>
          </div>
        );
      })}

      {/* Confidence Score */}
      <div className="col-span-2 bg-vscode-bg rounded-lg p-3 border border-vscode-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-vscode-secondary">Overall Confidence</span>
          <span className="text-sm font-semibold text-kf-primary">
            {Math.round(confidence * 100)}%
          </span>
        </div>
        <div className="w-full bg-vscode-border rounded-full h-2">
          <div
            className="bg-kf-primary h-2 rounded-full transition-all"
            style={{ width: `${confidence * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};
