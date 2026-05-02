/**
 * SpecEditor Component Types
 * Type definitions for the spec editor with syntax highlighting
 */

/**
 * Document type for editing
 */
export type SpecDocumentType = 'requirements' | 'design' | 'tasks' | 'bugfix';

/**
 * Validation error
 */
export interface ValidationError {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
  type: 'ears' | 'incose' | 'markdown' | 'syntax';
}

/**
 * EARS pattern match
 */
export interface EARSPattern {
  type: 'ubiquitous' | 'event-driven' | 'state-driven' | 'optional' | 'unwanted';
  text: string;
  startIndex: number;
  endIndex: number;
  line: number;
}

/**
 * Auto-completion suggestion
 */
export interface CompletionSuggestion {
  label: string;
  insertText: string;
  detail?: string;
  documentation?: string;
  kind: 'ears' | 'markdown' | 'keyword';
}

/**
 * SpecEditor component props
 */
export interface SpecEditorProps {
  specId: string;
  documentType: SpecDocumentType;
  initialContent?: string;
  onSave?: (content: string) => void;
  onClose?: () => void;
  readOnly?: boolean;
}

/**
 * EditorHeader component props
 */
export interface EditorHeaderProps {
  specId: string;
  documentType: SpecDocumentType;
  hasUnsavedChanges: boolean;
  onSave: () => void;
  onClose: () => void;
  onValidate: () => void;
  validationErrors: ValidationError[];
}

/**
 * EditorToolbar component props
 */
export interface EditorToolbarProps {
  onFormat: () => void;
  onInsertEARS: (pattern: string) => void;
  onTogglePreview: () => void;
  showPreview: boolean;
}

/**
 * ValidationPanel component props
 */
export interface ValidationPanelProps {
  errors: ValidationError[];
  onErrorClick: (error: ValidationError) => void;
}

/**
 * SyntaxHighlighter component props
 */
export interface SyntaxHighlighterProps {
  content: string;
  documentType: SpecDocumentType;
  onContentChange: (content: string) => void;
  onValidationChange: (errors: ValidationError[]) => void;
  readOnly?: boolean;
}
