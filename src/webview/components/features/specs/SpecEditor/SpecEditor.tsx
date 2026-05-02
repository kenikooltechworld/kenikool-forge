/**
 * SpecEditor Component
 * Integrated editor for spec documents with syntax highlighting and validation
 */

import React, { useEffect, useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import { EditorHeader } from './EditorHeader';
import { EditorToolbar } from './EditorToolbar';
import type { SpecEditorProps, ValidationError } from './SpecEditor.types';
import { SyntaxHighlighter } from './SyntaxHighlighter';
import { ValidationPanel } from './ValidationPanel';

/**
 * SpecEditor - Main editor component for spec documents
 *
 * Requirements: FR4.3 - Spec Editor
 */
export const SpecEditor: React.FC<SpecEditorProps> = ({
  specId,
  documentType,
  initialContent = '',
  onSave,
  onClose,
  readOnly = false,
}) => {
  const [content, setContent] = useState(initialContent);
  const [originalContent, setOriginalContent] = useState(initialContent);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load document content
   */
  useEffect(() => {
    loadDocument();
  }, [specId, documentType]);

  /**
   * Load document from backend
   */
  const loadDocument = () => {
    appInitializer.sendMessage({
      type: 'getSpecDocument',
      payload: { specId, documentType },
    });
  };

  /**
   * Listen for document content
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'specDocumentContent') {
        if (message.payload.specId === specId && message.payload.documentType === documentType) {
          const docContent = message.payload.content || '';
          setContent(docContent);
          setOriginalContent(docContent);
        }
      } else if (message.type === 'specDocumentSaved') {
        setIsSaving(false);
        setOriginalContent(content);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [specId, documentType, content]);

  /**
   * Check if there are unsaved changes
   */
  const hasUnsavedChanges = content !== originalContent;

  /**
   * Handle save
   */
  const handleSave = () => {
    setIsSaving(true);
    appInitializer.sendMessage({
      type: 'saveSpecDocument',
      payload: { specId, documentType, content },
    });

    if (onSave) {
      onSave(content);
    }
  };

  /**
   * Handle validate
   */
  const handleValidate = () => {
    appInitializer.sendMessage({
      type: 'validateSpecDocument',
      payload: { specId, documentType, content },
    });
  };

  /**
   * Handle format
   */
  const handleFormat = () => {
    // Basic markdown formatting
    const formatted = content
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n'); // Remove excessive blank lines

    setContent(formatted);
  };

  /**
   * Handle insert EARS pattern
   */
  const handleInsertEARS = (pattern: string) => {
    const templates: Record<string, string> = {
      ubiquitous: 'THE system SHALL [action]',
      'event-driven': 'WHEN [trigger event] THE system SHALL [action]',
      'state-driven': 'WHILE [in a specific state] THE system SHALL [action]',
      optional: 'WHERE [feature is included] THE system SHALL [action]',
      unwanted: 'IF [condition] THEN THE system SHALL [action]',
    };

    const template = templates[pattern] || '';
    setContent(prev => prev + '\n' + template);
  };

  /**
   * Handle error click
   */
  const handleErrorClick = (error: ValidationError) => {
    // Scroll to error line (would need textarea ref in production)
    console.log('Navigate to error:', error);
  };

  /**
   * Handle close
   */
  const handleClose = () => {
    if (hasUnsavedChanges) {
      if (confirm('You have unsaved changes. Are you sure you want to close?')) {
        if (onClose) {
          onClose();
        }
      }
    } else {
      if (onClose) {
        onClose();
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <EditorHeader
        specId={specId}
        documentType={documentType}
        hasUnsavedChanges={hasUnsavedChanges}
        onSave={handleSave}
        onClose={handleClose}
        onValidate={handleValidate}
        validationErrors={validationErrors}
      />

      {/* Toolbar */}
      {!readOnly && (
        <EditorToolbar
          onFormat={handleFormat}
          onInsertEARS={handleInsertEARS}
          onTogglePreview={() => setShowPreview(!showPreview)}
          showPreview={showPreview}
        />
      )}

      {/* Editor Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor */}
        <div
          className={`${showPreview ? 'w-1/2' : 'w-full'} flex flex-col border-r border-vscode-border`}
        >
          <SyntaxHighlighter
            content={content}
            documentType={documentType}
            onContentChange={setContent}
            onValidationChange={setValidationErrors}
            readOnly={readOnly}
          />
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="w-1/2 overflow-y-auto p-4">
            <div className="prose prose-invert max-w-none">
              <div dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} />
            </div>
          </div>
        )}
      </div>

      {/* Validation Panel */}
      {validationErrors.length > 0 && (
        <ValidationPanel errors={validationErrors} onErrorClick={handleErrorClick} />
      )}

      {/* Saving indicator */}
      {isSaving && (
        <div className="absolute top-4 right-4 px-3 py-2 bg-kf-primary text-white rounded-md shadow-lg">
          Saving...
        </div>
      )}
    </div>
  );
};

/**
 * Simple markdown renderer (placeholder - would use a library in production)
 */
function renderMarkdown(content: string): string {
  return content
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*)\*/gim, '<em>$1</em>')
    .replace(/\n/gim, '<br/>');
}
