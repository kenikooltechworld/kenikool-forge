/**
 * ErrorBoundary - React Error Boundary Component
 *
 * Implements Requirement 2.1: React 19 error boundaries for graceful error handling
 * Updated to be less intrusive - shows inline error instead of replacing entire UI
 */

import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  inline?: boolean; // If true, shows inline error instead of full-screen
  componentName?: string; // Name of the component for better error messages
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  dismissed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      dismissed: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    this.setState({
      error,
      errorInfo,
    });

    // Report error to extension if available
    if (window.vscodePostMessage) {
      window.vscodePostMessage({
        type: 'error',
        payload: {
          message: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
          timestamp: Date.now(),
        },
      });
    }
  }

  handleRetry = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      dismissed: false,
    });
  };

  handleDismiss = (): void => {
    this.setState({
      dismissed: true,
    });
  };

  render(): ReactNode {
    if (this.state.hasError && !this.state.dismissed) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Inline error UI (less intrusive)
      if (this.props.inline) {
        return (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                  {this.props.componentName || 'Component'} Error
                </h3>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                  {this.state.error?.message || 'An unexpected error occurred'}
                </p>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={this.handleRetry}
                    className="text-xs px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition-colors flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                  <button
                    onClick={this.handleDismiss}
                    className="text-xs px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded transition-colors flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      // Full-screen error UI (for critical errors)
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 bg-vscode text-vscode">
          <div className="flex flex-col items-center max-w-md text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-red-500" />

            <div>
              <h2 className="text-lg font-semibold mb-2">Something went wrong</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                An unexpected error occurred in the Kenikool Forge interface.
              </p>
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="w-full mt-4 p-3 bg-gray-100 dark:bg-gray-800 rounded text-xs">
                <summary className="cursor-pointer font-medium">Error Details</summary>
                <pre className="mt-2 whitespace-pre-wrap break-words">
                  {this.state.error.message}
                  {this.state.error.stack && (
                    <>
                      {'\n\nStack Trace:\n'}
                      {this.state.error.stack}
                    </>
                  )}
                  {this.state.errorInfo?.componentStack && (
                    <>
                      {'\n\nComponent Stack:\n'}
                      {this.state.errorInfo.componentStack}
                    </>
                  )}
                </pre>
              </details>
            )}

            <button
              onClick={this.handleRetry}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        </div>
      );
    }

    // If dismissed or no error, show children
    return this.props.children;
  }
}

export default ErrorBoundary;
