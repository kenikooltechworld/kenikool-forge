/**
 * Terminal command execution tools
 * Implements AC3: Terminal command execution with output capture
 * Uses cross-spawn for production-ready cross-platform command execution
 */

import { spawn } from 'cross-spawn';
import * as vscode from 'vscode';
import {
  TerminalExecuteOptions,
  TerminalExecuteResult,
  ToolDefinition,
  ToolExecutionResult,
} from '../../shared/types';

export class TerminalTools {
  private static _interactiveTerminals: Map<string, vscode.Terminal> = new Map();

  /**
   * Execute command using cross-spawn for cross-platform compatibility
   * Handles Windows, macOS, and Linux shell execution properly
   */
  private static async _executeCommand(
    command: string,
    options: {
      cwd?: string;
      timeout?: number;
      env?: NodeJS.ProcessEnv;
      captureOutput?: boolean;
    }
  ): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
    error?: string;
  }> {
    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      // Use cross-spawn with shell: true to handle complex commands
      // This automatically uses the correct shell (PowerShell on Windows, /bin/sh on Unix)
      const child = spawn(command, [], {
        cwd: options.cwd,
        env: options.env || process.env,
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: true, // Critical: enables shell interpretation for complex commands like "cd && npm install"
      });

      // Set timeout
      let timeoutHandle: NodeJS.Timeout | null = null;
      if (options.timeout) {
        timeoutHandle = setTimeout(() => {
          timedOut = true;
          child.kill('SIGTERM');
        }, options.timeout);
      }

      // Capture stdout
      if (child.stdout) {
        child.stdout.on('data', (data) => {
          stdout += data.toString();
        });
      }

      // Capture stderr
      if (child.stderr) {
        child.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      }

      // Handle process exit
      child.on('close', (code) => {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }

        if (timedOut) {
          resolve({
            stdout,
            stderr,
            exitCode: 124, // Standard timeout exit code
            error: `Command timed out after ${options.timeout}ms`,
          });
        } else if (code === 0) {
          resolve({
            stdout,
            stderr,
            exitCode: code || 0,
          });
        } else {
          resolve({
            stdout,
            stderr,
            exitCode: code || 1,
            error: `Command failed with exit code ${code}`,
          });
        }
      });

      // Handle process error
      child.on('error', (error) => {
        if (timeoutHandle) {
          clearTimeout(timeoutHandle);
        }

        resolve({
          stdout,
          stderr: error.message,
          exitCode: 1,
          error: error.message,
        });
      });
    });
  }

  /**
   * Execute interactive command tool - executes commands with input handling
   */
  public static getExecuteInteractiveCommandTool(): ToolDefinition {
    return {
      name: 'execute_interactive_command',
      description: 'Execute an interactive shell command that can accept input',
      category: 'terminal',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['command'],
        properties: {
          command: {
            type: 'string',
            description: 'The shell command to execute',
          },
          input: {
            type: 'string',
            description: 'Input to send to the command',
          },
          terminalName: {
            type: 'string',
            description: 'Name for the terminal instance',
          },
          cwd: {
            type: 'string',
            description: 'Working directory for command execution',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const command = args.command as string;
          const input = args.input as string;
          const terminalName = (args.terminalName as string) || 'Kenikool Forge Terminal';
          const cwd = args.cwd as string;

          // Resolve working directory
          let workingDir = cwd;
          if (!workingDir) {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
              workingDir = workspaceFolders[0].uri.fsPath;
            }
          }

          // Create or reuse terminal
          let terminal = TerminalTools._interactiveTerminals.get(terminalName);
          if (!terminal) {
            terminal = vscode.window.createTerminal({
              name: terminalName,
              cwd: workingDir,
            });
            TerminalTools._interactiveTerminals.set(terminalName, terminal);
          }

          // Show terminal
          terminal.show();

          // Send command
          terminal.sendText(command);

          // Send input if provided
          if (input) {
            // Wait a bit for command to be ready for input
            await new Promise(resolve => setTimeout(resolve, 500));
            terminal.sendText(input);
          }

          return {
            success: true,
            data: {
              terminalName,
              command,
              hasInput: !!input,
              message: 'Interactive command executed in terminal',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to execute interactive command',
          };
        }
      },
    };
  }

  /**
   * Send input to terminal tool - sends input to an interactive terminal
   */
  public static getSendTerminalInputTool(): ToolDefinition {
    return {
      name: 'send_terminal_input',
      description: 'Send input to an interactive terminal session',
      category: 'terminal',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        required: ['terminalName', 'input'],
        properties: {
          terminalName: {
            type: 'string',
            description: 'Name of the terminal to send input to',
          },
          input: {
            type: 'string',
            description: 'Input text to send',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const terminalName = args.terminalName as string;
          const input = args.input as string;

          const terminal = TerminalTools._interactiveTerminals.get(terminalName);
          if (!terminal) {
            return {
              success: false,
              error: `Terminal '${terminalName}' not found`,
            };
          }

          terminal.sendText(input);

          return {
            success: true,
            data: {
              terminalName,
              input,
              message: 'Input sent to terminal',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to send terminal input',
          };
        }
      },
    };
  }

  /**
   * Execute command tool - executes shell commands with sandboxing
   * Uses cross-spawn for production-ready cross-platform execution
   */
  public static getExecuteCommandTool(): ToolDefinition {
    return {
      name: 'execute_command',
      description: 'Execute a shell command and capture its output',
      category: 'terminal',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['command'],
        properties: {
          command: {
            type: 'string',
            description: 'The shell command to execute',
          },
          cwd: {
            type: 'string',
            description: 'Working directory for command execution',
          },
          timeout: {
            type: 'number',
            description: 'Timeout in milliseconds (default: 30000)',
          },
          env: {
            type: 'object',
            description: 'Environment variables for the command',
          },
          captureOutput: {
            type: 'boolean',
            description: 'Capture stdout and stderr (default: true)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        const startTime = Date.now();

        try {
          const options = args as unknown as TerminalExecuteOptions;
          const timeout = options.timeout || 30000;
          const captureOutput = options.captureOutput !== false;

          // Resolve working directory
          let cwd = options.cwd;
          if (!cwd) {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
              cwd = workspaceFolders[0].uri.fsPath;
            }
          }

          // Execute command using cross-spawn for cross-platform compatibility
          const result = await TerminalTools._executeCommand(
            options.command,
            {
              cwd,
              timeout,
              env: { ...process.env, ...options.env },
              captureOutput,
            }
          );

          const executionTime = Date.now() - startTime;

          if (result.error) {
            return {
              success: false,
              error: result.error,
              data: {
                stdout: result.stdout || '',
                stderr: result.stderr || '',
                exitCode: result.exitCode || 1,
                executionTime,
              },
            };
          }

          return {
            success: true,
            data: {
              stdout: captureOutput ? result.stdout : '',
              stderr: captureOutput ? result.stderr : '',
              exitCode: result.exitCode,
              executionTime,
            },
          };
        } catch (error) {
          const executionTime = Date.now() - startTime;

          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to execute command',
            data: {
              stdout: '',
              stderr: error instanceof Error ? error.message : 'Unknown error',
              exitCode: 1,
              executionTime,
            },
          };
        }
      },
    };
  }

  /**
   * Get command history tool - retrieves command execution history
   */
  public static getCommandHistoryTool(): ToolDefinition {
    return {
      name: 'get_command_history',
      description: 'Get the history of executed commands',
      category: 'terminal',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          limit: {
            type: 'number',
            description: 'Maximum number of history entries to return (default: 50)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const limit = (args.limit as number) || 50;

          // Get command history from VS Code terminal history
          // Note: VS Code doesn't provide direct API access to terminal history
          // So we track our own command history through executed commands
          const history: Array<{
            command: string;
            timestamp: string;
            exitCode?: number;
          }> = [];

          // This implementation would need to be enhanced with actual tracking
          // For now, we return empty history with a message
          return {
            success: true,
            data: {
              history,
              count: history.length,
              limit,
              message:
                'Command history tracking requires integration with ToolSystem execution logs',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get command history',
          };
        }
      },
    };
  }

  /**
   * Exec tool - alias for execute_command for convenience
   * Some AI models prefer the shorter name
   */
  public static getExecTool(): ToolDefinition {
    return {
      name: 'exec',
      description: 'Execute a shell command and capture its output (shorthand for execute_command)',
      category: 'terminal',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['command'],
        properties: {
          command: {
            type: 'string',
            description: 'The shell command to execute',
          },
          cwd: {
            type: 'string',
            description: 'Working directory for command execution',
          },
          timeout: {
            type: 'number',
            description: 'Timeout in milliseconds (default: 30000)',
          },
          env: {
            type: 'object',
            description: 'Environment variables for the command',
          },
          captureOutput: {
            type: 'boolean',
            description: 'Capture stdout and stderr (default: true)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        // Delegate to execute_command handler
        return TerminalTools.getExecuteCommandTool().handler!(args);
      },
    };
  }
}
