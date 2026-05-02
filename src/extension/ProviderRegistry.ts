import * as vscode from 'vscode';

/**
 * Activity tree item for the activity view
 */
class ActivityTreeItem extends vscode.TreeItem {
  constructor(
    label: string,
    collapsibleState: vscode.TreeItemCollapsibleState,
    description?: string,
    iconPath?: vscode.ThemeIcon
  ) {
    super(label, collapsibleState);
    if (description) {
      this.description = description;
    }
    if (iconPath) {
      this.iconPath = iconPath;
    }
    this.contextValue = 'activityItem';
  }
}

/**
 * Activity tree data provider
 */
class ActivityTreeProvider implements vscode.TreeDataProvider<ActivityTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<
    ActivityTreeItem | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private _activities: ActivityTreeItem[] = [];

  constructor() {
    // Initialize with default activities
    this._activities = [
      new ActivityTreeItem(
        'Welcome to Kenikool Forge',
        vscode.TreeItemCollapsibleState.None,
        'Get started with AI assistance',
        new vscode.ThemeIcon('star')
      ),
      new ActivityTreeItem(
        'No active conversations',
        vscode.TreeItemCollapsibleState.None,
        'Start a new chat to see activity',
        new vscode.ThemeIcon('comment-discussion')
      ),
    ];
  }

  getTreeItem(element: ActivityTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: ActivityTreeItem): Thenable<ActivityTreeItem[]> {
    if (!element) {
      // Return root items
      return Promise.resolve(this._activities);
    }

    // No children for leaf items
    return Promise.resolve([]);
  }

  /**
   * Add new activity item
   */
  addActivity(label: string, description?: string, iconName?: string): void {
    const icon = iconName ? new vscode.ThemeIcon(iconName) : new vscode.ThemeIcon('circle-filled');
    const item = new ActivityTreeItem(
      label,
      vscode.TreeItemCollapsibleState.None,
      description,
      icon
    );

    this._activities.unshift(item);

    // Keep only last 10 activities
    if (this._activities.length > 10) {
      this._activities = this._activities.slice(0, 10);
    }

    this._onDidChangeTreeData.fire();
  }

  /**
   * Clear all activities
   */
  clearActivities(): void {
    this._activities = [
      new ActivityTreeItem(
        'No recent activity',
        vscode.TreeItemCollapsibleState.None,
        'Activities will appear here',
        new vscode.ThemeIcon('circle-outline')
      ),
    ];
    this._onDidChangeTreeData.fire();
  }

  /**
   * Refresh tree view
   */
  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  /**
   * Dispose provider
   */
  dispose(): void {
    this._onDidChangeTreeData.dispose();
  }
}

/**
 * Provider registry class for managing VS Code providers
 * Implements proper provider lifecycle and disposal
 */
export class ProviderRegistry {
  private _registeredProviders: Map<string, vscode.Disposable> = new Map();
  private _activityProvider: ActivityTreeProvider | null = null;

  /**
   * Create activity tree provider
   */
  public createActivityTreeProvider(): ActivityTreeProvider {
    if (!this._activityProvider) {
      this._activityProvider = new ActivityTreeProvider();
    }
    return this._activityProvider;
  }

