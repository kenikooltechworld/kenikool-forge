/**
 * Token Usage Indicator Component
 * Shows real-time token usage with progress bar and warnings
 */

import { AlertTriangle, Info, Zap } from 'lucide-react';
import React from 'react';

export interface TokenUsage {
  current: number;
  limit: number;
  percentage: number;
  warningLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

interface TokenUsageIndicatorProps {
  usage: TokenUsage;
  isVisible?: boolean;
  className?: string;
}

export const TokenUsageIndicator: React.FC<TokenUsageIndicatorProps> = ({
  usage,
  isVisible = true,
  className = '',
}) => {
  if (!isVisible || usage.warningLevel === 'none') {
    return null;
  }

  const getProgressBarColor = (): string => {
    switch (usage.warningLevel) {
      case 'critical':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getBackgroundColor = (): string => {
    switch (usage.warningLevel) {
      case 'critical':
        return 'bg-red-500/10 border-red-500/30';
      case 'high':
        return 'bg-orange-500/10 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-500/10 border-yellow-500/30';
      case 'low':
        return 'bg-blue-500/10 border-blue-500/30';
      default:
        return 'bg-gray-500/10 border-gray-500/30';
    }
  };

  const getIcon = () => {
    switch (usage.warningLevel) {
      case 'critical':
      case 'high':
        return <AlertTriangle size={14} className="text-orange-500" />;
      case 'medium':
        return <Info size={14} className="text-yellow-500" />;
      case 'low':
        return <Zap size={14} className="text-blue-500" />;
      default:
        return null;
    }
  };

  const getMessage = (): string => {
    const remaining = usage.limit - usage.current;
    switch (usage.warningLevel) {
      case 'critical':
        return `Critical: ${remaining} tokens left`;
      case 'high':
        return `Warning: ${remaining} tokens left`;
      case 'medium':
        return `Notice: ${remaining} tokens left`;
      case 'low':
        return `Info: ${remaining} tokens left`;
      default:
        return '';
    }
  };

  return (
    <div className={`p-2 rounded-md border ${getBackgroundColor()} ${className}`}>
      <div className="flex items-center gap-2 mb-1">
        {getIcon()}
        <span className="text-xs font-medium text-vscode">{getMessage()}</span>
        <span className="text-xs text-vscode opacity-60">({usage.percentage.toFixed(1)}%)</span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-vscode rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${getProgressBarColor()}`}
          style={{ width: `${Math.min(usage.percentage, 100)}%` }}
        />
      </div>

      {/* Token count details */}
      <div className="flex justify-between text-xs text-vscode opacity-60 mt-1">
        <span>{usage.current.toLocaleString()} tokens</span>
        <span>{usage.limit.toLocaleString()} limit</span>
      </div>
    </div>
  );
};
