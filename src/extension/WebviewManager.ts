import * as vscode from 'vscode';
import { ThemeInfo, WebviewMessage } from '../shared/types';

/**
 * Webview manager class for handling React webview interface
 * Implements proper webview lifecycle and communication
 */
export class WebviewManager {
  private _panel: vscode.WebviewPanel | null = null;
  private _context: vscode.ExtensionContext | null = null;
  private _visibilityChangeEmitter = new vscode.EventEmitter<boolean>();
  private _messageEmitter = new vscode.EventEmitter<WebviewMessage>();
  private _disposables: vscode.Disposable[] = [];

  public readonly onVisibilityChanged = this._visibilityChangeEmitter.event;
  public readonly onMessage = this._messageEmitter.event;

  /**
   * Initialize webview with React application
   */
  public async initialize(context: vscode.ExtensionContext, themeInfo: ThemeInfo): Promise<void> {
    try {
      this._context = context;
      await this._createWebviewPanel(themeInfo);
      console.log('Webview manager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize webview manager:', error);
      throw new Error(
        `Webview initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Show webview panel
   */
  public async show(): Promise<void> {
    try {
      if (!this._panel) {
        if (!this._context) {
          throw new Error('Webview manager not initialized');
        }
        // Create new panel if it doesn't exist
        const themeInfo: ThemeInfo = {
          kind: 'dark',
          colors: {
            background: '#1e1e1e',
            foreground: '#cccccc',
            primary: '#0ea5e9',
            secondary: '#64748b',
          },
        };
        await this._createWebviewPanel(themeInfo);
      }

      this._panel?.reveal(vscode.ViewColumn.One);
      console.log('Webview panel shown');
    } catch (error) {
      console.error('Failed to show webview panel:', error);
      throw new Error(
        `Failed to show webview: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Hide webview panel
   */
  public hide(): void {
    if (this._panel) {
      this._panel.dispose();
    }
  }

  /**
   * Post message to webview
   */
  public async postMessage(message: WebviewMessage): Promise<boolean> {
    try {
      if (!this._panel) {
        console.warn('Cannot post message: webview panel not available');
        return false;
      }

      const success = await this._panel.webview.postMessage(message);
      if (success) {
        console.log('Message posted to webview:', message.type);
      } else {
        console.warn('Failed to post message to webview:', message.type);
      }
      return success;
    } catch (error) {
      console.error('Error posting message to webview:', error);
      return false;
    }
  }

  /**
   * Send tabs update to webview
   */
  public async sendTabsUpdate(tabs: any[], activeTabId: string): Promise<boolean> {
    console.log('[WebviewManager] Sending tabs update:', tabs.length, 'tabs, active:', activeTabId);
    console.log(
      '[WebviewManager] Tab details:',
      tabs.map(t => ({ id: t.id, title: t.title }))
    );

    return this.postMessage({
      type: 'tabsUpdate',
      payload: {
        tabs: tabs.map(t => ({ id: t.id, title: t.title })),
        activeTabId,
      },
    });
  }

  /**
   * Set tab event handlers
   */
  public setTabHandlers(handlers: {
    onCreate: () => void;
    onSwitch: (tabId: string) => void;
    onClose: (tabId: string) => void;
    onRename: (tabId: string, newTitle: string) => void;
  }): void {
    // Listen for tab events from webview
    const disposable = this.onMessage((message: WebviewMessage) => {
      try {
        switch (message.type) {
          case 'createTab':
            console.log('[WebviewManager] Tab create event');
            handlers.onCreate();
            break;
          case 'switchTab':
            console.log('[WebviewManager] Tab switch event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId) {
              handlers.onSwitch((message.payload as any).tabId);
            }
            break;
          case 'closeTab':
            console.log('[WebviewManager] Tab close event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId) {
              handlers.onClose((message.payload as any).tabId);
            }
            break;
          case 'renameTab':
            console.log('[WebviewManager] Tab rename event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId && (message.payload as any)?.newTitle) {
              handlers.onRename((message.payload as any).tabId, (message.payload as any).newTitle);
            }
            break;
        }
      } catch (error) {
        console.error('[WebviewManager] Error handling tab event:', error);
      }
    });

    this._disposables.push(disposable);
  }

  /**
   * Check if webview is visible
   */
  public isVisible(): boolean {
    return this._panel?.visible ?? false;
  }

  /**
   * Dispose webview manager
   */
  public async dispose(): Promise<void> {
    try {
      console.log('Disposing webview manager...');

      // Dispose all event listeners
      this._disposables.forEach(disposable => {
        try {
          disposable.dispose();
        } catch (error) {
          console.error('Error disposing webview resource:', error);
        }
      });
      this._disposables = [];

      // Dispose panel
      if (this._panel) {
        this._panel.dispose();
        this._panel = null;
      }

      // Dispose event emitters
      this._visibilityChangeEmitter.dispose();
      this._messageEmitter.dispose();

      this._context = null;
      console.log('Webview manager disposed successfully');
    } catch (error) {
      console.error('Error during webview manager disposal:', error);
      throw error;
    }
  }

  /**
   * Create webview panel with React application
   */
  private async _createWebviewPanel(themeInfo: ThemeInfo): Promise<void> {
    if (!this._context) {
      throw new Error('Extension context not available');
    }

    try {
      // Create webview panel
      this._panel = vscode.window.createWebviewPanel(
        'kenikool-forge.chat',
        'Kenikool Forge',
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [
            vscode.Uri.joinPath(this._context.extensionUri, 'dist', 'webview'),
            vscode.Uri.joinPath(this._context.extensionUri, 'assets'),
          ],
        }
      );

      // Set webview HTML content
      this._panel.webview.html = this._getWebviewContent(
        this._panel.webview,
        this._context.extensionUri,
        themeInfo
      );

      // Set up message handling
      const messageDisposable = this._panel.webview.onDidReceiveMessage(message => {
        this._handleWebviewMessage(message as WebviewMessage);
      });
      this._disposables.push(messageDisposable);

      // Set up visibility change handling
      const visibilityDisposable = this._panel.onDidChangeViewState(event => {
        const visible = event.webviewPanel.visible;
        this._visibilityChangeEmitter.fire(visible);
        console.log('Webview visibility changed:', visible);
      });
      this._disposables.push(visibilityDisposable);

      // Set up disposal handling
      const disposeDisposable = this._panel.onDidDispose(() => {
        this._panel = null;
        this._visibilityChangeEmitter.fire(false);
        console.log('Webview panel disposed');
      });
      this._disposables.push(disposeDisposable);

      console.log('Webview panel created successfully');
    } catch (error) {
      console.error('Failed to create webview panel:', error);
      throw error;
    }
  }

  /**
   * Generate webview HTML content
   */
  private _getWebviewContent(
    webview: vscode.Webview,
    extensionUri: vscode.Uri,
    themeInfo: ThemeInfo
  ): string {
    // Get paths to webview assets
    const webviewUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'dist', 'webview'));
    const assetsUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'assets'));

    // Generate nonce for security
    const nonce = this._generateNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="
        default-src 'none';
        script-src ${webview.cspSource} 'nonce-${nonce}';
        style-src ${webview.cspSource} 'unsafe-inline';
        img-src ${webview.cspSource} ${assetsUri} data: https:;
        font-src ${webview.cspSource};
        connect-src ${webview.cspSource} ws: wss: http: https:;
    ">
    <title>Kenikool Forge</title>
    <link rel="stylesheet" href="${webviewUri}/assets/main.css">
