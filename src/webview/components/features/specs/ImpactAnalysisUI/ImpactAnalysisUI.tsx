/**
 * ImpactAnalysisUI Component
 * Displays impact analysis of document changes
 */

import React, { useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import type { ImpactAnalysisUIProps, UpdateSuggestion } from './ImpactAnalysisUI.types';

/**
 * ImpactAnalysisUI - View and apply impact analysis
 *
 * Requirements: FR3.3 - Change Impact Analysis
 */
export const ImpactAnalysisUI: React.FC<ImpactAnalysisUIProps> = ({
  specId,
  documentType,
  impact,
  onClose,
  onApplyUpdates,
}) => {
  const [selectedUpdates, setSelectedUpdates] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<UpdateSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [applyingUpdates, setApplyingUpdates] = useState(false);

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load update suggestions
   */
  React.useEffect(() => {
    loadUpdateSuggestions();
  }, [specId, impact]);

  /**
   * Load update suggestions from backend
   */
  const loadUpdateSuggestions = () => {
    setLoadingSuggestions(true);
    appInitializer.sendMessage({
      type: 'getUpdateSuggestions',
      payload: {
        specId,
        impact,
      },
    });
  };

  /**
   * Listen for suggestions
   */
  React.useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'updateSuggestionsLoaded') {
        if (message.payload.specId === specId) {
          setSuggestions(message.payload.suggestions || []);
          setLoadingSuggestions(false);
        }
      } else if (message.type === 'updatesApplied') {
        if (message.payload.specId === specId) {
          setApplyingUpdates(false);
          if (onApplyUpdates) {
            onApplyUpdates();
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId, onApplyUpdates]);

  /**
   * Handle toggle update selection
   */
  const handleToggleUpdate = (suggestionId: string) => {
    const newSelected = new Set(selectedUpdates);
    if (newSelected.has(suggestionId)) {
      newSelected.delete(suggestionId);
    } else {
      newSelected.add(suggestionId);
    }
    setSelectedUpdates(newSelected);
  };

  /**
   * Handle apply updates
   */
  const handleApplyUpdates = () => {
    if (selectedUpdates.size === 0) {
      return;
    }

    setApplyingUpdates(true);
    const selectedSuggestions = suggestions.filter((_, idx) => selectedUpdates.has(idx.toString()));

    appInitializer.sendMessage({
      type: 'applyUpdates',
      payload: {
        specId,
        suggestions: selectedSuggestions,
      },
    });
  };

  /**
   * Get severity color
   */
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'text-red-400 bg-red-500/10';
      case 'medium':
        return 'text-yellow-400 bg-yellow-500/10';
      case 'low':
        return 'text-green-400 bg-green-500/10';
      default:
        return 'text-vscode-fg-muted';
    }
  };

  /**
   * Get priority color
   */
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-l-4 border-red-400';
      case 'medium':
        return 'border-l-4 border-yellow-400';
      case 'low':
        return 'border-l-4 border-green-400';
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg">Impact Analysis</h1>
          <p className="text-sm text-vscode-fg-muted">{specId}</p>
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
      <div className="flex-1 overflow-y-auto">
        {/* Impact Summary */}
        <div className="px-6 py-4 border-b border-vscode-border">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-vscode-fg mb-2">Impact Summary</h2>
              <p className="text-sm text-vscode-fg-muted">{impact.summary}</p>
            </div>
            <div
              className={`px-3 py-1 rounded text-sm font-medium whitespace-nowrap ${getSeverityColor(impact.severity)}`}
            >
              {impact.severity.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Affected Documents */}
        <div className="px-6 py-4 border-b border-vscode-border">
          <h3 className="text-sm font-semibold text-vscode-fg mb-3">Affected Documents</h3>
          <div className="flex flex-wrap gap-2">
            {impact.affectedDocuments.map(doc => (
              <div
                key={doc}
                className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full"
              >
                {doc}
              </div>
            ))}
          </div>
        </div>

        {/* Affected Components */}
        <div className="px-6 py-4 border-b border-vscode-border">
          <h3 className="text-sm font-semibold text-vscode-fg mb-3">
            Affected Components ({impact.affectedComponents.length})
          </h3>
          <div className="space-y-2">
            {impact.affectedComponents.map((component, idx) => (
              <div
                key={idx}
                className="p-3 bg-vscode-button-bg/20 border border-vscode-border rounded-md"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="font-mono text-xs text-vscode-fg">{component.name}</div>
                  <div className="text-xs text-vscode-fg-muted">{component.type}</div>
                </div>
                <p className="text-xs text-vscode-fg-muted">{component.reason}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Update Suggestions */}
        <div className="px-6 py-4">
          <h3 className="text-sm font-semibold text-vscode-fg mb-3">
            Update Suggestions ({suggestions.length})
          </h3>

          {loadingSuggestions ? (
            <div className="text-center py-8">
              <div className="text-vscode-fg-muted">Loading suggestions...</div>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-vscode-fg-muted">No update suggestions available</div>
            </div>
          ) : (
            <div className="space-y-3">
              {suggestions.map((suggestion, idx) => (
                <div
                  key={idx}
                  className={`p-4 bg-vscode-button-bg/20 border border-vscode-border rounded-md cursor-pointer transition-colors hover:bg-vscode-button-bg/40 ${getPriorityColor(suggestion.priority)}`}
                  onClick={() => handleToggleUpdate(idx.toString())}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedUpdates.has(idx.toString())}
                      onChange={() => handleToggleUpdate(idx.toString())}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="font-mono text-xs text-vscode-fg">
                          {suggestion.document}
                        </div>
                        <div className="text-xs text-vscode-fg-muted">{suggestion.section}</div>
                        <div
                          className={`text-xs font-medium ${
                            suggestion.priority === 'high'
                              ? 'text-red-400'
                              : suggestion.priority === 'medium'
                                ? 'text-yellow-400'
                                : 'text-green-400'
                          }`}
                        >
                          {suggestion.priority.toUpperCase()}
                        </div>
                      </div>
                      <p className="text-xs text-vscode-fg-muted mb-2">{suggestion.rationale}</p>
                      <div className="text-xs font-mono text-vscode-fg-muted bg-vscode-bg/50 p-2 rounded">
                        {suggestion.suggestedContent.substring(0, 100)}
                        {suggestion.suggestedContent.length > 100 && '...'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="px-6 py-4 border-t border-vscode-border flex gap-2">
        <button
          onClick={handleApplyUpdates}
          disabled={selectedUpdates.size === 0 || applyingUpdates}
          className="px-4 py-2 bg-kf-primary hover:bg-kf-primary-hover text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {applyingUpdates
            ? 'Applying...'
            : `Apply ${selectedUpdates.size} Update${selectedUpdates.size !== 1 ? 's' : ''}`}
        </button>
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 bg-vscode-button-bg hover:bg-vscode-button-hover text-vscode-button-fg rounded-md transition-colors"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
};