  /**
   * Register tree view provider
   */
  public async registerTreeViewProvider(
    viewId: string,
    provider: vscode.TreeDataProvider<unknown>
  ): Promise<vscode.Disposable> {
    try {
      // Unregister existing provider if it exists
      if (this._registeredProviders.has(viewId)) {
        const existingDisposable = this._registeredProviders.get(viewId);
        existingDisposable?.dispose();
        this._registeredProviders.delete(viewId);
      }

      // Register new provider
      const treeView = vscode.window.createTreeView(viewId, {
        treeDataProvider: provider,
        showCollapseAll: true,
      });

      const disposable = {
        dispose: () => {
          treeView.dispose();
          if (provider && 'dispose' in provider && typeof provider.dispose === 'function') {
            (provider.dispose as () => void)();
          }
        },
      };

      this._registeredProviders.set(viewId, disposable);

      console.log(`Registered tree view provider: ${viewId}`);
      return disposable;
    } catch (error) {
      console.error(`Failed to register tree view provider ${viewId}:`, error);
      throw new Error(
        `Provider registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Register completion provider
   */
  public async registerCompletionProvider(
    selector: vscode.DocumentSelector,
    provider: vscode.CompletionItemProvider,
    ...triggerCharacters: string[]
  ): Promise<vscode.Disposable> {
    try {
      const disposable = vscode.languages.registerCompletionItemProvider(
        selector,
        provider,
        ...triggerCharacters
      );

      const providerId = `completion-${Date.now()}`;
      this._registeredProviders.set(providerId, disposable);

      console.log(`Registered completion provider: ${providerId}`);
      return disposable;
    } catch (error) {
      console.error('Failed to register completion provider:', error);
      throw new Error(
        `Completion provider registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Register hover provider
   */
  public async registerHoverProvider(
    selector: vscode.DocumentSelector,
    provider: vscode.HoverProvider
  ): Promise<vscode.Disposable> {
    try {
      const disposable = vscode.languages.registerHoverProvider(selector, provider);

      const providerId = `hover-${Date.now()}`;
      this._registeredProviders.set(providerId, disposable);

      console.log(`Registered hover provider: ${providerId}`);
      return disposable;
    } catch (error) {
      console.error('Failed to register hover provider:', error);
      throw new Error(
        `Hover provider registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Register diagnostic provider (placeholder - not available in VS Code API)
   */
  public async registerDiagnosticProvider(
    selector: vscode.DocumentSelector,
    provider: unknown
  ): Promise<vscode.Disposable> {
    try {
      // Note: VS Code doesn't have registerDiagnosticsProvider in the public API
      // This is a placeholder for future implementation
      console.log('Diagnostic provider registration not implemented yet');

      const providerId = `diagnostic-${Date.now()}`;
      const disposable = {
        dispose: () => {
          console.log(`Disposed diagnostic provider: ${providerId}`);
        },
      };

      this._registeredProviders.set(providerId, disposable);

      console.log(`Registered diagnostic provider: ${providerId}`);
      return disposable;
    } catch (error) {
      console.error('Failed to register diagnostic provider:', error);
      throw new Error(
        `Diagnostic provider registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Unregister a specific provider
   */
  public unregisterProvider(providerId: string): void {
    const disposable = this._registeredProviders.get(providerId);
    if (disposable) {
      disposable.dispose();
      this._registeredProviders.delete(providerId);
      console.log(`Unregistered provider: ${providerId}`);
    }
  }

  /**
   * Get list of registered provider IDs
   */
  public getRegisteredProviders(): string[] {
    return Array.from(this._registeredProviders.keys());
  }

  /**
   * Check if a provider is registered
   */
  public isProviderRegistered(providerId: string): boolean {
    return this._registeredProviders.has(providerId);
  }

  /**
   * Get activity provider for external access
   */
  public getActivityProvider(): ActivityTreeProvider | null {
    return this._activityProvider;
  }

  /**
   * Dispose all registered providers
   */
  public async dispose(): Promise<void> {
    try {
      console.log(`Disposing ${this._registeredProviders.size} registered providers...`);

      for (const [providerId, disposable] of this._registeredProviders) {
        try {
          disposable.dispose();
          console.log(`Disposed provider: ${providerId}`);
        } catch (error) {
          console.error(`Error disposing provider ${providerId}:`, error);
        }
      }

      this._registeredProviders.clear();

      // Dispose activity provider
      if (this._activityProvider) {
        this._activityProvider.dispose();
        this._activityProvider = null;
      }

      console.log('All providers disposed successfully');
    } catch (error) {
      console.error('Error during provider registry disposal:', error);
      throw error;
    }
  }
}
