import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLICommand, CLITerminalView } from './CLITerminalView';

describe('CLITerminalView', () => {
  let mockCommands: CLICommand[];

  beforeEach(() => {
    mockCommands = [
      {
        id: 'cmd-1',
        command: 'npm install',
        timestamp: new Date(Date.now() - 5000),
        status: 'success',
        output: 'added 150 packages',
        exitCode: 0,
      },
      {
        id: 'cmd-2',
        command: 'npm run build',
        timestamp: new Date(Date.now() - 2000),
        status: 'running',
        output: 'Building...',
      },
      {
        id: 'cmd-3',
        command: 'npm test',
        timestamp: new Date(),
        status: 'error',
        output: 'Test failed',
        exitCode: 1,
      },
    ];
  });

  it('renders CLI terminal with title', () => {
    render(<CLITerminalView commands={mockCommands} />);

    expect(screen.getByText('CLI Terminal')).toBeInTheDocument();
  });

  it('displays all commands', () => {
    render(<CLITerminalView commands={mockCommands} />);

    expect(screen.getByText('npm install')).toBeInTheDocument();
    expect(screen.getByText('npm run build')).toBeInTheDocument();
    expect(screen.getByText('npm test')).toBeInTheDocument();
  });

  it('shows command status badges', () => {
    render(<CLITerminalView commands={mockCommands} />);

    expect(screen.getByText('success')).toBeInTheDocument();
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('error')).toBeInTheDocument();
  });

  it('expands command to show output when clicked', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const firstCommand = screen.getByText('npm install').closest('button');
    fireEvent.click(firstCommand!);

    expect(screen.getByText('added 150 packages')).toBeInTheDocument();
  });

  it('displays exit code for completed commands', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const firstCommand = screen.getByText('npm install').closest('button');
    fireEvent.click(firstCommand!);

    expect(screen.getByText('Exit code: 0')).toBeInTheDocument();
  });

  it('shows command statistics', () => {
    render(<CLITerminalView commands={mockCommands} />);

    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('allows executing new commands', () => {
    const onCommandExecute = vi.fn();
    render(<CLITerminalView commands={mockCommands} onCommandExecute={onCommandExecute} />);

    const input = screen.getByPlaceholderText('Enter command...');
    fireEvent.change(input, { target: { value: 'npm start' } });

    const executeButton = screen.getByRole('button', { name: /Execute/i });
    fireEvent.click(executeButton);

    expect(onCommandExecute).toHaveBeenCalledWith('npm start');
  });

  it('clears input after command execution', () => {
    render(<CLITerminalView commands={mockCommands} onCommandExecute={vi.fn()} />);

    const input = screen.getByPlaceholderText('Enter command...') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'npm start' } });

    const executeButton = screen.getByRole('button', { name: /Execute/i });
    fireEvent.click(executeButton);

    expect(input.value).toBe('');
  });

  it('disables execute button when input is empty', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const executeButton = screen.getByRole('button', { name: /Execute/i });
    expect(executeButton).toBeDisabled();
  });

  it('disables input when running', () => {
    render(<CLITerminalView commands={mockCommands} isRunning={true} />);

    const input = screen.getByPlaceholderText('Enter command...');
    expect(input).toBeDisabled();
  });

  it('shows progress indicator when running', () => {
    render(<CLITerminalView commands={mockCommands} isRunning={true} />);

    expect(screen.getByText(/Executing command/)).toBeInTheDocument();
  });

  it('displays command history', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const historyButton = screen.getByText(/Show command history/);
    fireEvent.click(historyButton);

    expect(screen.getByText('Recent Successful Commands')).toBeInTheDocument();
  });

  it('allows selecting from command history', () => {
    const onCommandExecute = vi.fn();
    render(<CLITerminalView commands={mockCommands} onCommandExecute={onCommandExecute} />);

    const historyButton = screen.getByText(/Show command history/);
    fireEvent.click(historyButton);

    const historyCommand = screen.getByText('npm install').closest('button');
    fireEvent.click(historyCommand!);

    expect(onCommandExecute).toHaveBeenCalledWith('npm install');
  });

  it('shows loading state when isLoading is true', () => {
    render(<CLITerminalView commands={mockCommands} isLoading={true} />);

    expect(screen.getByText('Loading terminal...')).toBeInTheDocument();
  });

  it('displays empty state when no commands', () => {
    render(<CLITerminalView commands={[]} />);

    expect(screen.getByText('No commands executed yet')).toBeInTheDocument();
  });

  it('allows clearing terminal', () => {
    const onClear = vi.fn();
    render(<CLITerminalView commands={mockCommands} onClear={onClear} />);

    const clearButton = screen.getByRole('button', { name: /Clear terminal/i });
    fireEvent.click(clearButton);

    expect(onClear).toHaveBeenCalled();
  });

  it('shows timestamps for commands', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const timestamps = screen.getAllByText(/\d{1,2}:\d{2}:\d{2}/);
    expect(timestamps.length).toBeGreaterThan(0);
  });

  it('displays success and error counts', () => {
    render(<CLITerminalView commands={mockCommands} />);

    expect(screen.getByText('1 success, 1 error')).toBeInTheDocument();
  });

  it('allows copying command output', () => {
    const clipboardSpy = vi.spyOn(navigator.clipboard, 'writeText');

    render(<CLITerminalView commands={mockCommands} />);

    const firstCommand = screen.getByText('npm install').closest('button');
    fireEvent.click(firstCommand!);

    const copyButton = screen.getByRole('button', { name: /Copy output/i });
    fireEvent.click(copyButton);

    expect(clipboardSpy).toHaveBeenCalledWith('added 150 packages');
  });

  it('is accessible with proper ARIA labels', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const input = screen.getByLabelText('Command input');
    expect(input).toBeInTheDocument();
  });

  it('toggles command expansion', () => {
    const { rerender } = render(<CLITerminalView commands={mockCommands} />);

    const firstCommand = screen.getByText('npm install').closest('button');
    fireEvent.click(firstCommand!);

    expect(screen.getByText('added 150 packages')).toBeInTheDocument();

    fireEvent.click(firstCommand!);

    rerender(<CLITerminalView commands={mockCommands} />);
  });

  it('shows command status colors', () => {
    render(<CLITerminalView commands={mockCommands} />);

    const successBadge = screen.getByText('success');
    expect(successBadge).toHaveClass('text-green-500');

    const errorBadge = screen.getByText('error');
    expect(errorBadge).toHaveClass('text-red-500');
  });
});
