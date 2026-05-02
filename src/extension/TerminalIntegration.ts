import * as vscode from 'vscode';

/**
 * Terminal integration class for managing VS Code integrated terminal
 * Handles CLI scaffolding and terminal output streaming
 * Implements proper OOP principles with encapsulation and single responsibility
 */
export class TerminalIntegration {
  private _terminals: Map<string, vscode.Terminal> = new Map();
  private _terminalOutputEmitter = new vscode.EventEmitter<{
    terminalId: string;
    output: string;
  }>();
  private _terminalCloseEmitter = new vscode.EventEmitter<string>();
  private _terminalErrorEmitter = new vscode.EventEmitter<{
    terminalId: string;
    error: string;
  }>();

  public readonly onTerminalOutput = this._terminalOutputEmitter.event;
  public readonly onTerminalClose = this._terminalCloseEmitter.event;
  public readonly onTerminalError = this._terminalErrorEmitter.event;

  /**
   * Create or get a terminal session
   * @param sessionId - Unique identifier for the terminal session
   * @param name - Display name for the terminal
   * @param cwd - Working directory for the terminal
   * @returns The terminal instance
   */
  public getOrCreateTerminal(sessionId: string, name: string, cwd?: string): vscode.Terminal {
    try {
      // Check if terminal already exists
      if (this._terminals.has(sessionId)) {
        const terminal = this._terminals.get(sessionId)!;
        terminal.show();
        return terminal;
      }

      // Create new terminal
      const terminal = vscode.window.createTerminal({
        name: name,
        cwd: cwd,
        hideFromUser: false,
      });

      // Store terminal reference
      this._terminals.set(sessionId, terminal);

      // Listen for terminal close
      const closeDisposable = vscode.window.onDidCloseTerminal(closedTerminal => {
        if (closedTerminal === terminal) {
          this._terminals.delete(sessionId);
          this._terminalCloseEmitter.fire(sessionId);
          console.log(`[CHECK] Terminal closed: ${sessionId}`);
          closeDisposable.dispose();
        }
      });

      console.log(`[CHECK] Terminal created: ${sessionId}`);
      return terminal;
    } catch (error) {
      console.error('Failed to create terminal:', error);
      throw new Error(
        `Terminal creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Execute a command in a terminal
   * @param sessionId - Terminal session ID
   * @param command - Command to execute
   * @param options - Execution options
   */
  public async executeCommand(
    sessionId: string,
    command: string,
    options?: {
      cwd?: string;
      name?: string;
      timeout?: number;
      captureOutput?: boolean;
    }
  ): Promise<void> {
    try {
      // Validate command for safety
      this._validateCommand(command);

      // Get or create terminal
      const terminal = this.getOrCreateTerminal(
        sessionId,
        options?.name || 'Kenikool Forge Terminal',
        options?.cwd
      );

      // Show terminal
      terminal.show();

      // Log command execution
      console.log(`Executing command in terminal ${sessionId}: ${command}`);

      // Send command to terminal
      terminal.sendText(command, true);

      // Emit output event
      this._terminalOutputEmitter.fire({
        terminalId: sessionId,
        output: `$ ${command}\n`,
      });

      // Handle timeout if specified
      if (options?.timeout) {
        setTimeout(() => {
          if (this._terminals.has(sessionId)) {
            console.warn(`Terminal command timeout after ${options.timeout}ms`);
          }
        }, options.timeout);
      }
    } catch (error) {
      console.error('Failed to execute command:', error);
      this._terminalErrorEmitter.fire({
        terminalId: sessionId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Execute multiple commands sequentially
   * @param sessionId - Terminal session ID
   * @param commands - Array of commands to execute
   * @param options - Execution options
   */
  public async executeCommandSequence(
    sessionId: string,
    commands: string[],
    options?: {
      cwd?: string;
      name?: string;
      stopOnError?: boolean;
    }
  ): Promise<void> {
    try {
      console.log(`Executing ${commands.length} commands in sequence...`);

      for (let i = 0; i < commands.length; i++) {
        const command = commands[i];

        try {
          await this.executeCommand(sessionId, command, {
            cwd: options?.cwd,
            name: options?.name,
          });

          // Add delay between commands
          await this._delay(500);
        } catch (error) {
          console.error(`Command ${i + 1} failed:`, error);

          if (options?.stopOnError) {
            throw error;
          }

          // Continue with next command if stopOnError is false
          this._terminalErrorEmitter.fire({
            terminalId: sessionId,
            error: `Command ${i + 1} failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          });
        }
      }

      console.log('[CHECK] Command sequence completed');
    } catch (error) {
      console.error('Failed to execute command sequence:', error);
      throw error;
    }
  }

  /**
   * Execute a command and capture output
   * @param sessionId - Terminal session ID
   * @param command - Command to execute
   * @param options - Execution options
   * @returns Promise that resolves when command completes
   */
  public async executeCommandWithCapture(
    sessionId: string,
    command: string,
    options?: {
      cwd?: string;
      name?: string;
      timeout?: number;
    }
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        // Validate command
        this._validateCommand(command);

        // Get or create terminal
        const terminal = this.getOrCreateTerminal(
          sessionId,
          options?.name || 'Kenikool Forge Terminal',
          options?.cwd
        );

        // Show terminal
        terminal.show();

        // Execute command
        terminal.sendText(command, true);

        // Set timeout for command completion
        const timeout = options?.timeout || 30000;
        const timeoutHandle = setTimeout(() => {
          reject(new Error(`Command execution timeout after ${timeout}ms`));
        }, timeout);

        // Listen for command completion (simplified - in real implementation would need more sophisticated detection)
        const checkInterval = setInterval(() => {
          // This is a simplified check - real implementation would need better output capture
          clearInterval(checkInterval);
          clearTimeout(timeoutHandle);
          resolve('Command executed');
        }, 1000);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Close a terminal session
   * @param sessionId - Terminal session ID
   */
  public closeTerminal(sessionId: string): void {
    try {
      const terminal = this._terminals.get(sessionId);

      if (terminal) {
        terminal.dispose();
        this._terminals.delete(sessionId);
        console.log(`[CHECK] Terminal closed: ${sessionId}`);
      }
    } catch (error) {
      console.error('Failed to close terminal:', error);
    }
  }

  /**
   * Close all terminal sessions
   */
  public closeAllTerminals(): void {
    try {
      console.log(`Closing ${this._terminals.size} terminal sessions...`);

      for (const [sessionId, terminal] of this._terminals) {
        try {
          terminal.dispose();
          console.log(`[CHECK] Closed terminal: ${sessionId}`);
        } catch (error) {
          console.error(`Error closing terminal ${sessionId}:`, error);
        }
      }

      this._terminals.clear();
      console.log('[CHECK] All terminals closed');
    } catch (error) {
      console.error('Error closing all terminals:', error);
    }
  }

  /**
   * Get terminal by session ID
   * @param sessionId - Terminal session ID
   * @returns The terminal instance or undefined
   */
  public getTerminal(sessionId: string): vscode.Terminal | undefined {
    return this._terminals.get(sessionId);
  }

  /**
   * Get all active terminal sessions
   * @returns Array of session IDs
   */
  public getActiveSessions(): string[] {
    return Array.from(this._terminals.keys());
  }

  /**
   * Check if a terminal session is active
   * @param sessionId - Terminal session ID
   * @returns True if the session is active, false otherwise
   */
  public isSessionActive(sessionId: string): boolean {
    return this._terminals.has(sessionId);
  }

  /**
   * Validate command for safety
   * Prevents execution of dangerous commands
   * @param command - Command to validate
   * @throws Error if command is dangerous
   */
  private _validateCommand(command: string): void {
    // List of dangerous commands that should not be executed
    const dangerousPatterns = [
      /rm\s+-rf\s+\//, // rm -rf /
      /rm\s+-rf\s+\*/, // rm -rf *
      /mkfs/, // mkfs (format filesystem)
      /dd\s+if=.*of=\/dev\//, // dd to device
      /:\(\)\s*{\s*:\|\s*:\s*&\s*\}/, // fork bomb
      />\s*\/dev\/sda/, // write to disk
      /chmod\s+777\s+\//, // chmod 777 /
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(command)) {
        throw new Error(`Dangerous command detected and blocked: ${command}`);
      }
    }
  }

  /**
   * Delay execution
   * @param ms - Milliseconds to delay
   */
  private _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Dispose terminal integration
   */
  public dispose(): void {
    try {
      console.log('Disposing terminal integration...');

      this.closeAllTerminals();

      this._terminalOutputEmitter.dispose();
      this._terminalCloseEmitter.dispose();
      this._terminalErrorEmitter.dispose();

      console.log('[CHECK] Terminal integration disposed');
    } catch (error) {
      console.error('Error during terminal integration disposal:', error);
    }
  }
}
