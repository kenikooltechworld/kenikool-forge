/**
 * Main Kenikool Forge React Application Component
 *
 * Implements Requirement 1.2: React webview interface with proper initialization
 * Implements Requirement 1.4: VS Code theme integration
 * Implements Requirement 2.7: Zustand v5 state management integration
 */

import React, { useState } from 'react';
import { ThemeInfo, WebviewMessage } from '../shared/types';
import { ChatPanel } from './components/pages/ChatPanel';
import { AppInitializer } from './services/AppInitializer';
import { ExtensionMessageHandler } from './services/ExtensionMessageHandler';

// Extend window interface for VS Code API
declare global {
  interface Window {
    initialTheme?: ThemeInfo;
    vscodePostMessage?: (message: WebviewMessage) => void;
    handleExtensionMessage?: (message: WebviewMessage) => void;
  }
}

/**
 * View types for navigation
 */
type ViewType = 'chat';

export const App: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<ThemeInfo | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('chat');

  const appInitializer = AppInitializer.getInstance();
  const messageHandler = ExtensionMessageHandler.getInstance();

  // Set up message listener IMMEDIATELY - before any state changes
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        const message = event.data as WebviewMessage;
        if (message && message.type) {
          // Log all messages for debugging
          console.log('[App] Received message:', message.type);

          if (message.type === 'openChat') {
            setCurrentView('chat');
            return;
          }

          messageHandler.handle(message);
        }
      } catch (err) {
        console.error('Error handling message:', err);
      }
    };

    window.addEventListener('message', handleMessage);
    console.log('[App] Message listener attached');

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []); // Empty dependency array - only set up once

  // Initialize app on first render
  React.useEffect(() => {
    if (isInitialized) return;

    try {
      console.log('Initializing Kenikool Forge app...');

      // Get initial theme
      const initialTheme = appInitializer.getInitialTheme();
      setCurrentTheme(initialTheme);
      appInitializer.applyTheme(initialTheme);

      // Request available models
      appInitializer.sendMessage({
        type: 'getAvailableModels',
        payload: {},
      });

      // Send ready message to get initial data
      // The extension will respond with extensionReady after flushing queued messages
      appInitializer.sendMessage({
        type: 'ready',
        payload: {},
      });

      setIsInitialized(true);

      console.log('Kenikool Forge app initialized successfully');
    } catch (err) {
      console.error('Failed to initialize app:', err);
      setIsInitialized(true);
    }
  }, [isInitialized]);

  // Use fallback theme if not set
  const theme = currentTheme || {
    kind: 'dark',
    colors: {
      background: '#1e1e1e',
      foreground: '#cccccc',
      primary: '#0ea5e9',
      secondary: '#64748b',
    },
  };

  return (
    <div className="w-full h-full flex flex-col bg-vscode text-vscode">
      {currentView === 'chat' && (
        <ChatPanel theme={theme} onSendMessage={appInitializer.sendMessage} />
      )}
    </div>
  );
};
