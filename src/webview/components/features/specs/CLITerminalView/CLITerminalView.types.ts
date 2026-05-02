export interface CLICommand {
  id: string;
  command: string;
  timestamp: Date;
  status: 'pending' | 'running' | 'success' | 'error';
  output: string;
  exitCode?: number;
}

export interface CLITerminalViewProps {
  commands: CLICommand[];
  isRunning?: boolean;
  onCommandExecute?: (command: string) => void;
  onClear?: () => void;
  isLoading?: boolean;
}

export interface CommandLineProps {
  onExecute: (command: string) => void;
  isRunning: boolean;
}

export interface CommandOutputProps {
  command: CLICommand;
  isExpanded: boolean;
  onToggle: () => void;
}

export interface ProgressIndicatorProps {
  isRunning: boolean;
  commandCount: number;
}

export interface CommandHistoryProps {
  commands: CLICommand[];
  onCommandSelect: (command: string) => void;
}
