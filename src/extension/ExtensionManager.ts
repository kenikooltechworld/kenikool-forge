/**
 * Kenikool Forge Extension Manager
 *
 * Main orchestrator for extension lifecycle and component initialization.
 * Delegates initialization to specialized initializer classes to maintain
 * single responsibility and keep file size under 500 lines.
 */

import * as vscode from 'vscode';
import { SpecWorkflow } from '../core/SpecWorkflow';
import { ToolSystem } from '../core/ToolSystem';
import { OllamaClient } from '../core/ollama/OllamaClient';
import { DEFAULT_MODEL, MESSAGE_TYPES, OLLAMA_CONFIG, VIEWS } from '../shared/constants';
import { ExtensionState } from '../shared/types';
import { CommandRegistry } from './CommandRegistry';
import { ConfigurationManager } from './ConfigurationManager';
import { ConversationManager } from './ConversationManager';
import { ConversationTabSystem } from './ConversationTabSystem';
import { ProviderRegistry } from './ProviderRegistry';
import { SpecWorkflowCommands } from './SpecWorkflowCommands';
import { ThemeManager } from './ThemeManager';
import { WebviewViewProvider } from './WebviewViewProvider';
import { MessageHandler } from './handlers/MessageHandler';
import { CommandInitializer } from './initializers/CommandInitializer';
import { ConfigurationListenerInitializer } from './initializers/ConfigurationListenerInitializer';
import { OllamaInitializer } from './initializers/OllamaInitializer';
import { SpecWorkflowInitializer } from './initializers/SpecWorkflowInitializer';
import { TabSystemInitializer } from './initializers/TabSystemInitializer';
import { ThemeInitializer } from './initializers/ThemeInitializer';
import { ToolSystemInitializer } from './initializers/ToolSystemInitializer';
import { WebviewInitializer } from './initializers/WebviewInitializer';

/**
 * Main extension manager - orchestrates all extension functionality
 */
export class ExtensionManager {
  private static instance: ExtensionManager | null = null;
  private _context: vscode.ExtensionContext | null = null;
  private _state: ExtensionState;
  private _commandRegistry: CommandRegistry;
  private _configurationManager: ConfigurationManager;
  private _tabSystem: ConversationTabSystem | null = null;
  private _webviewViewProvider: WebviewViewProvider | null = null;
  private _messageHandler: MessageHandler | null = null;
  private _themeManager: ThemeManager;
  private _providerRegistry: ProviderRegistry;
  private _ollamaClient: OllamaClient | null = null;
  private _toolSystem: ToolSystem | null = null;
  private _specWorkflow: SpecWorkflow | null = null;
  private _specWorkflowCommands: SpecWorkflowCommands | null = null;
  private _disposables: vscode.Disposable[] = [];

  private constructor() {
    this._state = {
      isActivated: false,
      webviewVisible: false,
      currentTheme: {
        kind: 'dark',
        colors: {
          background: '#1e1e1e',
          foreground: '#cccccc',
          primary: '#0ea5e9',
          secondary: '#64748b',
        },
      },
      configuration: {
        ollama: {
          endpoint: OLLAMA_CONFIG.DEFAULT_ENDPOINT,
          defaultModel: DEFAULT_MODEL,
        },
        ui: {
          theme: 'auto',
          animations: true,
        },
        features: {
          autopilot: false,
        },
      },
    };

    // Initialize managers with dependency injection
    this._configurationManager = new ConfigurationManager();
    this._commandRegistry = new CommandRegistry();
    this._themeManager = new ThemeManager();
    this._providerRegistry = new ProviderRegistry();
    this._ollamaClient = new OllamaClient(this._configurationManager);
    this._toolSystem = new ToolSystem();
  }

  /**
   * Singleton pattern implementation
   */
  public static getInstance(): ExtensionManager {
    if (!ExtensionManager.instance) {
      ExtensionManager.instance = new ExtensionManager();
    }
    return ExtensionManager.instance;
  }

