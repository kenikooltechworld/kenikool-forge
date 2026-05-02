/**
 * Configuration Listener Initializer
 * Handles configuration change listeners
 */

import * as vscode from 'vscode';
import { OllamaClient } from '../../core/ollama/OllamaClient';
import { ConfigurationManager } from '../ConfigurationManager';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class ConfigurationListenerInitializer {
  static initialize(
    configurationManager: ConfigurationManager,
    ollamaClient: OllamaClient,
    webviewViewProvider: WebviewViewProvider | null,
    disposables: vscode.Disposable[]
  ): void {
    const configDisposable = configurationManager.onConfigurationChanged(async (newConfig: any) => {
      const oldModel = (configurationManager as any)._currentConfig?.ollama?.defaultModel;
      const newModel = newConfig.ollama.defaultModel;

      // Handle model change if default model changed
      if (oldModel !== newModel) {
        try {
          await ollamaClient.switchModel(newModel);
          console.log(`Model automatically switched to: ${newModel}`);
        } catch (error) {
          console.error(`Failed to switch model to ${newModel}:`, error);
        }
      }

      // Notify webview of configuration change
      if (webviewViewProvider) {
        await webviewViewProvider.postMessage({
          type: 'configurationChanged',
          payload: newConfig,
        });
      }
    });

    disposables.push(configDisposable);
  }
}
