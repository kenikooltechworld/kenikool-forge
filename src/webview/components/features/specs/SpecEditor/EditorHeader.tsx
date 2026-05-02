/**
 * EditorHeader Component
 * Header for the spec editor with save, validate, and close actions
 */

import React from 'react';
import type { EditorHeaderProps } from './SpecEditor.types';

/**
 * EditorHeader - Header with document info and actions
 */
export const EditorHeader: React.FC<EditorHeaderProps> = ({
  specId,
  documentType,
  hasUnsavedChanges,
  onSave,
  onClose,
  onValidate,
  validationErrors,
}) => {
  const getDocumentTitle = () => {
    switch (documentType) {
      case 'requirements':
        return 'Requirements Document';
      case 'design':
        return 'Design Document';
      case 'tasks':
        return 'Tasks Document';
      case 'bugfix':
        return 'Bugfix Document';
      default:
        return 'Spec Document';
    }
  };

  const errorCount = validationErrors.filter(e => e.severity === 'error').length;
  const warningCount = validationErrors.filter(e => e.severity === 'warning').length;

  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border bg-vscode-bg">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-lg font-semibold text-vscode-fg flex items-center gap-2">
            {getDocumentTitle()}
            {hasUnsavedChanges && (
              <span className="w-2 h-2 rounded-full bg-kf-primary" title="Unsaved changes" />
            )}
          </h1>
          <p className="text-sm text-vscode-fg-muted">Spec ID: {specId}</p>
        </div>

        {/* Validation status */}
        {validationErrors.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            {errorCount > 0 && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded-md">
                {errorCount} {errorCount === 1 ? 'error' : 'errors'}
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-md">
                {warningCount} {warningCount === 1 ? 'warning' : 'warnings'}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Validate button */}
        <button
          onClick={onValidate}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg rounded-md transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>Validate</span>
        </button>

        {/* Save button */}
        <button
          onClick={onSave}
          disabled={!hasUnsavedChanges}
          className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
            hasUnsavedChanges
              ? 'bg-kf-primary hover:bg-kf-primary-hover text-white'
              : 'bg-vscode-button-bg text-vscode-button-fg opacity-50 cursor-not-allowed'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
            />
          </svg>
          <span>Save</span>
        </button>

        {/* Close button */}
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
};
