/**
 * Webview Initializer
 * Handles webview view provider initialization and message handling
 */

import * as vscode from 'vscode';
import { VIEWS } from '../../shared/constants';
import { WebviewViewProvider } from '../WebviewViewProvider';
import { MessageHandler } from '../handlers/MessageHandler';

export class WebviewInitializer {
  private static _messageHandler: MessageHandler | null = null;

  static async initialize(
    context: vscode.ExtensionContext,
    messageHandler: MessageHandler | null,
    disposables: vscode.Disposable[]
  ): Promise<WebviewViewProvider> {
    // Create webview view provider
    const webviewViewProvider = new WebviewViewProvider(context);

    // Register the webview view provider
    const providerDisposable = vscode.window.registerWebviewViewProvider(
      VIEWS.CHAT_VIEW,
      webviewViewProvider,
      {
        webviewOptions: {
          retainContextWhenHidden: true,
        },
      }
    );

    disposables.push(providerDisposable);

    // Listen for webview messages
    const messageDisposable = webviewViewProvider.onMessage(async message => {
      const handler = messageHandler || this._messageHandler;
      if (handler) {
        await handler.handleMessage(message);
      }
    });

    disposables.push(messageDisposable);

    console.log('Webview view provider initialized successfully');
    return webviewViewProvider;
  }

  /**
   * Set message handler after initialization
   */
  static async setMessageHandler(
    webviewViewProvider: WebviewViewProvider,
    messageHandler: MessageHandler
  ): Promise<void> {
    this._messageHandler = messageHandler;
    console.log('[WebviewInitializer] Message handler set');
  }
}
