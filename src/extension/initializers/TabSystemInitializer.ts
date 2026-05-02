/**
 * Tab System Initializer
 * Handles conversation tab system initialization and workspace listeners
 */

import * as vscode from 'vscode';
import { ConversationTabSystem } from '../ConversationTabSystem';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class TabSystemInitializer {
  static async initialize(
    context: vscode.ExtensionContext,
    webviewViewProvider: WebviewViewProvider | null,
    disposables: vscode.Disposable[]
  ): Promise<ConversationTabSystem> {
    const tabSystem = new ConversationTabSystem(context);
    await tabSystem.initialize();

    console.log('Tab system initialized successfully');

    // CRITICAL: Set up tab update callback to notify webview of changes
    if (webviewViewProvider) {
      tabSystem.setTabUpdateCallback((tabs, activeTabId) => {
        console.log('[TabSystemInitializer] Tab update callback triggered');
        webviewViewProvider.sendTabsUpdate(tabs, activeTabId).catch(error => {
          console.error('[TabSystemInitializer] Failed to send tabs update:', error);
        });
      });
      console.log('[TabSystemInitializer] Tab update callback registered');
    }

    // Set up workspace change listeners
    this._setupWorkspaceChangeListeners(tabSystem, webviewViewProvider, disposables);

    // NOTE: Do NOT send tabs here. Wait for webview to be fully initialized.
    // Tabs will be sent when webview sends "ready" message via MessageHandler._sendInitialData()

    return tabSystem;
  }

  private static _setupWorkspaceChangeListeners(
    tabSystem: ConversationTabSystem,
    webviewViewProvider: WebviewViewProvider | null,
    disposables: vscode.Disposable[]
  ): void {
    // Listen for workspace folder changes
    const workspaceDisposable = vscode.workspace.onDidChangeWorkspaceFolders(async event => {
      console.log('Workspace folders changed:', {
        added: event.added.length,
        removed: event.removed.length,
        current: vscode.workspace.workspaceFolders?.length || 0,
      });

      try {
        // Reinitialize tab system for new workspace context
        await tabSystem.initialize();

        // Notify webview of tab changes
        if (webviewViewProvider) {
          const tabs = tabSystem.getTabs();
          const activeTabId = tabSystem.getActiveTabId();
          await webviewViewProvider.sendTabsUpdate(tabs, activeTabId || '');

          const workspaceInfo = vscode.workspace.workspaceFolders?.[0]?.name || 'No workspace';
          console.log(`Loaded ${tabs.length} tabs for workspace: ${workspaceInfo}`);
        }
      } catch (error) {
        console.error('Failed to reinitialize tabs for workspace change:', error);
      }
    });

    disposables.push(workspaceDisposable);
  }
}
