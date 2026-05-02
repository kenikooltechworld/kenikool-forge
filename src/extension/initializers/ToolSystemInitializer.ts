/**
 * Tool System Initializer
 * Handles tool system initialization and tool registration
 */

import * as vscode from 'vscode';
import { ToolRegistry } from '../../core/ToolRegistry';
import { ToolSystem } from '../../core/ToolSystem';

export class ToolSystemInitializer {
  static async initialize(toolSystem: ToolSystem, context: vscode.ExtensionContext): Promise<void> {
    try {
      console.log('Initializing Tool System...');

      // Initialize permission management
      toolSystem.initializePermissions(context);

      // Register all available tools
      ToolRegistry.registerAllTools(toolSystem);

      console.log('Tool System initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Tool System:', error);
      void vscode.window.showWarningMessage(
        `Tool System initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}. Tool calling features may be unavailable.`
      );
    }
  }
}
