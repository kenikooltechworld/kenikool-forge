/**
 * Kenikool Forge React Webview Entry Point
 *
 * This is the main entry point for the React webview interface.
 * Implements Requirement 1.2: React webview interface initialization
 * Implements Requirement 2.6: TanStack Query v5 integration
 */

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { QueryClientManager } from './services/QueryClientManager';
import './styles/global.css';

// Initialize QueryClient
const queryClientManager = QueryClientManager.getInstance({
  defaultStaleTime: 5 * 60 * 1000, // 5 minutes
  defaultCacheTime: 10 * 60 * 1000, // 10 minutes
  retryAttempts: 3,
  enableOffline: true,
  enableDevtools: process.env.NODE_ENV === 'development',
});

const queryClient = queryClientManager.getQueryClient();

// Ensure DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

function initializeApp(): void {
  try {
    const rootElement = document.getElementById('root');
    if (!rootElement) {
      throw new Error('Root element not found');
    }

    // Create React root and render app
    const root = ReactDOM.createRoot(rootElement);
    root.render(
      <React.StrictMode>
        <QueryClientProvider client={queryClient}>
          <App />
          {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
      </React.StrictMode>
    );

    console.log('Kenikool Forge React app initialized successfully');

    // Notify extension that webview is ready
    if (window.vscodePostMessage) {
      window.vscodePostMessage({
        type: 'ready',
        payload: { timestamp: Date.now() },
      });
    }
  } catch (error) {
    console.error('Failed to initialize Kenikool Forge React app:', error);

    // Show error in UI
    const rootElement = document.getElementById('root');
    if (rootElement) {
      rootElement.innerHTML = `
        <div style="
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100vh;
          flex-direction: column;
          gap: 1rem;
          color: #ef4444;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        ">
          <h2>Kenikool Forge Initialization Error</h2>
          <p>Failed to load the AI assistant interface.</p>
          <details style="margin-top: 1rem;">
            <summary>Error Details</summary>
            <pre style="margin-top: 0.5rem; padding: 1rem; background: #1e1e1e; border-radius: 4px;">
${error instanceof Error ? error.message : 'Unknown error'}
            </pre>
          </details>
        </div>
      `;
    }

    // Notify extension of error
    if (window.vscodePostMessage) {
      window.vscodePostMessage({
        type: 'error',
        payload: {
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: Date.now(),
        },
      });
    }
  }
}
