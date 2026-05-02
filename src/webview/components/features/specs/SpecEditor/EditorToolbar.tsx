/**
 * EditorToolbar Component
 * Toolbar with formatting and EARS insertion controls
 */

import React, { useState } from 'react';
import type { EditorToolbarProps } from './SpecEditor.types';

/**
 * EditorToolbar - Toolbar with editor actions
 */
export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  onFormat,
  onInsertEARS,
  onTogglePreview,
  showPreview,
}) => {
  const [showEARSMenu, setShowEARSMenu] = useState(false);

  const earsPatterns = [
    { id: 'ubiquitous', label: 'Ubiquitous', description: 'THE system SHALL [action]' },
    {
      id: 'event-driven',
      label: 'Event-Driven',
      description: 'WHEN [trigger] THE system SHALL [action]',
    },
    {
      id: 'state-driven',
      label: 'State-Driven',
      description: 'WHILE [state] THE system SHALL [action]',
    },
    {
      id: 'optional',
      label: 'Optional',
      description: 'WHERE [feature] THE system SHALL [action]',
    },
    {
      id: 'unwanted',
      label: 'Unwanted',
      description: 'IF [condition] THEN THE system SHALL [action]',
    },
  ];

  return (
    <div className="flex items-center gap-2 px-6 py-2 border-b border-vscode-border bg-vscode-bg">
      {/* Format button */}
      <button
        onClick={onFormat}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg rounded-md transition-colors"
        title="Format document"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h7"
          />
        </svg>
        <span>Format</span>
      </button>

      {/* Insert EARS dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowEARSMenu(!showEARSMenu)}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg rounded-md transition-colors"
          title="Insert EARS pattern"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>Insert EARS</span>
          <svg
            className={`w-4 h-4 transition-transform ${showEARSMenu ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* EARS menu */}
        {showEARSMenu && (
          <div className="absolute top-full left-0 mt-1 w-80 bg-vscode-bg border border-vscode-border rounded-md shadow-lg z-10">
            {earsPatterns.map(pattern => (
              <button
                key={pattern.id}
                onClick={() => {
                  onInsertEARS(pattern.id);
                  setShowEARSMenu(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-vscode-list-hover-bg transition-colors border-b border-vscode-border last:border-b-0"
              >
                <div className="font-medium text-vscode-fg">{pattern.label}</div>
                <div className="text-sm text-vscode-fg-muted mt-1">{pattern.description}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-vscode-border" />

      {/* Toggle preview button */}
      <button
        onClick={onTogglePreview}
        className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
          showPreview
            ? 'bg-kf-primary text-white'
            : 'bg-vscode-button-bg hover:bg-vscode-button-hover-bg text-vscode-button-fg'
        }`}
        title="Toggle preview"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
        <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
      </button>
    </div>
  );
};
