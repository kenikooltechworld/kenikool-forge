/**
 * Ollama Initializer
 * Handles Ollama client initialization and connection management
 */

import * as vscode from 'vscode';
import { OllamaClient } from '../../core/ollama/OllamaClient';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class OllamaInitializer {
  static async initialize(
    ollamaClient: OllamaClient,
    defaultModel: string,
    webviewViewProvider: WebviewViewProvider | null,
    disposables: vscode.Disposable[]
  ): Promise<void> {
    try {
      console.log(`Initializing Ollama client with default model: ${defaultModel}`);

      // Listen for connection status changes
      const statusDisposable = ollamaClient.onConnectionStatusChanged(
        ({ modelId, status }: { modelId: string; status: string }) => {
          console.log(`Model ${modelId} connection status changed to: ${status}`);

          // Notify webview of status change
          if (webviewViewProvider) {
            void webviewViewProvider.postMessage({
              type: 'modelConnectionStatus',
              payload: { modelId, status },
            });
          }
        }
      );

      disposables.push(statusDisposable);

      // Connect to model in background (non-blocking)
      void ollamaClient
        .connectToModel(defaultModel)
        .then(() => {
          console.log('Ollama client initialized successfully');
        })
        .catch((error: any) => {
          console.error('Failed to connect to Ollama model:', error);
          void vscode.window.showWarningMessage(
            `Ollama connection failed: ${error instanceof Error ? error.message : 'Unknown error'}. AI features will be unavailable until connection is established.`
          );
        });

      console.log('Ollama client setup completed (connection in progress)');
    } catch (error) {
      console.error('Failed to initialize Ollama client:', error);
      void vscode.window.showWarningMessage(
        `Ollama client initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}. Some AI features may be unavailable.`
      );
    }
  }
}
