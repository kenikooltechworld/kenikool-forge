import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Clock,
  Copy,
  Play,
  Terminal,
  Trash2,
} from 'lucide-react';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FixedSizeList as List } from 'react-window';
import {
  CLITerminalViewProps,
  CommandHistoryProps,
  CommandLineProps,
  CommandOutputProps,
  ProgressIndicatorProps,
} from './CLITerminalView.types';

/**
 * CommandOutput - Individual command with output
 */
const CommandOutput: React.FC<CommandOutputProps> = React.memo(
  ({ command, isExpanded, onToggle }) => {
    const statusConfig = {
      pending: { icon: Clock, color: 'text-gray-500', bg: 'bg-gray-100' },
      running: { icon: Terminal, color: 'text-blue-500', bg: 'bg-blue-100' },
      success: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100' },
      error: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-100' },
    };

    const config = statusConfig[command.status];
    const IconComponent = config.icon;

    const handleCopy = useCallback(() => {
      navigator.clipboard.writeText(command.output);
    }, [command.output]);

    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
        <button
          onClick={onToggle}
          className="w-full p-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
          aria-expanded={isExpanded}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <IconComponent className={`w-4 h-4 ${config.color} flex-shrink-0`} />
            <div className="text-left flex-1 min-w-0">
              <p className="text-sm font-mono text-gray-900 truncate">{command.command}</p>
              <p className="text-xs text-gray-500">{command.timestamp.toLocaleTimeString()}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`px-2 py-1 rounded text-xs font-medium ${config.bg} ${config.color}`}>
              {command.status}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {isExpanded && (
          <div className="border-t border-gray-200 bg-gray-900 p-3">
            <div className="flex items-start justify-between gap-2 mb-2">
              <p className="text-xs text-gray-400">Output</p>
              <button
                onClick={handleCopy}
                className="p-1 hover:bg-gray-800 rounded transition-colors"
                title="Copy output"
              >
                <Copy className="w-3.5 h-3.5 text-gray-400" />
              </button>
            </div>

            <pre className="text-xs text-green-400 font-mono overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap break-words">
              {command.output || '(no output)'}
            </pre>

            {command.exitCode !== undefined && (
              <p
                className={`text-xs mt-2 ${command.exitCode === 0 ? 'text-green-400' : 'text-red-400'}`}
              >
                Exit code: {command.exitCode}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
);

CommandOutput.displayName = 'CommandOutput';

/**
 * CommandLine - Input for executing commands
 */
const CommandLine: React.FC<CommandLineProps> = React.memo(({ onExecute, isRunning }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (input.trim() && !isRunning) {
        onExecute(input);
        setInput('');
        inputRef.current?.focus();
      }
    },
    [input, isRunning, onExecute]
  );

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="flex-1 relative">
        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
          $
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Enter command..."
          disabled={isRunning}
          className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          aria-label="Command input"
        />
      </div>

      <button
        type="submit"
        disabled={isRunning || !input.trim()}
        className="px-3 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      >
        <Play className="w-4 h-4" />
        <span className="hidden sm:inline">Execute</span>
      </button>
    </form>
  );
});

CommandLine.displayName = 'CommandLine';

/**
 * ProgressIndicator - Shows execution progress
 */
const ProgressIndicator: React.FC<ProgressIndicatorProps> = React.memo(
  ({ isRunning, commandCount }) => {
    if (!isRunning) return null;

    return (
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
        <p className="text-sm text-blue-900">Executing command {commandCount}...</p>
      </div>
    );
  }
);

ProgressIndicator.displayName = 'ProgressIndicator';

/**
 * CommandHistory - Shows command history for quick access
 */
const CommandHistory: React.FC<CommandHistoryProps> = React.memo(
  ({ commands, onCommandSelect }) => {
    const successCommands = useMemo(
      () => commands.filter(c => c.status === 'success').slice(-5),
      [commands]
    );

    if (successCommands.length === 0) {
      return <div className="p-3 text-center text-gray-500 text-sm">No command history</div>;
    }

    return (
      <div className="space-y-1">
        {successCommands.map((cmd, idx) => (
          <button
            key={idx}
            onClick={() => onCommandSelect(cmd.command)}
            className="w-full text-left px-3 py-2 rounded hover:bg-gray-100 transition-colors text-sm font-mono text-gray-700 truncate"
            title={cmd.command}
          >
            {cmd.command}
          </button>
        ))}
      </div>
    );
  }
);

CommandHistory.displayName = 'CommandHistory';

/**
 * CLITerminalView - Main terminal component for CLI scaffolding
 */
export const CLITerminalView: React.FC<CLITerminalViewProps> = React.memo(
  ({ commands, isRunning = false, onCommandExecute, onClear, isLoading = false }) => {
    const [expandedCommands, setExpandedCommands] = useState<Set<string>>(new Set());
    const [showHistory, setShowHistory] = useState(false);
    const listRef = useRef<List>(null);

    const toggleCommand = useCallback((commandId: string) => {
      setExpandedCommands(prev => {
        const next = new Set(prev);
        if (next.has(commandId)) {
          next.delete(commandId);
        } else {
          next.add(commandId);
        }
        return next;
      });
    }, []);

    const handleCommandExecute = useCallback(
      (command: string) => {
        onCommandExecute?.(command);
      },
      [onCommandExecute]
    );

    const handleClear = useCallback(() => {
      setExpandedCommands(new Set());
      onClear?.();
    }, [onClear]);

    const handleCommandSelect = useCallback(
      (command: string) => {
        handleCommandExecute(command);
        setShowHistory(false);
      },
      [handleCommandExecute]
    );

    const successCount = useMemo(
      () => commands.filter(c => c.status === 'success').length,
      [commands]
    );
    const errorCount = useMemo(() => commands.filter(c => c.status === 'error').length, [commands]);

    const Row = useCallback(
      ({ index, style }: { index: number; style: React.CSSProperties }) => {
        const command = commands[index];
        return (
          <div style={style} className="px-4 py-2">
            <CommandOutput
              command={command}
              isExpanded={expandedCommands.has(command.id)}
              onToggle={() => toggleCommand(command.id)}
            />
          </div>
        );
      },
      [commands, expandedCommands, toggleCommand]
    );

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Terminal className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Loading terminal...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">CLI Terminal</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-600">
              {successCount} success, {errorCount} error{errorCount !== 1 ? 's' : ''}
            </span>
            <button
              onClick={handleClear}
              disabled={commands.length === 0}
              className="p-1.5 hover:bg-gray-100 rounded transition-colors disabled:opacity-50"
              title="Clear terminal"
            >
              <Trash2 className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Progress Indicator */}
        <ProgressIndicator isRunning={isRunning} commandCount={commands.length + 1} />

        {/* Command Input */}
        <CommandLine onExecute={handleCommandExecute} isRunning={isRunning} />

        {/* Command History Toggle */}
        {commands.length > 0 && (
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            {showHistory ? 'Hide' : 'Show'} command history
          </button>
        )}

        {/* Command History */}
        {showHistory && (
          <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <p className="text-xs font-semibold text-gray-700 mb-2">Recent Successful Commands</p>
            <CommandHistory commands={commands} onCommandSelect={handleCommandSelect} />
          </div>
        )}

        {/* Commands List */}
        {commands.length > 0 ? (
          <div className="flex-1 border border-gray-200 rounded-lg overflow-hidden bg-white">
            <List
              ref={listRef}
              height={400}
              itemCount={commands.length}
              itemSize={120}
              width="100%"
              role="list"
              aria-label="Command output list"
            >
              {Row}
            </List>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center border border-gray-200 rounded-lg bg-gray-50">
            <div className="text-center">
              <Terminal className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">No commands executed yet</p>
              <p className="text-xs text-gray-500 mt-1">Enter a command above to get started</p>
            </div>
          </div>
        )}

        {/* Stats Footer */}
        {commands.length > 0 && (
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2 bg-gray-50 rounded border border-gray-200">
              <p className="text-gray-600">Total Commands</p>
              <p className="font-semibold text-gray-900">{commands.length}</p>
            </div>
            <div className="p-2 bg-green-50 rounded border border-green-200">
              <p className="text-green-700">Successful</p>
              <p className="font-semibold text-green-900">{successCount}</p>
            </div>
            <div className="p-2 bg-red-50 rounded border border-red-200">
              <p className="text-red-700">Failed</p>
              <p className="font-semibold text-red-900">{errorCount}</p>
            </div>
          </div>
        )}
      </div>
    );
  }
);

CLITerminalView.displayName = 'CLITerminalView';
