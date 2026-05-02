/**
 * Kenikool Forge VS Code Extension Entry Point
 *
 * This is the main entry point for the Kenikool Forge extension.
 * It implements Requirement 1: VS Code Extension Foundation with all acceptance criteria.
 */

import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { ExtensionManager } from './extension/ExtensionManager';

let extensionManager: ExtensionManager | null = null;

/**
 * Load environment variables from .env file
 */
function loadEnvironmentVariables(): void {
  try {
    // Try to load from workspace root first
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders && workspaceFolders.length > 0 && workspaceFolders[0]) {
      const envPath = path.join(workspaceFolders[0].uri.fsPath, '.env');
      if (fs.existsSync(envPath)) {
        console.log(`[Extension] Loading .env from: ${envPath}`);
        dotenv.config({ path: envPath });
        console.log('[Extension] [CHECK] Environment variables loaded from .env');
        return;
      }
    }

    // Fallback: try to load from extension directory
    const extensionDir = __dirname;
    const fallbackEnvPath = path.join(extensionDir, '..', '.env');
    if (fs.existsSync(fallbackEnvPath)) {
      console.log(`[Extension] Loading .env from: ${fallbackEnvPath}`);
      dotenv.config({ path: fallbackEnvPath });
      console.log('[Extension] [CHECK] Environment variables loaded from .env');
      return;
    }

    console.warn('[Extension] [WARNING] .env file not found - environment variables may not be loaded');
  } catch (error) {
    console.warn('[Extension] Failed to load .env file:', error);
  }
}

/**
 * Extension activation function - called by VS Code when extension is activated
 * Implements Requirement 1.2: Initialize React webview interface on activation
 * Implements Requirement 1.3: Register all necessary commands and providers
 * Implements Real Web Research System: Initialize scraper server and research tools
 *
 * ARCHITECTURE: Webview is shown immediately, background initialization happens in parallel
 * This ensures users see the UI within 1-2 seconds, not after 10-30+ seconds of initialization
 */
export async function activate(context: vscode.ExtensionContext): Promise<void> {
  try {
    console.log('Activating Kenikool Forge extension...');

    // Load environment variables FIRST
    loadEnvironmentVariables();

    // Get singleton instance of extension manager
    extensionManager = ExtensionManager.getInstance();

    // Activate the extension with full functionality - shows webview IMMEDIATELY
    await extensionManager.activate(context);

    console.log('Kenikool Forge extension activated successfully');
  } catch (error) {
    console.error('Failed to activate Kenikool Forge extension:', error);

    // Show error to user
    const errorMessage = error instanceof Error ? error.message : 'Unknown activation error';
    void vscode.window
      .showErrorMessage(`Kenikool Forge failed to activate: ${errorMessage}`, 'Show Details')
      .then(selection => {
        if (selection === 'Show Details') {
          console.error('Activation error details:', error);
        }
      });

    // Re-throw to let VS Code know activation failed
    throw error;
  }
}

/**
 * Extension deactivation function - called by VS Code when extension is deactivated
 * Implements Requirement 1.5: Clean up all resources and event listeners
 */
export async function deactivate(): Promise<void> {
  try {
    console.log('Deactivating Kenikool Forge extension...');

    if (extensionManager) {
      await extensionManager.deactivate();
      extensionManager = null;
    }

    console.log('Kenikool Forge extension deactivated successfully');
  } catch (error) {
    console.error('Error during Kenikool Forge extension deactivation:', error);
    // Don't throw during deactivation to avoid VS Code issues
  }
}
