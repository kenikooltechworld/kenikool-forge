/**
 * VersionViewer Component
 * Displays version history and allows rollback to previous versions
 */

import React, { useEffect, useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import type { VersionDiff, VersionListItem, VersionViewerProps } from './VersionViewer.types';

/**
 * VersionViewer - View and manage spec document versions
 *
 * Requirements: FR3.1 - Spec Versioning
 */
export const VersionViewer: React.FC<VersionViewerProps> = ({
  specId,
  documentType,
  onClose,
  onRollback,
}) => {
  const [versions, setVersions] = useState<VersionListItem[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [versionDiff, setVersionDiff] = useState<VersionDiff | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load version history
   */
  useEffect(() => {
    loadVersionHistory();
  }, [specId, documentType]);

  /**
   * Load version history from backend
   */
  const loadVersionHistory = () => {
    setLoading(true);
    appInitializer.sendMessage({
      type: 'getVersionHistory',
      payload: { specId, documentType },
    });
  };

  /**
   * Listen for version history updates
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'versionHistoryLoaded') {
        if (message.payload.specId === specId && message.payload.documentType === documentType) {
          setVersions(message.payload.versions || []);
          setLoading(false);
        }
      } else if (message.type === 'versionDiffLoaded') {
        if (message.payload.specId === specId) {
          setVersionDiff(message.payload.diff);
          setComparing(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId, documentType]);

  /**
   * Handle version selection
   */
  const handleSelectVersion = (versionId: string) => {
    setSelectedVersionId(versionId);
    setVersionDiff(null);
  };

  /**
   * Handle compare versions
   */
  const handleCompareVersions = (versionId: string) => {
    if (!selectedVersionId || selectedVersionId === versionId) {
      return;
    }

    setComparing(true);
    appInitializer.sendMessage({
      type: 'compareVersions',
      payload: {
        specId,
        documentType,
        version1: selectedVersionId,
        version2: versionId,
      },
    });
  };

  /**
   * Handle rollback
   */
  const handleRollback = (versionId: string) => {
    if (
      confirm('Are you sure you want to rollback to this version? This action cannot be undone.')
    ) {
      appInitializer.sendMessage({
        type: 'rollbackToVersion',
        payload: {
          specId,
          documentType,
          versionId,
        },
      });

      if (onRollback) {
        onRollback(versionId);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg">Version History</h1>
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
      <div className="flex-1 flex overflow-hidden">
        {/* Version List */}
        <div className="w-1/3 border-r border-vscode-border overflow-y-auto">
          <div className="px-6 py-3 border-b border-vscode-border bg-vscode-bg sticky top-0">
            <h2 className="text-sm font-semibold text-vscode-fg">Versions</h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-vscode-fg-muted">Loading versions...</div>
            </div>
          ) : versions.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-vscode-fg-muted">No versions found</div>
            </div>
          ) : (
            <div className="divide-y divide-vscode-border">
              {versions.map(version => (
                <div
                  key={version.id}
                  className={`px-4 py-3 cursor-pointer transition-colors ${
                    selectedVersionId === version.id
                      ? 'bg-blue-500/20 border-l-2 border-blue-400'
                      : 'hover:bg-vscode-button-bg'
                  }`}
                  onClick={() => handleSelectVersion(version.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-vscode-fg truncate">
                        {version.timestamp}
                      </div>
                      <div className="text-xs text-vscode-fg-muted truncate">
                        {version.description}
                      </div>
                    </div>
                    {version.isCurrent && (
                      <div className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">
                        Current
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Version Details */}
        <div className="w-2/3 overflow-y-auto">
          {selectedVersionId ? (
            <div className="p-6">
              {/* Version Info */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-vscode-fg mb-3">Version Details</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-vscode-fg-muted">Version ID:</span>
                    <span className="ml-2 text-vscode-fg font-mono">{selectedVersionId}</span>
                  </div>
                  <div>
                    <span className="text-vscode-fg-muted">Document:</span>
                    <span className="ml-2 text-vscode-fg">
                      {documentType.charAt(0).toUpperCase() + documentType.slice(1)}.md
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="mb-6 flex gap-2">
                <button
                  onClick={() => handleRollback(selectedVersionId)}
                  className="px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 text-sm rounded transition-colors"
                >
                  Rollback to This Version
                </button>
                {versions.length > 1 && (
                  <button
                    onClick={() => handleCompareVersions(versions[0].id)}
                    disabled={comparing}
                    className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-sm rounded transition-colors disabled:opacity-50"
                  >
                    {comparing ? 'Comparing...' : 'Compare with Current'}
                  </button>
                )}
              </div>

              {/* Diff Display */}
              {versionDiff && (
                <div className="border border-vscode-border rounded-md p-4 bg-vscode-button-bg/20">
                  <h4 className="text-sm font-semibold text-vscode-fg mb-3">Changes</h4>

                  {/* Summary */}
                  <div className="mb-4 p-3 bg-vscode-bg rounded text-sm text-vscode-fg-muted">
                    {versionDiff.summary}
                  </div>

                  {/* Additions */}
                  {versionDiff.additions.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-semibold text-green-400 mb-2">
                        Additions ({versionDiff.additions.length})
                      </div>
                      <div className="space-y-1">
                        {versionDiff.additions.slice(0, 5).map((line, idx) => (
                          <div key={idx} className="text-xs text-green-400 font-mono pl-2">
                            + {line.substring(0, 60)}
                          </div>
                        ))}
                        {versionDiff.additions.length > 5 && (
                          <div className="text-xs text-vscode-fg-muted">
                            ... and {versionDiff.additions.length - 5} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Deletions */}
                  {versionDiff.deletions.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-semibold text-red-400 mb-2">
                        Deletions ({versionDiff.deletions.length})
                      </div>
                      <div className="space-y-1">
                        {versionDiff.deletions.slice(0, 5).map((line, idx) => (
                          <div key={idx} className="text-xs text-red-400 font-mono pl-2">
                            - {line.substring(0, 60)}
                          </div>
                        ))}
                        {versionDiff.deletions.length > 5 && (
                          <div className="text-xs text-vscode-fg-muted">
                            ... and {versionDiff.deletions.length - 5} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Modifications */}
                  {versionDiff.modifications.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-yellow-400 mb-2">
                        Modifications ({versionDiff.modifications.length})
                      </div>
                      <div className="space-y-1">
                        {versionDiff.modifications.slice(0, 5).map((line, idx) => (
                          <div key={idx} className="text-xs text-yellow-400 font-mono pl-2">
                            ~ {line.substring(0, 60)}
                          </div>
                        ))}
                        {versionDiff.modifications.length > 5 && (
                          <div className="text-xs text-vscode-fg-muted">
                            ... and {versionDiff.modifications.length - 5} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-vscode-fg-muted">Select a version to view details</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
