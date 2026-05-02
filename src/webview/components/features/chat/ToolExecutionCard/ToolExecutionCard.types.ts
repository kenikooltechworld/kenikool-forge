/**
 * Tool execution card types
 */

export interface ToolExecution {
  id: string;
  toolName: string;
  arguments: Record<string, any>;
  status: 'pending' | 'success' | 'error';
  result?: any;
  error?: string;
  timestamp: Date;
}

export interface ToolExecutionCardProps {
  execution: ToolExecution;
  onCollapse?: (id: string) => void;
  isCollapsed?: boolean;
}
