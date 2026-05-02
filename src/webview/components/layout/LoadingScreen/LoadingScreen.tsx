/**
 * Loading screen component for application initialization
 *
 * Displays loading state and error handling during app startup
 */

import { AlertTriangle, Bot, RotateCcw } from 'lucide-react';
import React from 'react';
import { Button } from '../../ui/Button';
import { LoadingScreenProps } from './LoadingScreen.types';

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ error, className = '' }) => {
  const handleRetry = (): void => {
    window.location.reload();
  };

  const screenClasses = [
    'flex items-center justify-center h-screen bg-vscode-bg',
    error ? 'text-kf-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (error) {
    return (
      <div className={screenClasses}>
        <div className="flex flex-col items-center gap-6 text-center p-8 max-w-md">
          <div className="flex items-center gap-2 text-2xl font-bold text-kf-error">
            <AlertTriangle size={24} />
            <span>Kenikool Forge</span>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-kf-error">Initialization Error</h3>
            <p className="text-sm text-vscode-fg/80">{error}</p>
          </div>

          <Button onClick={handleRetry} variant="primary" icon={<RotateCcw size={16} />}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={screenClasses}>
      <div className="flex flex-col items-center gap-6 text-center p-8">
        <div className="flex items-center gap-2 text-2xl font-bold text-kf-primary">
          <Bot size={32} />
          <span>Kenikool Forge</span>
        </div>

        <div className="loading-spinner"></div>
        <div className="text-lg text-vscode-fg">Initializing AI Assistant...</div>
        <div className="text-sm text-vscode-fg/70">Powered by Kenikool Forge</div>
      </div>
    </div>
  );
};
