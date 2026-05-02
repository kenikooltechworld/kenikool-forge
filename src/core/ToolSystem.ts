/**
 * ToolSystem implementation for managing and executing development tools
 * Provides comprehensive tool registry, permission management, and execution
 */

import * as vscode from 'vscode';
import {
  ToolCategory,
  ToolDefinition,
  ToolExecutionLog,
  ToolExecutionRequest,
  ToolExecutionResult,
} from '../shared/types';
import { PermissionManager } from './PermissionManager';
import { ToolSystem as IToolSystem } from './types';

export class ToolSystem implements IToolSystem {
  private _tools: Map<string, ToolDefinition> = new Map();
  private _executionLogs: ToolExecutionLog[] = [];
  private _maxLogsSize = 1000;
  private _executionCounts: Map<string, { count: number; resetTime: number }> = new Map();
  private _operationStack: Array<{
    id: string;
    toolName: string;
    arguments: Record<string, unknown>;
    result: ToolExecutionResult;
    timestamp: Date;
    rollbackHandler?: () => Promise<void>;
  }> = [];
  private _permissionManager: PermissionManager | null = null;

  constructor() {
    console.log('ToolSystem initialized');
  }

  /**
   * Initialize with VS Code context for permission management
   */
  public initializePermissions(context: vscode.ExtensionContext): void {
    this._permissionManager = new PermissionManager(context);
    console.log('PermissionManager initialized');
  }

