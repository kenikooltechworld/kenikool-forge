import * as vscode from 'vscode';
import { ExtensionConfiguration, ModelId } from '../shared/types';

/**
 * Configuration manager class for handling VS Code settings
 * Implements proper configuration lifecycle and change notifications
 */
export class ConfigurationManager {
  private _configurationChangeEmitter = new vscode.EventEmitter<ExtensionConfiguration>();
  private _configurationDisposable: vscode.Disposable | null = null;

  public readonly onConfigurationChanged = this._configurationChangeEmitter.event;

  constructor() {
    // Set up configuration change listener
    this._configurationDisposable = vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('kenikool-forge')) {
        void this._handleConfigurationChange();
      }
    });
  }

  /**
   * Load current extension configuration
   */
  public async loadConfiguration(): Promise<ExtensionConfiguration> {
    try {
      const config = vscode.workspace.getConfiguration('kenikool-forge');

      const ollamaConfig = {
        endpoint: config.get<string>('ollama.endpoint') ?? 'http://localhost:11434',
        defaultModel: config.get<ModelId>('ollama.defaultModel') ?? 'qwen3-coder:480b-cloud',
      };

      // Handle optional properties separately
      const apiKey = config.get<string>('ollama.apiKey');
      const timeout = config.get<number>('ollama.timeout');
      const retryAttempts = config.get<number>('ollama.retryAttempts');

      const configuration: ExtensionConfiguration = {
        ollama: {
          ...ollamaConfig,
          ...(apiKey !== undefined && { apiKey }),
          ...(timeout !== undefined && { timeout }),
          ...(retryAttempts !== undefined && { retryAttempts }),
        },
        ui: {
          theme: config.get<'auto' | 'light' | 'dark'>('ui.theme') ?? 'auto',
          animations: config.get<boolean>('ui.animations') ?? true,
        },
        features: {
          autopilot: config.get<boolean>('features.autopilot') ?? false,
        },
        context: {
          maxContinuations: config.get<number>('context.maxContinuations') ?? 5,
          workBudgetPercentage: config.get<number>('context.workBudgetPercentage') ?? 85,
          summaryBudgetPercentage: config.get<number>('context.summaryBudgetPercentage') ?? 5,
          enableCheckpoints: config.get<boolean>('context.enableCheckpoints') ?? true,
        },
      };

      // Validate configuration
      this._validateConfiguration(configuration);

      return configuration;
    } catch (error) {
      console.error('Failed to load configuration:', error);

      // Return default configuration on error
      return this._getDefaultConfiguration();
    }
  }

  /**
   * Update extension configuration
   */
  public async updateConfiguration(updates: Record<string, unknown>): Promise<void> {
    try {
      const config = vscode.workspace.getConfiguration('kenikool-forge');

      for (const [key, value] of Object.entries(updates)) {
        await config.update(
          key.replace('kenikool-forge.', ''),
          value,
          vscode.ConfigurationTarget.Global
        );
      }

      console.log('Configuration updated successfully:', updates);
    } catch (error) {
      console.error('Failed to update configuration:', error);
      throw new Error(
        `Configuration update failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get a specific configuration value
   */
  public getConfigurationValue<T>(key: string, defaultValue: T): T {
    try {
      const config = vscode.workspace.getConfiguration('kenikool-forge');
      return config.get<T>(key) ?? defaultValue;
    } catch (error) {
      console.error(`Failed to get configuration value for ${key}:`, error);
      return defaultValue;
    }
  }

  /**
   * Reset configuration to defaults
   */
  public async resetConfiguration(): Promise<void> {
    try {
      const config = vscode.workspace.getConfiguration('kenikool-forge');
      const defaultConfig = this._getDefaultConfiguration();

      await config.update(
        'ollama.endpoint',
        defaultConfig.ollama.endpoint,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'ollama.defaultModel',
        defaultConfig.ollama.defaultModel,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'ollama.timeout',
        defaultConfig.ollama.timeout,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'ollama.retryAttempts',
        defaultConfig.ollama.retryAttempts,
        vscode.ConfigurationTarget.Global
      );
      await config.update('ui.theme', defaultConfig.ui.theme, vscode.ConfigurationTarget.Global);
      await config.update(
        'ui.animations',
        defaultConfig.ui.animations,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'features.autopilot',
        defaultConfig.features.autopilot,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'context.maxContinuations',
        defaultConfig.context.maxContinuations,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'context.workBudgetPercentage',
        defaultConfig.context.workBudgetPercentage,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'context.summaryBudgetPercentage',
        defaultConfig.context.summaryBudgetPercentage,
        vscode.ConfigurationTarget.Global
      );
      await config.update(
        'context.enableCheckpoints',
        defaultConfig.context.enableCheckpoints,
        vscode.ConfigurationTarget.Global
      );

      // Clear optional API key
      await config.update('ollama.apiKey', undefined, vscode.ConfigurationTarget.Global);

      console.log('Configuration reset to defaults');
    } catch (error) {
      console.error('Failed to reset configuration:', error);
      throw new Error(
        `Configuration reset failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Dispose configuration manager
   */
  public async dispose(): Promise<void> {
    try {
      this._configurationDisposable?.dispose();
      this._configurationChangeEmitter.dispose();
      console.log('Configuration manager disposed successfully');
    } catch (error) {
      console.error('Error during configuration manager disposal:', error);
      throw error;
    }
  }

  /**
   * Handle configuration changes
   */
  private async _handleConfigurationChange(): Promise<void> {
    try {
      const newConfiguration = await this.loadConfiguration();
      this._configurationChangeEmitter.fire(newConfiguration);
      console.log('Configuration change detected and processed');
    } catch (error) {
      console.error('Error handling configuration change:', error);
    }
  }

  /**
   * Validate configuration values
   */
  private _validateConfiguration(config: ExtensionConfiguration): void {
    // Validate Ollama endpoint
    if (!config.ollama.endpoint || typeof config.ollama.endpoint !== 'string') {
      throw new Error('Invalid Ollama endpoint configuration');
    }

    try {
      new URL(config.ollama.endpoint);
    } catch {
      throw new Error('Ollama endpoint must be a valid URL');
    }

    // Validate model ID
    const validModels: ModelId[] = [
      'qwen3-coder:480b-cloud',
      'gpt-oss:20b-cloud',
      'gpt-oss:120b-cloud',
    ];

    if (!validModels.includes(config.ollama.defaultModel)) {
      throw new Error(`Invalid model ID: ${config.ollama.defaultModel}`);
    }

    // Validate optional Ollama settings only if they are provided
    if (config.ollama.apiKey !== undefined && typeof config.ollama.apiKey !== 'string') {
      throw new Error('Ollama API key must be a string');
    }

    if (config.ollama.timeout !== undefined) {
      if (typeof config.ollama.timeout !== 'number' || config.ollama.timeout <= 0) {
        throw new Error('Ollama timeout must be a positive number');
      }
    }

    if (config.ollama.retryAttempts !== undefined) {
      if (typeof config.ollama.retryAttempts !== 'number' || config.ollama.retryAttempts < 0) {
        throw new Error('Ollama retry attempts must be a non-negative number');
      }
    }

    // Validate UI theme
    const validThemes = ['auto', 'light', 'dark'];
    if (!validThemes.includes(config.ui.theme)) {
      throw new Error(`Invalid UI theme: ${config.ui.theme}`);
    }

    // Validate boolean values
    if (typeof config.ui.animations !== 'boolean') {
      throw new Error('UI animations setting must be a boolean');
    }

    if (typeof config.features.autopilot !== 'boolean') {
      throw new Error('Autopilot feature setting must be a boolean');
    }

    // Validate context settings
    if (
      typeof config.context.maxContinuations !== 'number' ||
      config.context.maxContinuations < 1 ||
      config.context.maxContinuations > 20
    ) {
      throw new Error('Max continuations must be between 1 and 20');
    }

    if (
      typeof config.context.workBudgetPercentage !== 'number' ||
      config.context.workBudgetPercentage < 70 ||
      config.context.workBudgetPercentage > 95
    ) {
      throw new Error('Work budget percentage must be between 70 and 95');
    }

    if (
      typeof config.context.summaryBudgetPercentage !== 'number' ||
      config.context.summaryBudgetPercentage < 3 ||
      config.context.summaryBudgetPercentage > 10
    ) {
      throw new Error('Summary budget percentage must be between 3 and 10');
    }

    if (typeof config.context.enableCheckpoints !== 'boolean') {
      throw new Error('Enable checkpoints setting must be a boolean');
    }
  }

  /**
   * Get default configuration
   */
  private _getDefaultConfiguration(): ExtensionConfiguration {
    return {
      ollama: {
        endpoint: 'http://localhost:11434',
        defaultModel: 'qwen3-coder:480b-cloud',
        timeout: 30000,
        retryAttempts: 3,
      },
      ui: {
        theme: 'auto',
        animations: true,
      },
      features: {
        autopilot: false,
      },
      context: {
        maxContinuations: 5,
        workBudgetPercentage: 85,
        summaryBudgetPercentage: 5,
        enableCheckpoints: true,
      },
    };
  }
}
