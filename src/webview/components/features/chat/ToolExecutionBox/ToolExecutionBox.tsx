/**
 * Tool Execution Box Component
 * Displays tool execution status with collapsible steps
 * Following AIML pattern for structured tool execution display
 */

import { ToolExecutionStep } from '@/shared/types';
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Circle,
  Database,
  FileCode,
  FileEdit,
  FilePlus,
  FolderOpen,
  Move,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';

interface ToolExecutionBoxProps {
  title: string;
  steps: ToolExecutionStep[];
}

const getIconForTitle = (title: string) => {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('read')) return <FileCode size={16} />;
  if (lowerTitle.includes('edit') || lowerTitle.includes('replace')) return <FileEdit size={16} />;
  if (lowerTitle.includes('creat') || lowerTitle.includes('accept')) return <FilePlus size={16} />;
  if (lowerTitle.includes('delet')) return <Trash2 size={16} />;
  if (lowerTitle.includes('list') || lowerTitle.includes('directory'))
    return <FolderOpen size={16} />;
  if (lowerTitle.includes('search')) return <Search size={16} />;
  if (lowerTitle.includes('command') || lowerTitle.includes('ran')) return <Terminal size={16} />;
  if (lowerTitle.includes('diagnostic') || lowerTitle.includes('check'))
    return <AlertCircle size={16} />;
  if (lowerTitle.includes('renam')) return <RefreshCw size={16} />;
  if (lowerTitle.includes('mov')) return <Move size={16} />;
  if (lowerTitle.includes('context') || lowerTitle.includes('prepar'))
    return <Database size={16} />;

  return <FileCode size={16} />;
};

export const ToolExecutionBox: React.FC<ToolExecutionBoxProps> = ({ title, steps }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const icon = getIconForTitle(title);

  return (
    <div className="mb-3 rounded-lg border border-blue-500/30 bg-blue-500/5 overflow-hidden max-w-[85%]">
      {/* Header - Clickable to collapse/expand */}
      <div
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="px-3.5 py-2.5 bg-blue-500/10 border-b border-blue-500/30 flex items-center gap-2 text-sm font-semibold text-vscode cursor-pointer select-none hover:bg-blue-500/15 transition-colors"
      >
        <span className="flex items-center text-blue-400">
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </span>
        <span className="flex items-center text-blue-400">{icon}</span>
        <span>{title}</span>
      </div>

      {/* Steps - Only show when not collapsed */}
      {!isCollapsed && steps.length > 0 && (
        <div className="px-3.5 py-3">
          <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
            {steps.map((step, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-vscode">
                <span
                  className={`flex items-center mt-0.5 ${
                    step.completed ? 'text-blue-400' : 'text-vscode opacity-50'
                  }`}
                >
                  {step.completed ? <CheckCircle size={14} /> : <Circle size={14} />}
                </span>
                <span className={`flex-1 leading-relaxed ${step.completed ? '' : 'opacity-70'}`}>
                  {step.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
