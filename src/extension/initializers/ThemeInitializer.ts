/**
 * Theme Initializer
 * Handles theme system initialization and theme change listeners
 */

import * as vscode from 'vscode';
import { ThemeManager } from '../ThemeManager';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class ThemeInitializer {
  static async initialize(
    themeManager: ThemeManager,
    webviewViewProvider: WebviewViewProvider | null,
    disposables: vscode.Disposable[]
  ): Promise<any> {
    const themeInfo = await themeManager.getCurrentTheme();

    // Listen for theme changes
    const themeDisposable = themeManager.onThemeChanged(newTheme => {
      // Notify webview of theme change
      if (webviewViewProvider) {
        void webviewViewProvider.postMessage({
          type: 'themeChanged',
          payload: newTheme,
        });
      }
    });

    disposables.push(themeDisposable);
    return themeInfo;
  }
}