  /**
   * Rollback last operation
   */
  public async rollbackLastOperation(): Promise<{
    success: boolean;
    message: string;
    operation?: any;
  }> {
    if (this._operationStack.length === 0) {
      return {
        success: false,
        message: 'No operations to rollback',
      };
    }

    const operation = this._operationStack.pop();
    if (!operation) {
      return {
        success: false,
        message: 'Failed to retrieve operation',
      };
    }

    try {
      // Execute rollback handler if available
      if (operation.rollbackHandler) {
        await operation.rollbackHandler();
      } else {
        // Default rollback strategies based on tool category
        const tool = this._tools.get(operation.toolName);
        if (tool) {
          await this._defaultRollback(tool, operation);
        }
      }

      return {
        success: true,
        message: `Rolled back operation: ${operation.toolName}`,
        operation: {
          id: operation.id,
          toolName: operation.toolName,
          timestamp: operation.timestamp,
        },
      };
    } catch (error) {
      // Push operation back if rollback failed
      this._operationStack.push(operation);
      return {
        success: false,
        message: `Rollback failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Get rollback history
   */
  public getRollbackHistory(): Array<{
    id: string;
    toolName: string;
    timestamp: Date;
    canRollback: boolean;
  }> {
    return this._operationStack.map(op => ({
      id: op.id,
      toolName: op.toolName,
      timestamp: op.timestamp,
      canRollback: true,
    }));
  }

  /**
   * Clear rollback history
   */
  public clearRollbackHistory(): void {
    this._operationStack = [];
  }

  /**
   * Default rollback implementation
   */
  private async _defaultRollback(tool: ToolDefinition, operation: any): Promise<void> {
    // Implement default rollback strategies
    if (tool.category === 'file') {
      if (tool.name === 'write_file' && operation.result.data?.backupPath) {
        // Restore from backup
        const fs = await import('fs/promises');
        await fs.copyFile(operation.result.data.backupPath, operation.result.data.path);
      } else if (tool.name === 'delete_file' && operation.result.data?.path) {
        // Cannot restore deleted file without backup
        throw new Error('Cannot rollback file deletion without backup');
      }
    } else if (tool.category === 'git') {
      // Git operations can use git reset/revert
      if (tool.name === 'git_commit') {
        const { exec } = await import('child_process');
        const { promisify } = await import('util');
        const execAsync = promisify(exec);
        await execAsync('git reset HEAD~1');
      }
    }
    // Add more rollback strategies as needed
  }

  /**
   * Register a new tool in the system
   */
  public registerTool(tool: ToolDefinition): void {
    if (this._tools.has(tool.name)) {
      console.warn(`Tool ${tool.name} is already registered. Overwriting.`);
    }

    this._tools.set(tool.name, tool);
    console.log(`Tool registered: ${tool.name} (${tool.category})`);
  }

  /**
   * Unregister a tool from the system
   */
  public unregisterTool(toolName: string): void {
    if (this._tools.delete(toolName)) {
      console.log(`Tool unregistered: ${toolName}`);
    } else {
      console.warn(`Tool ${toolName} not found for unregistration`);
    }
  }

  /**
   * Get a specific tool by name
   */
  public getTool(toolName: string): ToolDefinition | undefined {
    return this._tools.get(toolName);
  }

  /**
   * Get all registered tools
   */
  public getAllTools(): ToolDefinition[] {
    return Array.from(this._tools.values());
  }

  /**
   * Get tools by category
   */
  public getToolsByCategory(category: ToolCategory): ToolDefinition[] {
    return Array.from(this._tools.values()).filter(tool => tool.category === category);
  }

  /**
   * Execute a tool with permission checking and logging
   */
  public async executeTool(request: ToolExecutionRequest): Promise<ToolExecutionResult> {
    const startTime = Date.now();

    // Normalize tool name - remove namespace prefixes (e.g., "functions/listDirectory" -> "listDirectory")
    let normalizedToolName = request.toolName;
    if (normalizedToolName.includes('/')) {
      normalizedToolName = normalizedToolName.split('/').pop() || normalizedToolName;
      console.log(
        `[ToolSystem] 🔧 Normalized tool name: ${request.toolName} -> ${normalizedToolName}`
      );
    }

    console.log(`[ToolSystem] 🔧 Starting tool execution: ${normalizedToolName}`);
    console.log(`[ToolSystem] 📋 Arguments:`, JSON.stringify(request.arguments, null, 2));

    try {
      // Get the tool
      console.log(`[ToolSystem] 🔍 Looking up tool: ${normalizedToolName}`);
      const tool = this._tools.get(normalizedToolName);
      if (!tool) {
        console.error(`[ToolSystem] [X] Tool not found: ${normalizedToolName}`);
        const availableTools = Array.from(this._tools.keys());
        console.log(`[ToolSystem] [DOCS] Available tools:`, availableTools);

        // Find similar tool names for helpful suggestions
        const similarTools = availableTools.filter(
          t =>
            t.toLowerCase().includes(normalizedToolName.toLowerCase()) ||
            normalizedToolName.toLowerCase().includes(t.toLowerCase())
        );

        let errorMessage = `Tool '${normalizedToolName}' not found. `;
        if (similarTools.length > 0) {
          errorMessage += `Did you mean: ${similarTools.join(', ')}? `;
        }
        errorMessage += `Available tools: ${availableTools.slice(0, 10).join(', ')}${availableTools.length > 10 ? '...' : ''}`;

        return {
          success: false,
          error: errorMessage,
          metadata: {
            executionTime: Date.now() - startTime,
            timestamp: new Date(),
            toolName: normalizedToolName,
            category: 'permission',
            availableTools: availableTools,
            suggestedTools: similarTools,
          },
        };
      }
      console.log(
        `[ToolSystem] [OK] Tool found: ${tool.name} (${tool.category}, ${tool.permissionLevel})`
      );

      // Validate permission
      console.log(`[ToolSystem] 🔐 Validating permissions...`);
      const hasPermission = await this.validatePermission(normalizedToolName, request.arguments);
      if (!hasPermission) {
        console.error(`[ToolSystem] [X] Permission denied for tool: ${normalizedToolName}`);
        return {
          success: false,
          error: `Permission denied for tool '${normalizedToolName}'`,
          metadata: {
            executionTime: Date.now() - startTime,
            timestamp: new Date(),
            toolName: normalizedToolName,
            category: tool.category,
          },
        };
      }
      console.log(`[ToolSystem] [OK] Permission validated`);

      // Check autopilot mode FIRST before requesting confirmation
      console.log(`[ToolSystem] 🤖 Checking autopilot mode...`);
      const config = vscode.workspace.getConfiguration('kenikool-forge');
      const autopilotEnabled = config.get<boolean>('features.autopilot', false);
      console.log(`[ToolSystem] Autopilot enabled: ${autopilotEnabled}`);

      // Check if user confirmation is required (skip if autopilot is enabled)
      if (tool.permissionLevel === 'destructive' && !autopilotEnabled) {
        console.log(`[ToolSystem] [WARNING] Destructive tool - requesting user confirmation...`);
        const confirmed = await this.requestUserConfirmation(normalizedToolName, request.arguments);

        if (!confirmed) {
          console.log(`[ToolSystem] [X] User denied confirmation`);
          return {
            success: false,
            error: `User denied confirmation for tool '${normalizedToolName}'`,
            metadata: {
              executionTime: Date.now() - startTime,
              timestamp: new Date(),
              toolName: normalizedToolName,
              category: tool.category,
              requiresConfirmation: true,
            },
          };
        }
        console.log(`[ToolSystem] [OK] User confirmed`);
      } else if (autopilotEnabled) {
        console.log(
          `[ToolSystem] 🤖 Autopilot enabled - auto-approving tool: ${normalizedToolName}`
        );
      }

      // Execute the tool
      console.log(`[ToolSystem] 🚀 Executing tool handler...`);
      const handlerStartTime = Date.now();
      const result = await tool.handler(request.arguments);
      const handlerDuration = Date.now() - handlerStartTime;
      console.log(`[ToolSystem] [TIMER] Handler execution time: ${handlerDuration}ms`);
      console.log(`[ToolSystem] [STATS] Result:`, JSON.stringify(result, null, 2));

      // Add metadata
      result.metadata = {
        executionTime: Date.now() - startTime,
        timestamp: new Date(),
        toolName: normalizedToolName,
        category: tool.category,
        ...result.metadata,
      };

      // Log the execution
      this._logExecution({
        id: this._generateLogId(),
        toolName: normalizedToolName,
        category: tool.category,
        arguments: request.arguments,
        result,
        timestamp: new Date(),
        userId: request.userId,
        approved: true,
      });

      // Add to operation stack for rollback (only for destructive/moderate operations)
      if (tool.permissionLevel === 'destructive' || tool.permissionLevel === 'moderate') {
        this._operationStack.push({
          id: this._generateLogId(),
          toolName: normalizedToolName,
          arguments: request.arguments,
          result,
          timestamp: new Date(),
        });

        // Limit operation stack size
        if (this._operationStack.length > 50) {
          this._operationStack.shift();
        }
      }

      console.log(
        `[ToolSystem] [OK] Tool execution completed successfully in ${Date.now() - startTime}ms`
      );
      return result;
    } catch (error) {
      console.error(`[ToolSystem] [X] Tool execution failed for ${normalizedToolName}:`, error);
      console.error(
        `[ToolSystem] [DOCS] Error stack:`,
        error instanceof Error ? error.stack : 'No stack trace'
      );

      const result: ToolExecutionResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          executionTime: Date.now() - startTime,
          timestamp: new Date(),
          toolName: normalizedToolName,
          category: 'permission',
        },
      };

      console.log(`[ToolSystem] [STATS] Error result:`, JSON.stringify(result, null, 2));
      return result;
    }
  }

  /**
   * Validate permission for tool execution
   */
  public async validatePermission(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<boolean> {
    const tool = this._tools.get(toolName);
    if (!tool) {
      return false;
    }

    // Check rate limiting
    const now = Date.now();
    const executionData = this._executionCounts.get(toolName);

    if (executionData) {
      // Reset counter if a minute has passed
      if (now - executionData.resetTime > 60000) {
        this._executionCounts.set(toolName, { count: 1, resetTime: now });
      } else {
        // Check if rate limit exceeded (max 100 executions per minute per tool)
        if (executionData.count >= 100) {
          console.warn(`Rate limit exceeded for tool: ${toolName}`);
          return false;
        }
        executionData.count++;
      }
    } else {
      this._executionCounts.set(toolName, { count: 1, resetTime: now });
    }

    // Validate file paths for file operations
    if (tool.category === 'file' && args.path) {
      const path = args.path as string;

      // Deny access to sensitive system paths
      const deniedPaths = [
        '/etc/passwd',
        '/etc/shadow',
        'C:\\Windows\\System32',
        '/System',
        '/private',
      ];

      for (const deniedPath of deniedPaths) {
        if (path.includes(deniedPath)) {
          console.warn(`Access denied to sensitive path: ${path}`);
          return false;
        }
      }
    }

    // Validate terminal commands
    if (tool.category === 'terminal' && args.command) {
      const command = args.command as string;

      // Deny dangerous commands
      const dangerousCommands = ['rm -rf /', 'format', 'del /f /s /q', 'mkfs', 'dd if='];

      for (const dangerous of dangerousCommands) {
        if (command.includes(dangerous)) {
          console.warn(`Dangerous command blocked: ${command}`);
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Request user confirmation for destructive operations
   * Uses PermissionManager for clean UI and permission memory
   */
  public async requestUserConfirmation(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<boolean> {
    // Use PermissionManager if available
    if (this._permissionManager) {
      return await this._permissionManager.checkPermission(toolName, args);
    }

    // Fallback to simple confirmation (should not happen in production)
    const tool = this._tools.get(toolName);
    if (!tool) {
      return false;
    }

    const result = await vscode.window.showWarningMessage(
      `Kenikool Forge wants to use tool '${toolName}'. Allow?`,
      { modal: false },
      'Allow',
      'Deny'
    );

    return result === 'Allow';
  }

  /**
   * Get execution logs
   */
  public getExecutionLogs(limit?: number): ToolExecutionLog[] {
    if (limit) {
      return this._executionLogs.slice(-limit);
    }
    return [...this._executionLogs];
  }

  /**
   * Dispose the tool system
   */
  public async dispose(): Promise<void> {
    this._tools.clear();
    this._executionLogs = [];
    this._executionCounts.clear();
    console.log('ToolSystem disposed');
  }

  // Private helper methods

  private _logExecution(log: ToolExecutionLog): void {
    this._executionLogs.push(log);

    // Maintain max log size
    if (this._executionLogs.length > this._maxLogsSize) {
      this._executionLogs.shift();
    }
  }

  private _generateLogId(): string {
    return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
