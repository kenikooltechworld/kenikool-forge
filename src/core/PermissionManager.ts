/**
 * Permission Manager for tool execution
 * Handles user permissions with memory and clean UI
 */

import * as vscode from 'vscode';

export interface PermissionRule {
  toolName: string;
  action: 'allow' | 'deny' | 'ask';
  scope: 'session' | 'workspace' | 'global';
  timestamp: number;
}

export class PermissionManager {
  private _context: vscode.ExtensionContext;
  private _sessionPermissions: Map<string, 'allow' | 'deny'> = new Map();

  constructor(context: vscode.ExtensionContext) {
    this._context = context;
  }

  /**
   * Check if a tool operation is allowed
   * Returns true if allowed, false if denied, undefined if needs to ask
   */
  public async checkPermission(toolName: string, args: Record<string, unknown>): Promise<boolean> {
    // Check if autopilot mode is enabled - if so, auto-approve all tools
    const config = vscode.workspace.getConfiguration('kenikool-forge');
    const autopilotEnabled = config.get<boolean>('features.autopilot', false);

    if (autopilotEnabled) {
      console.log(`[PermissionManager] Autopilot enabled - auto-approving tool: ${toolName}`);
      return true;
    }

    // Check session permissions first (fastest)
    const sessionKey = this._getPermissionKey(toolName, args);
    if (this._sessionPermissions.has(sessionKey)) {
      return this._sessionPermissions.get(sessionKey) === 'allow';
    }

    // Check workspace permissions
    const workspacePermissions = this._context.workspaceState.get<Record<string, PermissionRule>>(
      'toolPermissions',
      {}
    );
    const workspaceRule = workspacePermissions[toolName];
    if (workspaceRule && workspaceRule.action !== 'ask') {
      return workspaceRule.action === 'allow';
    }

    // Check global permissions
    const globalPermissions = this._context.globalState.get<Record<string, PermissionRule>>(
      'toolPermissions',
      {}
    );
    const globalRule = globalPermissions[toolName];
    if (globalRule && globalRule.action !== 'ask') {
      return globalRule.action === 'allow';
    }

    // Need to ask user
    return await this._requestPermission(toolName, args);
  }

  /**
   * Request permission from user with clean UI
   */
  private async _requestPermission(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<boolean> {
    // Build clean, simple message
    const message = this._buildPermissionMessage(toolName, args);

    // Show notification with options
    const result = await vscode.window.showWarningMessage(
      message,
      { modal: false }, // Non-blocking notification
      'Allow Once',
      'Allow Always',
      'Deny'
    );

    const allowed = result === 'Allow Once' || result === 'Allow Always';

    // Remember permission based on user choice
    if (result === 'Allow Once') {
      // Session only
      const sessionKey = this._getPermissionKey(toolName, args);
      this._sessionPermissions.set(sessionKey, 'allow');
    } else if (result === 'Allow Always') {
      // Workspace level
      await this._savePermission(toolName, 'allow', 'workspace');
    } else if (result === 'Deny') {
      // Session only (don't permanently block)
      const sessionKey = this._getPermissionKey(toolName, args);
      this._sessionPermissions.set(sessionKey, 'deny');
    }

    return allowed;
  }

  /**
   * Build clean permission message without showing code/content
   */
  private _buildPermissionMessage(toolName: string, args: Record<string, unknown>): string {
    // Extract key information without showing full content
    const summary = this._summarizeArgs(args);

    return `Kenikool Forge wants to use tool '${toolName}'${summary ? `: ${summary}` : ''}`;
  }

  /**
   * Summarize arguments without showing full content
   */
  private _summarizeArgs(args: Record<string, unknown>): string {
    const parts: string[] = [];

    // Common argument patterns
    if (args.path) {
      parts.push(`file: ${args.path}`);
    }
    if (args.directory) {
      parts.push(`directory: ${args.directory}`);
    }
    if (args.command) {
      parts.push(`command: ${args.command}`);
    }
    if (args.url) {
      parts.push(`URL: ${args.url}`);
    }

    // Don't show content, data, or other large fields
    return parts.join(', ');
  }

  /**
   * Generate permission key for session storage
   */
  private _getPermissionKey(toolName: string, args: Record<string, unknown>): string {
    // Create a simple key based on tool name and key args (not full content)
    const keyArgs = {
      path: args.path,
      directory: args.directory,
      command: args.command,
    };
    return `${toolName}:${JSON.stringify(keyArgs)}`;
  }

  /**
   * Save permission rule
   */
  private async _savePermission(
    toolName: string,
    action: 'allow' | 'deny',
    scope: 'workspace' | 'global'
  ): Promise<void> {
    const rule: PermissionRule = {
      toolName,
      action,
      scope,
      timestamp: Date.now(),
    };

    if (scope === 'workspace') {
      const permissions = this._context.workspaceState.get<Record<string, PermissionRule>>(
        'toolPermissions',
        {}
      );
      permissions[toolName] = rule;
      await this._context.workspaceState.update('toolPermissions', permissions);
    } else {
      const permissions = this._context.globalState.get<Record<string, PermissionRule>>(
        'toolPermissions',
        {}
      );
      permissions[toolName] = rule;
      await this._context.globalState.update('toolPermissions', permissions);
    }
  }

  /**
   * Clear all permissions
   */
  public async clearPermissions(scope?: 'session' | 'workspace' | 'global'): Promise<void> {
    if (!scope || scope === 'session') {
      this._sessionPermissions.clear();
    }
    if (!scope || scope === 'workspace') {
      await this._context.workspaceState.update('toolPermissions', {});
    }
    if (!scope || scope === 'global') {
      await this._context.globalState.update('toolPermissions', {});
    }
  }

  /**
   * Get all saved permissions
   */
  public getPermissions(): {
    workspace: Record<string, PermissionRule>;
    global: Record<string, PermissionRule>;
  } {
    return {
      workspace: this._context.workspaceState.get('toolPermissions', {}),
      global: this._context.globalState.get('toolPermissions', {}),
    };
  }
}
