/**
 * RefinementUI Component
 * Interface for refining spec documents with AI assistance
 */

import React, { useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import type { RefinementResult, RefinementUIProps } from './RefinementUI.types';

/**
 * RefinementUI - Refine spec documents
 *
 * Requirements: FR3.2 - Refinement Commands
 */
export const RefinementUI: React.FC<RefinementUIProps> = ({
  specId,
  documentType,
  currentContent,
  onClose,
  onRefinementComplete,
}) => {
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refinementResult, setRefinementResult] = useState<RefinementResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const appInitializer = AppInitializer.getInstance();

  /**
   * Handle refinement
   */
  const handleRefine = async () => {
    if (!refinementPrompt.trim()) {
      setError('Please enter a refinement prompt');
      return;
    }

    setIsRefining(true);
    setError(null);

    appInitializer.sendMessage({
      type: 'refineSpecDocument',
      payload: {
        specId,
        documentType,
        refinementPrompt,
      },
    });
  };

  /**
   * Listen for refinement results
   */
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'refinementComplete') {
        if (message.payload.specId === specId) {
          setRefinementResult(message.payload.result);
          setIsRefining(false);
          if (onRefinementComplete) {
            onRefinementComplete(message.payload.result);
          }
        }
      } else if (message.type === 'refinementError') {
        if (message.payload.specId === specId) {
          setError(message.payload.error);
          setIsRefining(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId, onRefinementComplete]);

  /**
   * Handle accept refinement
   */
  const handleAcceptRefinement = () => {
    if (refinementResult) {
      appInitializer.sendMessage({
        type: 'acceptRefinement',
        payload: {
          specId,
          documentType,
          refinedContent: refinementResult.refinedContent,
        },
      });
      setRefinementResult(null);
      setRefinementPrompt('');
    }
  };

  /**
   * Handle reject refinement
   */
  const handleRejectRefinement = () => {
    setRefinementResult(null);
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg">Refine Document</h1>
          <p className="text-sm text-vscode-fg-muted">
            {documentType.charAt(0).toUpperCase() + documentType.slice(1)} - {specId}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
          >
            Close
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!refinementResult ? (
          <>
            {/* Refinement Input */}
            <div className="flex-1 flex flex-col p-6 overflow-hidden">
              <div className="mb-4">
                <label className="block text-sm font-medium text-vscode-fg mb-2">
                  Refinement Prompt
                </label>
                <p className="text-xs text-vscode-fg-muted mb-3">
                  Describe how you'd like to improve this document. Be specific about what aspects
                  to enhance.
                </p>
              </div>

              {/* Prompt Input */}
              <textarea
                value={refinementPrompt}
                onChange={e => setRefinementPrompt(e.target.value)}
                disabled={isRefining}
                placeholder="e.g., 'Make the requirements more specific and measurable' or 'Simplify the language and add examples'"
                className="flex-1 px-3 py-2 bg-vscode-input-bg text-vscode-fg border border-vscode-border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              />

              {/* Error Message */}
              {error && (
                <div className="mt-3 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-md">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              {/* Suggestions */}
              <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-md">
                <p className="text-xs font-medium text-blue-400 mb-2">Refinement Tips:</p>
                <ul className="text-xs text-blue-300 space-y-1">
                  <li>• Focus on clarity and completeness</li>
                  <li>• Suggest specific improvements</li>
                  <li>• Mention any missing elements</li>
                  <li>• Request better organization if needed</li>
                </ul>
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 border-t border-vscode-border flex gap-2">
              <button
                onClick={handleRefine}
                disabled={isRefining || !refinementPrompt.trim()}
                className="px-4 py-2 bg-kf-primary hover:bg-kf-primary-hover text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRefining ? 'Refining...' : 'Refine Document'}
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  disabled={isRefining}
                  className="px-4 py-2 bg-vscode-button-bg hover:bg-vscode-button-hover text-vscode-button-fg rounded-md transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Refinement Result */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Result Header */}
              <div className="px-6 py-4 border-b border-vscode-border bg-green-500/10">
                <h2 className="text-sm font-semibold text-green-400">Refinement Complete</h2>
                <p className="text-xs text-green-300 mt-1">
                  Review the changes and decide whether to accept or reject them.
                </p>
              </div>

              {/* Changes Summary */}
              <div className="px-6 py-4 border-b border-vscode-border">
                <h3 className="text-sm font-medium text-vscode-fg mb-3">Changes Made</h3>
                <div className="space-y-2">
                  {refinementResult.changes.map((change, idx) => (
                    <div key={idx} className="text-xs text-vscode-fg-muted flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">•</span>
                      <span>{change}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Refined Content Preview */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <h3 className="text-sm font-medium text-vscode-fg mb-3">Refined Content Preview</h3>
                <div className="bg-vscode-button-bg/20 border border-vscode-border rounded-md p-4 font-mono text-xs text-vscode-fg-muted overflow-auto max-h-64">
                  {refinementResult.refinedContent.substring(0, 500)}
                  {refinementResult.refinedContent.length > 500 && '...'}
                </div>
              </div>

              {/* Impact Analysis */}
              {refinementResult.impact && (
                <div className="px-6 py-4 border-t border-vscode-border">
                  <h3 className="text-sm font-medium text-vscode-fg mb-2">Impact Analysis</h3>
                  <div className="text-xs text-vscode-fg-muted">
                    <p>
                      <span className="font-medium">Severity:</span>{' '}
                      <span
                        className={
                          refinementResult.impact.severity === 'high'
                            ? 'text-red-400'
                            : refinementResult.impact.severity === 'medium'
                              ? 'text-yellow-400'
                              : 'text-green-400'
                        }
                      >
                        {refinementResult.impact.severity.toUpperCase()}
                      </span>
                    </p>
                    <p className="mt-1">{refinementResult.impact.summary}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Result Actions */}
            <div className="px-6 py-4 border-t border-vscode-border flex gap-2">
              <button
                onClick={handleAcceptRefinement}
                className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-md transition-colors"
              >
                Accept Changes
              </button>
              <button
                onClick={handleRejectRefinement}
                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-md transition-colors"
              >
                Reject Changes
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
