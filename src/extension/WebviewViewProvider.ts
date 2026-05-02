import * as vscode from 'vscode';
import { ThemeInfo, WebviewMessage } from '../shared/types';

/**
 * Webview View Provider for Activity Bar integration
 * Implements proper sidebar webview with React application
 */
export class WebviewViewProvider implements vscode.WebviewViewProvider {
  private _view: vscode.WebviewView | undefined;
  private _context: vscode.ExtensionContext;
  private _messageEmitter = new vscode.EventEmitter<WebviewMessage>();
  private _disposables: vscode.Disposable[] = [];
  private _isWebviewReady = false;
  private _messageQueue: WebviewMessage[] = [];

  public readonly onMessage = this._messageEmitter.event;

  constructor(context: vscode.ExtensionContext) {
    this._context = context;
  }

  /**
   * Called when the view is first resolved
   */
  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    token: vscode.CancellationToken
  ): void | Thenable<void> {
    this._view = webviewView;

    // Configure webview options
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._context.extensionUri, 'dist', 'webview'),
        vscode.Uri.joinPath(this._context.extensionUri, 'assets'),
      ],
    };

    // Set webview HTML content
    const themeInfo = this._getThemeInfo();
    webviewView.webview.html = this._getWebviewContent(webviewView.webview, themeInfo);

    // Set up message handling
    const messageDisposable = webviewView.webview.onDidReceiveMessage(message => {
      void this._handleWebviewMessage(message as WebviewMessage);
    });
    this._disposables.push(messageDisposable);

    // Set up disposal handling
    const disposeDisposable = webviewView.onDidDispose(() => {
      this._view = undefined;
      console.log('Webview view disposed');
    });
    this._disposables.push(disposeDisposable);

    console.log('Webview view resolved successfully');
  }

  /**
   * Post message to webview
   */
  public async postMessage(message: WebviewMessage): Promise<boolean> {
    try {
      if (!this._view) {
        console.warn('Cannot post message: webview view not available');
        return false;
      }

      // If webview is not ready, queue the message
      if (!this._isWebviewReady) {
        console.log('Webview not ready, queueing message:', message.type);
        this._messageQueue.push(message);
        return true; // Return true since we queued it
      }

      const success = await this._view.webview.postMessage(message);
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
    console.log(
      '[WebviewViewProvider] Sending tabs update:',
      tabs.length,
      'tabs, active:',
      activeTabId
    );
    console.log(
      '[WebviewViewProvider] Tab details:',
      tabs.map(t => ({ id: t.id, title: t.title }))
    );

    return this.postMessage({
      type: 'tabsUpdate',
      payload: {
        tabs: tabs.map(t => ({
          id: t.id,
          title: t.title,
          messages: t.messages || [],
          createdAt: t.createdAt,
          lastActiveAt: t.lastActiveAt,
        })),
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
            console.log('[WebviewViewProvider] Tab create event');
            handlers.onCreate();
            break;
          case 'switchTab':
            console.log('[WebviewViewProvider] Tab switch event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId) {
              handlers.onSwitch((message.payload as any).tabId);
            }
            break;
          case 'closeTab':
            console.log('[WebviewViewProvider] Tab close event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId) {
              handlers.onClose((message.payload as any).tabId);
            }
            break;
          case 'renameTab':
            console.log('[WebviewViewProvider] Tab rename event:', (message.payload as any)?.tabId);
            if ((message.payload as any)?.tabId && (message.payload as any)?.newTitle) {
              handlers.onRename((message.payload as any).tabId, (message.payload as any).newTitle);
            }
            break;
        }
      } catch (error) {
        console.error('[WebviewViewProvider] Error handling tab event:', error);
      }
    });

    this._disposables.push(disposable);
  }

  /**
   * Flush queued messages to webview
   */
  private async _flushMessageQueue(): Promise<void> {
    if (this._messageQueue.length === 0) {
      return;
    }

    console.log(`Flushing ${this._messageQueue.length} queued messages to webview`);

    const messages = [...this._messageQueue];
    this._messageQueue = [];

    for (const message of messages) {
      try {
        if (this._view) {
          const success = await this._view.webview.postMessage(message);
          if (success) {
            console.log('Queued message posted to webview:', message.type);
          } else {
            console.warn('Failed to post queued message:', message.type);
            // Re-queue if failed
            this._messageQueue.push(message);
          }
        }
      } catch (error) {
        console.error('Error posting queued message:', error);
      }
    }
  }

  /**
   * Check if webview is visible
   */
  public isVisible(): boolean {
    return this._view?.visible ?? false;
  }

  /**
   * Dispose webview view provider
   */
  public dispose(): void {
    try {
      console.log('Disposing webview view provider...');

      // Dispose all event listeners
      this._disposables.forEach(disposable => {
        try {
          disposable.dispose();
        } catch (error) {
          console.error('Error disposing webview resource:', error);
        }
      });
      this._disposables = [];

      // Dispose event emitters
      this._messageEmitter.dispose();

      this._view = undefined;
      console.log('Webview view provider disposed successfully');
    } catch (error) {
      console.error('Error during webview view provider disposal:', error);
      throw error;
    }
  }

  /**
   * Get current theme information
   */
  private _getThemeInfo(): ThemeInfo {
    const theme = vscode.window.activeColorTheme;
    const kind = theme.kind === vscode.ColorThemeKind.Light ? 'light' : 'dark';

    return {
      kind,
      colors: {
        background: '#1e1e1e',
        foreground: '#cccccc',
        primary: '#0ea5e9',
        secondary: '#64748b',
      },
    };
  }

  /**
   * Generate webview HTML content
   */
  private _getWebviewContent(webview: vscode.Webview, themeInfo: ThemeInfo): string {
    // Get paths to webview assets
    const webviewUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._context.extensionUri, 'dist', 'webview')
    );
    const assetsUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._context.extensionUri, 'assets')
    );

    // Generate nonce for security
    const nonce = this._generateNonce();

    // CRITICAL: Use absolute webview URIs for all assets to ensure proper loading
    const mainJsUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._context.extensionUri, 'dist', 'webview', 'assets', 'main.js')
    );
    const mainCssUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._context.extensionUri, 'dist', 'webview', 'assets', 'main.css')
    );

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
    <base href="${webviewUri}/">
    <title>Kenikool Forge</title>
    <link rel="stylesheet" href="${mainCssUri}">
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
            console.log('[Webview] Sending message to extension:', message.type);
            vscode.postMessage(message);
        };
        
        // Listen for messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            console.log('[Webview] Received message from extension:', message.type);
            if (window.handleExtensionMessage) {
                window.handleExtensionMessage(message);
            }
        });
        
        console.log('[Webview] Kenikool Forge webview initialized successfully');
        console.log('[Webview] Initial theme:', window.initialTheme);
    </script>
    <script type="module" nonce="${nonce}" src="${mainJsUri}"></script>
</body>
</html>`;
  }

  /**
   * Handle messages from webview
   */
  private async _handleWebviewMessage(message: WebviewMessage): Promise<void> {
    try {
      console.log('Received message from webview:', message.type);

      // Handle ready message specially
      if (message.type === 'ready') {
        console.log('Webview reported ready state');
        this._isWebviewReady = true;
        // Flush any queued messages BEFORE sending extensionReady
        await this._flushMessageQueue();
        // Send confirmation that extension is ready
        await this.postMessage({
          type: 'extensionReady',
          payload: { timestamp: Date.now() },
        });
      }

      this._messageEmitter.fire(message);

      // Handle specific message types
      switch (message.type) {
        case 'error':
          console.error('Webview reported error:', message.payload);
          break;
        default:
          console.log('Forwarding webview message:', message.type);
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