</head>
<body>
    <div id="root"></div>
    
    <script nonce="${nonce}">
        // Initialize VS Code API
        const vscode = acquireVsCodeApi();
        
        // Set initial theme
        window.initialTheme = ${JSON.stringify(themeInfo)};
        
        // Set up message passing
        window.vscodePostMessage = (message) => {
            vscode.postMessage(message);
        };
        
        // Listen for messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            if (window.handleExtensionMessage) {
                window.handleExtensionMessage(message);
            }
        });
        
        console.log('Kenikool Forge webview initialized successfully');
    </script>
    <script type="module" nonce="${nonce}" src="${webviewUri}/assets/main.js"></script>
</body>
</html>`;
  }

  /**
   * Handle messages from webview
   */
  private _handleWebviewMessage(message: WebviewMessage): void {
    try {
      console.log('Received message from webview:', message.type);
      this._messageEmitter.fire(message);

      // Handle specific message types
      switch (message.type) {
        case 'ready':
          console.log('Webview reported ready state');
          break;
        case 'error':
          console.error('Webview reported error:', message.payload);
          break;
        case 'getAvailableModels':
          console.log('Webview requested available models');
          // Forward to ExtensionManager
          this._messageEmitter.fire(message);
          break;
        default:
          console.log('Unhandled webview message type:', message.type);
      }
    } catch (error) {
      console.error('Error handling webview message:', error);
    }
  }

  /**
   * Generate nonce for CSP
   */
  private _generateNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }
}
