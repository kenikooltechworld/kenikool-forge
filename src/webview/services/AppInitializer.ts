/**
 * Application Initialization Service
 * Handles app setup, theme initialization, and extension communication setup
 */

import { ThemeInfo, WebviewMessage } from '../../shared/types';

export class AppInitializer {
  private static instance: AppInitializer;

  private constructor() {}

  public static getInstance(): AppInitializer {
    if (!AppInitializer.instance) {
      AppInitializer.instance = new AppInitializer();
    }
    return AppInitializer.instance;
  }

  public getInitialTheme(): ThemeInfo {
    const initialTheme = window.initialTheme;
    if (initialTheme) {
      return initialTheme;
    }

    // Fallback theme if not provided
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

  public applyTheme(theme: ThemeInfo): void {
    try {
      const root = document.documentElement;

      // Apply CSS custom properties for theme
      root.style.setProperty('--bg-primary', theme.colors.background);
      root.style.setProperty('--text-primary', theme.colors.foreground);
      root.style.setProperty('--color-primary', theme.colors.primary);
      root.style.setProperty('--color-secondary', theme.colors.secondary);

      // Apply theme class
      root.className = `theme-${theme.kind}`;

      console.log('Theme applied:', theme.kind);
    } catch (error) {
      console.error('Error applying theme:', error);
    }
  }

  public sendMessage(message: WebviewMessage): void {
    try {
      console.log('AppInitializer.sendMessage called with:', message);
      if (window.vscodePostMessage) {
        console.log('Calling window.vscodePostMessage');
        window.vscodePostMessage(message);
        console.log('Message posted successfully');
      } else {
        console.error('vscodePostMessage not available!');
      }
    } catch (error) {
      console.error('Error sending message to extension:', error);
    }
  }

  public announceToScreenReader(message: string): void {
    const liveRegion = document.createElement('div');
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    liveRegion.style.position = 'absolute';
    liveRegion.style.left = '-10000px';
    liveRegion.style.width = '1px';
    liveRegion.style.height = '1px';
    liveRegion.style.overflow = 'hidden';
    liveRegion.textContent = message;
    document.body.appendChild(liveRegion);

    // Remove after announcement
    setTimeout(() => {
      if (liveRegion.parentNode) {
        document.body.removeChild(liveRegion);
      }
    }, 1000);
  }
}
