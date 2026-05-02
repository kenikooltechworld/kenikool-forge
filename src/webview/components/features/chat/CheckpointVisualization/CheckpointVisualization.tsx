/**
 * Checkpoint Visualization Component
 *
 * Displays checkpoint information in chat with completed tasks, pending tasks, and files modified.
 * Formats as collapsible sections for easy scanning with Lucide React icons.
 *
 * Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 12.6
 */

import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Lightbulb,
  Target,
  Terminal,
} from 'lucide-react';
import React, { useState } from 'react';

interface FileModification {
  path: string;
  operation: 'created' | 'modified' | 'deleted';
  description?: string;
}

interface CommandExecution {
  command: string;
  result?: string;
  success: boolean;
}

interface CheckpointData {
  id: string;
  timestamp: Date;
  taskDescription: string;
  completedSubtasks: string[];
  pendingSubtasks: string[];
  filesModified: FileModification[];
  commandsExecuted: CommandExecution[];
  keyDecisions: string[];
  importantFindings: string[];
  blockers: string[];
  estimatedCompletionPercentage: number;
}

interface CheckpointVisualizationProps {
  checkpoint: CheckpointData;
  isVisible?: boolean;
  className?: string;
}

interface CollapsibleSectionProps {
  title: string;
  icon: React.ReactNode;
  count?: number;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  isEmpty?: boolean;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon,
  count,
  children,
  defaultExpanded = false,
  isEmpty = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  if (isEmpty) {
    return null;
  }

  return (
    <div className="border border-vscode-input rounded-md">
      <button
        type="button"
        className="w-full flex items-center justify-between p-3 text-left hover:bg-vscode-input/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sm font-medium text-vscode">{title}</span>
          {count !== undefined && (
            <span className="text-xs bg-vscode-input px-2 py-0.5 rounded-full text-vscode opacity-70">
              {count}
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronDown size={16} className="text-vscode opacity-70" />
        ) : (
          <ChevronRight size={16} className="text-vscode opacity-70" />
        )}
      </button>

      {isExpanded && <div className="px-3 pb-3 border-t border-vscode-input">{children}</div>}
    </div>
  );
};

