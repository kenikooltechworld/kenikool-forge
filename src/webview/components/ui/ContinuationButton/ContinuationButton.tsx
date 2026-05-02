/**
 * Continuation Button Component
 * Allows users to continue truncated AI responses
 */

import { ArrowRight, Loader2 } from 'lucide-react';
import React from 'react';

interface ContinuationButtonProps {
  onContinue: () => void;
  isLoading?: boolean;
  tokensRemaining?: number;
  className?: string;
}

export const ContinuationButton: React.FC<ContinuationButtonProps> = ({
  onContinue,
  isLoading = false,
  tokensRemaining,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-2 mt-3 ${className}`}>
      {/* Truncation notice */}
      <div className="flex items-center gap-2 text-xs text-vscode opacity-70 bg-vscode rounded-md p-2">
        <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
        <span>Response was truncated due to token limit</span>
        {tokensRemaining !== undefined && (
          <span className="ml-auto">{tokensRemaining} tokens remaining</span>
        )}
      </div>

      {/* Continue button */}
      <button
        onClick={onContinue}
        disabled={isLoading}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-kf-primary hover:bg-kf-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md transition-colors text-sm font-medium"
      >
        {isLoading ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>Continuing...</span>
          </>
        ) : (
          <>
            <span>Continue Response</span>
            <ArrowRight size={16} />
          </>
        )}
      </button>

      {/* Smart prioritization hint */}
      <div className="text-xs text-vscode opacity-60 text-center">
        The AI will prioritize code examples and essential information
      </div>
    </div>
  );
};
