/**
 * Tool execution card component
 *
 * Displays visual feedback for AI tool executions (file operations, commands, etc.)
 * Inspired by Kiro's tool execution UI
 */

import {
  Check,
  ChevronDown,
  ChevronRight,
  FileEdit,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { ToolExecutionCardProps } from './ToolExecutionCard.types';

export const ToolExecutionCard: React.FC<ToolExecutionCardProps> = ({
  execution,
  onCollapse,
  isCollapsed: initialCollapsed = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);

  const toggleCollapse = (): void => {
    setIsCollapsed(!isCollapsed);
    onCollapse?.(execution.id);
  };

  // Get icon based on tool name
  const getToolIcon = (): React.ReactNode => {
    const toolName = execution.toolName.toLowerCase();

    if (toolName.includes('read') || toolName.includes('get')) {
      return <FileText size={14} />;
    }
    if (toolName.includes('write') || toolName.includes('create') || toolName.includes('update')) {
      return <FileEdit size={14} />;
    }
    if (toolName.includes('delete') || toolName.includes('remove')) {
      return <Trash2 size={14} />;
    }
    if (toolName.includes('search') || toolName.includes('find') || toolName.includes('grep')) {
      return <Search size={14} />;
    }
    if (toolName.includes('execute') || toolName.includes('command') || toolName.includes('run')) {
      return <Terminal size={14} />;
    }
    if (toolName.includes('list') || toolName.includes('directory')) {
      return <FolderOpen size={14} />;
    }

    return <Terminal size={14} />;
  };

  // Get human-readable title
  const getTitle = (): string => {
    const toolName = execution.toolName;
    const args = execution.arguments;

    // File operations
    if (toolName === 'read_file' && args.path) {
      return `Reading ${args.path}`;
    }
    if (toolName === 'write_file' && args.path) {
      return `Writing to ${args.path}`;
    }
    if (toolName === 'str_replace' && args.path) {
      return `Editing ${args.path}`;
    }
    if (toolName === 'delete_file' && args.targetFile) {
      return `Deleting ${args.targetFile}`;
    }

    // Directory operations
    if (toolName === 'list_directory' && args.path) {
      return `Listing ${args.path}`;
    }

    // Search operations
    if (toolName === 'grep_search') {
      return `Searching for "${args.query}"`;
    }
    if (toolName === 'file_search' && args.query) {
      return `Finding files matching "${args.query}"`;
    }

    // Command execution
    if (toolName === 'execute_command' && args.command) {
      return `Running: ${args.command}`;
    }

    // Default: capitalize and format tool name
    return toolName
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Get status icon
  const getStatusIcon = (): React.ReactNode => {
    if (execution.status === 'pending') {
      return <Loader2 size={14} className="animate-spin text-blue-500" />;
    }
    if (execution.status === 'success') {
      return <Check size={14} className="text-green-500" />;
    }
    if (execution.status === 'error') {
      return <X size={14} className="text-red-500" />;
    }
    return null;
  };

  // Format result for display
  const formatResult = (): string => {
    if (execution.error) {
      return execution.error;
    }

    if (!execution.result) {
      return 'No output';
    }

    if (typeof execution.result === 'string') {
      return execution.result;
    }

    return JSON.stringify(execution.result, null, 2);
  };

  const resultText = formatResult();
  const shouldTruncate = resultText.length > 500;
  const displayText =
    isCollapsed && shouldTruncate ? resultText.substring(0, 500) + '...' : resultText;

  return (
    <div className="my-2 border border-vscode rounded-md overflow-hidden bg-vscode">
      {/* Header */}
      <div
        className="flex items-center gap-2 p-2 bg-vscode hover:bg-vscode-hover cursor-pointer transition-colors"
        onClick={toggleCollapse}
      >
        {/* Collapse icon */}
        <button className="shrink-0 text-vscode opacity-70 hover:opacity-100">
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </button>

        {/* Status icon */}
        <div className="shrink-0">{getStatusIcon()}</div>

        {/* Tool icon */}
        <div className="shrink-0 text-vscode opacity-70">{getToolIcon()}</div>

        {/* Title */}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-vscode truncate block">{getTitle()}</span>
        </div>

        {/* Timestamp */}
        <div className="shrink-0 text-xs text-vscode opacity-50">
          {new Date(execution.timestamp).toLocaleTimeString()}
        </div>
      </div>

      {/* Body - collapsible */}
      {!isCollapsed && (
        <div className="p-3 border-t border-vscode">
          {execution.status === 'pending' ? (
            <div className="flex items-center gap-2 text-sm text-vscode opacity-70">
              <Loader2 size={12} className="animate-spin" />
              <span>Executing...</span>
            </div>
          ) : (
            <div className="text-sm">
              {execution.status === 'error' ? (
                <div className="text-red-500 font-mono whitespace-pre-wrap">{displayText}</div>
              ) : (
                <div className="text-vscode font-mono whitespace-pre-wrap text-xs opacity-80">
                  {displayText}
                </div>
              )}

              {shouldTruncate && (
                <button
                  className="mt-2 text-xs text-kf-primary hover:underline"
                  onClick={e => {
                    e.stopPropagation();
                    setIsCollapsed(!isCollapsed);
                  }}
                >
                  {isCollapsed ? 'Show more' : 'Show less'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