export const CheckpointVisualization: React.FC<CheckpointVisualizationProps> = ({
  checkpoint,
  isVisible = true,
  className = '',
}) => {
  if (!isVisible) {
    return null;
  }

  const formatTimestamp = (timestamp: Date): string => {
    return timestamp.toLocaleString();
  };

  const getOperationIcon = (operation: string) => {
    switch (operation) {
      case 'created':
        return <span className="text-green-500">+</span>;
      case 'modified':
        return <span className="text-blue-500">~</span>;
      case 'deleted':
        return <span className="text-red-500">-</span>;
      default:
        return <span className="text-gray-500">?</span>;
    }
  };

  const getOperationColor = (operation: string): string => {
    switch (operation) {
      case 'created':
        return 'text-green-500';
      case 'modified':
        return 'text-blue-500';
      case 'deleted':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className={`p-4 rounded-lg border border-vscode-input bg-vscode-input/10 ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Target size={18} className="text-blue-500" />
        <h3 className="text-base font-semibold text-vscode">Checkpoint Summary</h3>
        <div className="flex items-center gap-1 ml-auto text-xs text-vscode opacity-60">
          <Calendar size={12} />
          <span>{formatTimestamp(checkpoint.timestamp)}</span>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="mb-4 p-3 rounded-md bg-vscode-input/20">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-vscode">Progress</span>
          <span className="text-sm font-bold text-vscode">
            {checkpoint.estimatedCompletionPercentage}%
          </span>
        </div>
        <div className="w-full bg-vscode-input rounded-full h-2">
          <div
            className="h-2 rounded-full bg-blue-500 transition-all duration-300"
            style={{ width: `${checkpoint.estimatedCompletionPercentage}%` }}
          />
        </div>
        <p className="text-xs text-vscode opacity-70 mt-2">{checkpoint.taskDescription}</p>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {/* Completed Tasks */}
        <CollapsibleSection
          title="Completed Tasks"
          icon={<CheckCircle size={16} className="text-green-500" />}
          count={checkpoint.completedSubtasks.length}
          defaultExpanded={true}
          isEmpty={checkpoint.completedSubtasks.length === 0}
        >
          <div className="mt-2 space-y-1">
            {checkpoint.completedSubtasks.map((task, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <CheckCircle size={14} className="text-green-500 mt-0.5 shrink-0" />
                <span className="text-vscode">{task}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Pending Tasks */}
        <CollapsibleSection
          title="Pending Tasks"
          icon={<Clock size={16} className="text-orange-500" />}
          count={checkpoint.pendingSubtasks.length}
          defaultExpanded={true}
          isEmpty={checkpoint.pendingSubtasks.length === 0}
        >
          <div className="mt-2 space-y-1">
            {checkpoint.pendingSubtasks.map((task, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <Clock size={14} className="text-orange-500 mt-0.5 shrink-0" />
                <span className="text-vscode">{task}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Files Modified */}
        <CollapsibleSection
          title="Files Modified"
          icon={<FileText size={16} className="text-blue-500" />}
          count={checkpoint.filesModified.length}
          isEmpty={checkpoint.filesModified.length === 0}
        >
          <div className="mt-2 space-y-2">
            {checkpoint.filesModified.map((file, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                {getOperationIcon(file.operation)}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-vscode-input px-1 py-0.5 rounded font-mono">
                      {file.path}
                    </code>
                    <span
                      className={`text-xs uppercase font-medium ${getOperationColor(file.operation)}`}
                    >
                      {file.operation}
                    </span>
                  </div>
                  {file.description && (
                    <p className="text-xs text-vscode opacity-60 mt-1">{file.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Commands Executed */}
        <CollapsibleSection
          title="Commands Executed"
          icon={<Terminal size={16} className="text-purple-500" />}
          count={checkpoint.commandsExecuted.length}
          isEmpty={checkpoint.commandsExecuted.length === 0}
        >
          <div className="mt-2 space-y-2">
            {checkpoint.commandsExecuted.map((cmd, index) => (
              <div key={index} className="text-sm">
                <div className="flex items-center gap-2">
                  <span className={cmd.success ? 'text-green-500' : 'text-red-500'}>
                    {cmd.success ? '[CHECK]' : '✗'}
                  </span>
                  <code className="text-xs bg-vscode-input px-2 py-1 rounded font-mono flex-1">
                    {cmd.command}
                  </code>
                </div>
                {cmd.result && (
                  <p className="text-xs text-vscode opacity-60 mt-1 ml-6">
                    {cmd.result.substring(0, 100)}
                    {cmd.result.length > 100 && '...'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Blockers */}
        <CollapsibleSection
          title="Blockers & Issues"
          icon={<AlertTriangle size={16} className="text-red-500" />}
          count={checkpoint.blockers.length}
          isEmpty={checkpoint.blockers.length === 0}
        >
          <div className="mt-2 space-y-1">
            {checkpoint.blockers.map((blocker, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <AlertTriangle size={14} className="text-red-500 mt-0.5 shrink-0" />
                <span className="text-vscode">{blocker}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Key Decisions */}
        <CollapsibleSection
          title="Key Decisions"
          icon={<Target size={16} className="text-indigo-500" />}
          count={checkpoint.keyDecisions.length}
          isEmpty={checkpoint.keyDecisions.length === 0}
        >
          <div className="mt-2 space-y-1">
            {checkpoint.keyDecisions.map((decision, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <Target size={14} className="text-indigo-500 mt-0.5 shrink-0" />
                <span className="text-vscode">{decision}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Important Findings */}
        <CollapsibleSection
          title="Important Findings"
          icon={<Lightbulb size={16} className="text-yellow-500" />}
          count={checkpoint.importantFindings.length}
          isEmpty={checkpoint.importantFindings.length === 0}
        >
          <div className="mt-2 space-y-1">
            {checkpoint.importantFindings.map((finding, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <Lightbulb size={14} className="text-yellow-500 mt-0.5 shrink-0" />
                <span className="text-vscode">{finding}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-vscode-input">
        <p className="text-xs text-vscode opacity-50 text-center">
          Checkpoint ID: <code className="font-mono">{checkpoint.id}</code>
        </p>
      </div>
    </div>
  );
};
