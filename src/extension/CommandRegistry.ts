import * as vscode from 'vscode';
import { CommandInfo } from '../shared/types';

/**
 * Command registry class for managing VS Code commands
 * Implements proper command lifecycle and disposal
 */
export class CommandRegistry {
  private _registeredCommands: Map<string, vscode.Disposable> = new Map();

  /**
   * Register a command with VS Code
   */
  public async registerCommand(commandInfo: CommandInfo): Promise<vscode.Disposable> {
    try {
      // Unregister existing command if it exists
      if (this._registeredCommands.has(commandInfo.id)) {
        const existingDisposable = this._registeredCommands.get(commandInfo.id);
        existingDisposable?.dispose();
        this._registeredCommands.delete(commandInfo.id);
      }

      // Register new command
      const disposable = vscode.commands.registerCommand(commandInfo.id, async () => {
        try {
          await commandInfo.handler();
        } catch (error) {
          console.error(`Error executing command ${commandInfo.id}:`, error);
          void vscode.window.showErrorMessage(
            `Failed to execute ${commandInfo.title}: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }
      });

      this._registeredCommands.set(commandInfo.id, disposable);

      console.log(`Registered command: ${commandInfo.id}`);
      return disposable;
    } catch (error) {
      console.error(`Failed to register command ${commandInfo.id}:`, error);
      throw new Error(
        `Command registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Unregister a specific command
   */
  public unregisterCommand(commandId: string): void {
    const disposable = this._registeredCommands.get(commandId);
    if (disposable) {
      disposable.dispose();
      this._registeredCommands.delete(commandId);
      console.log(`Unregistered command: ${commandId}`);
    }
  }

  /**
   * Get list of registered command IDs
   */
  public getRegisteredCommands(): string[] {
    return Array.from(this._registeredCommands.keys());
  }

  /**
   * Check if a command is registered
   */
  public isCommandRegistered(commandId: string): boolean {
    return this._registeredCommands.has(commandId);
  }

  /**
   * Dispose all registered commands
   */
  public async dispose(): Promise<void> {
    try {
      console.log(`Disposing ${this._registeredCommands.size} registered commands...`);

      for (const [commandId, disposable] of this._registeredCommands) {
        try {
          disposable.dispose();
          console.log(`Disposed command: ${commandId}`);
        } catch (error) {
          console.error(`Error disposing command ${commandId}:`, error);
        }
      }

      this._registeredCommands.clear();
      console.log('All commands disposed successfully');
    } catch (error) {
      console.error('Error during command registry disposal:', error);
      throw error;
    }
  }
}
