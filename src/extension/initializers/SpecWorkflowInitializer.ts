/**
 * Spec Workflow Initializer
 * Handles spec workflow system initialization
 */

import * as vscode from 'vscode';
import { SpecWorkflow } from '../../core/SpecWorkflow';
import { SpecWorkflowCommands } from '../SpecWorkflowCommands';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class SpecWorkflowInitializer {
  static async initialize(
    webviewViewProvider: WebviewViewProvider | null
  ): Promise<{ specWorkflow: SpecWorkflow; specWorkflowCommands: SpecWorkflowCommands } | null> {
    try {
      console.log('Initializing Spec Workflow System...');

      // Get workspace root
      const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!workspaceRoot) {
        console.warn('No workspace folder found. Spec workflow will be unavailable.');
        return null;
      }

      // Initialize spec workflow
      const specWorkflow = new SpecWorkflow(workspaceRoot);

      // Initialize spec workflow commands
      const specWorkflowCommands = new SpecWorkflowCommands(specWorkflow);

      // Set webview provider for UI integration
      if (webviewViewProvider) {
        specWorkflowCommands.setWebviewViewProvider(webviewViewProvider);
      }

      console.log('Spec Workflow System initialized successfully');

      return { specWorkflow, specWorkflowCommands };
    } catch (error) {
      console.error('Failed to initialize Spec Workflow System:', error);
      void vscode.window.showWarningMessage(
        `Spec Workflow initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}. Spec workflow features may be unavailable.`
      );
      return null;
    }
  }
}
