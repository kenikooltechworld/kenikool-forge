/**
 * ExecutionProgress Component Types
 * Type definitions for task execution progress display
 */

/**
 * Execution status
 */
export type ExecutionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'stopped';

/**
 * Task status
 */
export type TaskStatus =
  | 'not_started'
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'skipped';

/**
 * Task progress information
 */
export interface TaskProgress {
  id: string;
  description: string;
  status: TaskStatus;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
  error?: string;
  subtasks?: TaskProgress[];
}

/**
 * Execution log entry
 */
export interface LogEntry {
  timestamp: Date;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  taskId?: string;
}

/**
 * Execution state
 */
export interface ExecutionState {
  specId: string;
  status: ExecutionStatus;
  currentTask: TaskProgress | null;
  tasks: TaskProgress[];
  completedCount: number;
  failedCount: number;
  totalCount: number;
  startTime?: Date;
  endTime?: Date;
  estimatedTimeRemaining?: number;
  logs: LogEntry[];
}

/**
 * ExecutionProgress component props
 */
export interface ExecutionProgressProps {
  specId: string;
  onClose?: () => void;
}

/**
 * ProgressBar component props
 */
export interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  showPercentage?: boolean;
}

/**
 * TaskList component props
 */
export interface TaskListProps {
  tasks: TaskProgress[];
  currentTaskId?: string;
  onTaskClick?: (task: TaskProgress) => void;
}

/**
 * ExecutionLog component props
 */
export interface ExecutionLogProps {
  logs: LogEntry[];
  maxHeight?: string;
}

/**
 * ExecutionControls component props
 */
export interface ExecutionControlsProps {
  status: ExecutionStatus;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  disabled?: boolean;
}
