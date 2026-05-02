/**
 * Tool Status Card Component
 * Shows tool execution status with modern UX
 * Following 2026 AI streaming UX best practices
 */

import {
  AlertCircle,
  CheckCircle,
  Clock,
  Code,
  FileText,
  Loader2,
  Search,
  Terminal,
} from 'lucide-react';
import React from 'react';

export interface ToolStatusCardProps {
  toolName: string;
  status: 'starting' | 'in_progress' | 'completed' | 'error';
  announcement: string;
  progress?: number;
  metadata?: {
    filePath?: string;
    operation?: string;
    duration?: number;
    error?: string;
  };
  className?: string;
}

export const ToolStatusCard: React.FC<ToolStatusCardProps> = ({
  toolName,
  status,
  announcement,
  progress,
  metadata,
  className = '',
}) => {
  const getToolIcon = () => {
    const iconClass = 'w-4 h-4';

    if (toolName.includes('read') || toolName.includes('write') || toolName.includes('file')) {
      return <FileText className={iconClass} />;
    }
    if (toolName.includes('search') || toolName.includes('grep')) {
      return <Search className={iconClass} />;
    }
    if (toolName.includes('execute') || toolName.includes('command')) {
      return <Terminal className={iconClass} />;
    }
    if (toolName.includes('analyze') || toolName.includes('code')) {
      return <Code className={iconClass} />;
    }

    return <Code className={iconClass} />;
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'starting':
      case 'in_progress':
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'starting':
      case 'in_progress':
        return 'border-blue-500/30 bg-blue-500/5';
      case 'completed':
        return 'border-green-500/30 bg-green-500/5';
      case 'error':
        return 'border-red-500/30 bg-red-500/5';
      default:
        return 'border-gray-500/30 bg-gray-500/5';
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div
      className={`
        flex items-center gap-3 p-3 rounded-lg border
        ${getStatusColor()}
        transition-all duration-300 ease-in-out
        ${className}
      `}
      role="status"
      aria-live="polite"
      aria-label={announcement}
    >
      {/* Tool Icon */}
      <div className="flex-shrink-0 text-vscode-foreground/70">{getToolIcon()}</div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-vscode-foreground truncate">
            {announcement}
          </span>
          {getStatusIcon()}
        </div>

        {/* File path or additional info */}
        {metadata?.filePath && (
          <div className="text-xs text-vscode-foreground/60 truncate mt-1">{metadata.filePath}</div>
        )}

        {/* Progress bar */}
        {progress !== undefined && status === 'in_progress' && (
          <div className="mt-2">
            <div className="w-full bg-vscode-background rounded-full h-1.5">
              <div
                className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
              />
            </div>
            <div className="text-xs text-vscode-foreground/60 mt-1">{Math.round(progress)}%</div>
          </div>
        )}

        {/* Duration for completed tasks */}
        {status === 'completed' && metadata?.duration && (
          <div className="flex items-center gap-1 mt-1 text-xs text-vscode-foreground/60">
            <Clock className="w-3 h-3" />
            <span>{formatDuration(metadata.duration)}</span>
          </div>
        )}

        {/* Error message */}
        {status === 'error' && metadata?.error && (
          <div className="text-xs text-red-400 mt-1 truncate">{metadata.error}</div>
        )}
      </div>
    </div>
  );
};

export default ToolStatusCard;