  /**
   * Activate the extension - called by VS Code
   */
  public async activate(context: vscode.ExtensionContext): Promise<void> {
    try {
      this._context = context;

      // Load configuration
      await this._loadConfiguration();

      // Get workspace root and pass to OllamaClient
      const workspaceRoot = this._getWorkspaceRoot();
      if (workspaceRoot) {
        this._ollamaClient!.setWorkspaceRoot(workspaceRoot);
      }

      // Initialize theme system
      this._state.currentTheme = await ThemeInitializer.initialize(
        this._themeManager,
        this._webviewViewProvider,
        this._disposables
      );

      // Register all providers
      await this._registerProviders();

      // Initialize webview view provider
      this._webviewViewProvider = await WebviewInitializer.initialize(
        context,
        null, // Will be set after tab system is initialized
        this._disposables
      );

      // Initialize tab system FIRST
      this._tabSystem = await TabSystemInitializer.initialize(
        context,
        this._webviewViewProvider,
        this._disposables
      );

      // Initialize Ollama client
      await OllamaInitializer.initialize(
        this.getOllamaClient(),
        this._state.configuration.ollama.defaultModel,
        this._webviewViewProvider,
        this._disposables
      );

      // Initialize Tool System BEFORE MessageHandler so tools are available
      await ToolSystemInitializer.initialize(this.getToolSystem(), context);

      // Create MessageHandler after all systems are initialized
      this._messageHandler = new MessageHandler(
        this._tabSystem,
        new ConversationManager(context),
        this._webviewViewProvider,
        this.getOllamaClient(),
        this._configurationManager,
        this._toolSystem
      );

      // Now set the message handler in WebviewInitializer
      await WebviewInitializer.setMessageHandler(this._webviewViewProvider, this._messageHandler);

      // Initialize Spec Workflow System
      const specResult = await SpecWorkflowInitializer.initialize(this._webviewViewProvider);
      if (specResult) {
        this._specWorkflow = specResult.specWorkflow;
        this._specWorkflowCommands = specResult.specWorkflowCommands;
      }

      // NOTE: AI Reasoning System initialization is deferred to lazy-loading
      // It will be initialized on-demand when first needed, not during extension activation
      // This prevents bundling issues and allows the extension to activate quickly

      // Register all commands
      await CommandInitializer.initialize(
        this._commandRegistry,
        this._specWorkflowCommands,
        {
          onOpenChat: () => this._handleOpenChat(),
          onNewConversation: () => this._handleNewConversation(),
          onSelectModel: () => this._handleSelectModel(),
          onAskAI: () => this._handleAskAI(),
          onShowSettings: () => this._handleShowSettings(),
          onToggleAutopilot: () => this._handleToggleAutopilot(),
          onOpenSpecDashboard: () => this._handleOpenSpecDashboard(),
        },
        this._disposables
      );

      // Set up configuration change listeners
      ConfigurationListenerInitializer.initialize(
        this._configurationManager,
        this.getOllamaClient(),
        this._webviewViewProvider,
        this._disposables
      );

      // Mark as activated
      this._state.isActivated = true;

      console.log('Kenikool Forge extension activated successfully');

      // Show welcome message
      void vscode.window.showInformationMessage(
        'Kenikool Forge is now active! Click the robot icon in the activity bar to get started.'
      );
    } catch (error) {
      console.error('Failed to activate Kenikool Forge extension:', error);
      void vscode.window.showErrorMessage(
        `Failed to activate Kenikool Forge: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      throw error;
    }
  }

  /**
   * Deactivate the extension - called by VS Code
   */
  public async deactivate(): Promise<void> {
    try {
      console.log('Deactivating Kenikool Forge extension...');

      // Dispose all resources
      this._disposables.forEach(disposable => {
        try {
          disposable.dispose();
        } catch (error) {
          console.error('Error disposing resource:', error);
        }
      });
      this._disposables = [];

      // Clean up managers
      if (this._webviewViewProvider) {
        this._webviewViewProvider.dispose();
        this._webviewViewProvider = null;
      }
      await this._commandRegistry.dispose();
      await this._providerRegistry.dispose();
      await this._themeManager.dispose();
      await this._configurationManager.dispose();
      if (this._ollamaClient) {
        await this._ollamaClient.dispose();
        this._ollamaClient = null;
      }
      if (this._toolSystem) {
        await this._toolSystem.dispose();
        this._toolSystem = null;
      }

      // Reset state
      this._state.isActivated = false;
      this._state.webviewVisible = false;
      this._context = null;

      console.log('Kenikool Forge extension deactivated successfully');
    } catch (error) {
      console.error('Error during extension deactivation:', error);
    }
  }

  /**
   * Get current extension state
   */
  public getState(): Readonly<ExtensionState> {
    return { ...this._state };
  }

  /**
   * Get extension context
   */
  public getContext(): vscode.ExtensionContext {
    if (!this._context) {
      throw new Error('Extension context not available - extension may not be activated');
    }
    return this._context;
  }

  /**
   * Get configuration manager
   */
  public getConfigurationManager(): ConfigurationManager {
    return this._configurationManager;
  }

  /**
   * Get tab system
   */
  public getTabSystem(): ConversationTabSystem {
    if (!this._tabSystem) {
      throw new Error('Tab system not initialized');
    }
    return this._tabSystem;
  }

  /**
   * Get webview view provider
   */
  public getWebviewViewProvider(): WebviewViewProvider {
    if (!this._webviewViewProvider) {
      throw new Error('Webview view provider not initialized');
    }
    return this._webviewViewProvider;
  }

  /**
   * Get theme manager
   */
  public getThemeManager(): ThemeManager {
    return this._themeManager;
  }

  /**
   * Get Ollama client
   */
  public getOllamaClient(): OllamaClient {
    if (!this._ollamaClient) {
      throw new Error('Ollama client not initialized');
    }
    return this._ollamaClient;
  }

  /**
   * Get Tool System
   */
  public getToolSystem(): ToolSystem {
    if (!this._toolSystem) {
      throw new Error('Tool system not initialized');
    }
    return this._toolSystem;
  }

  /**
   * Get Spec Workflow
   */
  public getSpecWorkflow(): SpecWorkflow {
    if (!this._specWorkflow) {
      throw new Error('Spec workflow not initialized');
    }
    return this._specWorkflow;
  }

  /**
   * Load extension configuration
   */
  private async _loadConfiguration(): Promise<void> {
    const config = await this._configurationManager.loadConfiguration();
    this._state.configuration = config;
  }

  /**
   * Get workspace root from VS Code
   */
  private _getWorkspaceRoot(): string | null {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      console.warn('No workspace folder is open');
      return null;
    }
    // Return the first workspace folder's URI path
    return workspaceFolders[0].uri.fsPath;
  }

  /**
   * Register all extension providers
   */
  private async _registerProviders(): Promise<void> {
    const activityProvider = this._providerRegistry.createActivityTreeProvider();
    const treeViewDisposable = await this._providerRegistry.registerTreeViewProvider(
      VIEWS.ACTIVITY_VIEW,
      activityProvider
    );
    this._disposables.push(treeViewDisposable);
  }

  /**
   * Command handlers
   */
  private async _handleOpenChat(): Promise<void> {
    await vscode.commands.executeCommand(`${VIEWS.CHAT_VIEW}.focus`);
  }

  private async _handleNewConversation(): Promise<void> {
    if (this._webviewViewProvider) {
      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.NEW_CONVERSATION,
        payload: {},
      });
    }
  }

  private async _handleSelectModel(): Promise<void> {
    try {
      const models = await this.getOllamaClient().getAvailableModels();
      const modelLabels = models.map(m => ({ label: m.id, description: m.name }));
      const selected = await vscode.window.showQuickPick(modelLabels, {
        placeHolder: 'Select an AI model',
      });

      if (selected) {
        await this._configurationManager.updateConfiguration({
          ollama: {
            ...this._state.configuration.ollama,
            defaultModel: selected.label,
          },
        });
      }
    } catch (error) {
      console.error('Failed to select model:', error);
      void vscode.window.showErrorMessage('Failed to select model');
    }
  }

  private async _handleAskAI(): Promise<void> {
    const question = await vscode.window.showInputBox({
      placeHolder: 'Ask Kenikool Forge a question...',
    });

    if (question) {
      if (this._webviewViewProvider) {
        await this._webviewViewProvider.postMessage({
          type: MESSAGE_TYPES.SEND_MESSAGE,
          payload: { text: question },
        });
      }
    }
  }

  private async _handleShowSettings(): Promise<void> {
    await vscode.commands.executeCommand('workbench.action.openSettings', 'kenikool-forge');
  }

  private async _handleToggleAutopilot(): Promise<void> {
    const newState = !this._state.configuration.features.autopilot;
    await this._configurationManager.updateConfiguration({
      features: {
        ...this._state.configuration.features,
        autopilot: newState,
      },
    });

    const status = newState ? 'enabled' : 'disabled';
    void vscode.window.showInformationMessage(`Autopilot mode ${status}`);
  }

  private async _handleOpenSpecDashboard(): Promise<void> {
    if (this._webviewViewProvider) {
      await this._webviewViewProvider.postMessage({
        type: 'openSpecDashboard',
        payload: {},
      });
    }
  }
}
