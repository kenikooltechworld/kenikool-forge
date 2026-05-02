import * as vscode from 'vscode';
import { ThemeInfo } from '../shared/types';

/**
 * Theme manager class for handling VS Code theme integration
 * Implements proper theme detection and change notifications
 */
export class ThemeManager {
  private _themeChangeEmitter = new vscode.EventEmitter<ThemeInfo>();
  private _colorThemeDisposable: vscode.Disposable | null = null;
  private _currentTheme: ThemeInfo | null = null;

  public readonly onThemeChanged = this._themeChangeEmitter.event;

  constructor() {
    // Set up theme change listener
    this._colorThemeDisposable = vscode.window.onDidChangeActiveColorTheme(() => {
      void this._handleThemeChange();
    });
  }

  /**
   * Get current theme information
   */
  public async getCurrentTheme(): Promise<ThemeInfo> {
    try {
      const colorTheme = vscode.window.activeColorTheme;
      const themeInfo = this._extractThemeInfo(colorTheme);
      this._currentTheme = themeInfo;
      return themeInfo;
    } catch (error) {
      console.error('Failed to get current theme:', error);
      // Return default dark theme on error
      return this._getDefaultTheme();
    }
  }

  /**
   * Get cached theme information
   */
  public getCachedTheme(): ThemeInfo {
    return this._currentTheme ?? this._getDefaultTheme();
  }

  /**
   * Check if current theme is dark
   */
  public isDarkTheme(): boolean {
    const theme = this.getCachedTheme();
    return theme.kind === 'dark' || theme.kind === 'high-contrast';
  }

  /**
   * Check if current theme is light
   */
  public isLightTheme(): boolean {
    const theme = this.getCachedTheme();
    return theme.kind === 'light';
  }

  /**
   * Check if current theme is high contrast
   */
  public isHighContrastTheme(): boolean {
    const theme = this.getCachedTheme();
    return theme.kind === 'high-contrast';
  }

  /**
   * Get theme-appropriate colors for UI elements
   */
  public getThemeColors(): ThemeInfo['colors'] {
    return this.getCachedTheme().colors;
  }

  /**
   * Dispose theme manager
   */
  public async dispose(): Promise<void> {
    try {
      this._colorThemeDisposable?.dispose();
      this._themeChangeEmitter.dispose();
      this._currentTheme = null;
      console.log('Theme manager disposed successfully');
    } catch (error) {
      console.error('Error during theme manager disposal:', error);
      throw error;
    }
  }

  /**
   * Handle theme changes
   */
  private async _handleThemeChange(): Promise<void> {
    try {
      const newTheme = await this.getCurrentTheme();
      this._themeChangeEmitter.fire(newTheme);
      console.log('Theme change detected:', newTheme.kind);
    } catch (error) {
      console.error('Error handling theme change:', error);
    }
  }

  /**
   * Extract theme information from VS Code color theme
   */
  private _extractThemeInfo(colorTheme: vscode.ColorTheme): ThemeInfo {
    // Determine theme kind
    let kind: ThemeInfo['kind'];
    switch (colorTheme.kind) {
      case vscode.ColorThemeKind.Light:
        kind = 'light';
        break;
      case vscode.ColorThemeKind.Dark:
        kind = 'dark';
        break;
      case vscode.ColorThemeKind.HighContrast:
      case vscode.ColorThemeKind.HighContrastLight:
        kind = 'high-contrast';
        break;
      default:
        kind = 'dark';
    }

    // Get theme colors based on kind
    const colors = this._getColorsForThemeKind(kind);

    return {
      kind,
      colors,
    };
  }

  /**
   * Get appropriate colors for theme kind
   */
  private _getColorsForThemeKind(kind: ThemeInfo['kind']): ThemeInfo['colors'] {
    switch (kind) {
      case 'light':
        return {
          background: '#ffffff',
          foreground: '#333333',
          primary: '#0ea5e9',
          secondary: '#64748b',
        };
      case 'high-contrast':
        return {
          background: '#000000',
          foreground: '#ffffff',
          primary: '#00ff00',
          secondary: '#808080',
        };
      case 'dark':
      default:
        return {
          background: '#1e1e1e',
          foreground: '#cccccc',
          primary: '#0ea5e9',
          secondary: '#64748b',
        };
    }
  }

  /**
   * Get default theme (dark)
   */
  private _getDefaultTheme(): ThemeInfo {
    return {
      kind: 'dark',
      colors: {
        background: '#1e1e1e',
        foreground: '#cccccc',
        primary: '#0ea5e9',
        secondary: '#64748b',
      },
    };
  }
}
