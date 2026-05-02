/**
 * Thinking Indicator Component
 * Shows when the AI is thinking or processing
 * Following 2026 AI streaming UX best practices
 */

import { Brain, Loader2 } from 'lucide-react';
import React from 'react';

export interface ThinkingIndicatorProps {
  isVisible: boolean;
  message?: string;
  stage?: 'analyzing' | 'planning' | 'executing' | 'reviewing';
  className?: string;
}

export const ThinkingIndicator: React.FC<ThinkingIndicatorProps> = ({
  isVisible,
  message,
  stage,
  className = '',
}) => {
  if (!isVisible) return null;

  const getStageIcon = () => {
    switch (stage) {
      case 'analyzing':
        return <Brain className="w-4 h-4 text-kf-primary animate-pulse" />;
      case 'planning':
        return <Brain className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'executing':
        return <Loader2 className="w-4 h-4 text-green-500 animate-spin" />;
      case 'reviewing':
        return <Brain className="w-4 h-4 text-purple-500 animate-pulse" />;
      default:
        return <Loader2 className="w-4 h-4 text-kf-primary animate-spin" />;
    }
  };

  const getStageColor = () => {
    switch (stage) {
      case 'analyzing':
        return 'border-kf-primary bg-kf-primary/5';
      case 'planning':
        return 'border-blue-500 bg-blue-500/5';
      case 'executing':
        return 'border-green-500 bg-green-500/5';
      case 'reviewing':
        return 'border-purple-500 bg-purple-500/5';
      default:
        return 'border-kf-primary bg-kf-primary/5';
    }
  };

  return (
    <div
      className={`
        inline-flex items-center gap-2 px-3 py-2 rounded-lg border
        ${getStageColor()}
        transition-all duration-300 ease-in-out
        ${className}
      `}
      role="status"
      aria-live="polite"
      aria-label={message || 'AI is thinking'}
    >
      {getStageIcon()}
      <span className="text-sm font-medium text-vscode-foreground">{message || 'Thinking...'}</span>

      {/* Animated dots */}
      <div className="flex gap-1">
        <div
          className="w-1 h-1 bg-current rounded-full animate-bounce"
          style={{ animationDelay: '0ms' }}
        />
        <div
          className="w-1 h-1 bg-current rounded-full animate-bounce"
          style={{ animationDelay: '150ms' }}
        />
        <div
          className="w-1 h-1 bg-current rounded-full animate-bounce"
          style={{ animationDelay: '300ms' }}
        />
      </div>
    </div>
  );
};

export default ThinkingIndicator;
