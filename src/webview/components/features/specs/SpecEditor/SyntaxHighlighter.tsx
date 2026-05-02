/**
 * SyntaxHighlighter Component
 * Textarea with syntax highlighting for EARS patterns, markdown, and code blocks
 */

import React, { useEffect, useRef, useState } from 'react';
import type { SyntaxHighlighterProps, ValidationError } from './SpecEditor.types';

/**
 * SyntaxHighlighter - Editor with syntax highlighting
 */
export const SyntaxHighlighter: React.FC<SyntaxHighlighterProps> = ({
  content,
  documentType,
  onContentChange,
  onValidationChange,
  readOnly = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  /**
   * Validate content and emit errors
   */
  useEffect(() => {
    const errors = validateContent(content, documentType);
    onValidationChange(errors);
  }, [content, documentType, onValidationChange]);

  /**
   * Sync scroll between textarea and highlight layer
   */
  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    setScrollTop(target.scrollTop);
    setScrollLeft(target.scrollLeft);
  };

  /**
   * Sync highlight layer scroll
   */
  useEffect(() => {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
  }, [scrollTop, scrollLeft]);

  /**
   * Apply syntax highlighting
   */
  const highlightedContent = highlightSyntax(content, documentType);

  return (
    <div className="relative flex-1 overflow-hidden">
      {/* Highlighted background layer */}
      <div
        ref={highlightRef}
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{
          padding: '1rem',
          fontFamily: 'monospace',
          fontSize: '14px',
          lineHeight: '1.5',
          whiteSpace: 'pre-wrap',
          wordWrap: 'break-word',
        }}
      >
        <div dangerouslySetInnerHTML={{ __html: highlightedContent }} />
      </div>

      {/* Textarea layer */}
      <textarea
        ref={textareaRef}
        value={content}
        onChange={e => onContentChange(e.target.value)}
        onScroll={handleScroll}
        readOnly={readOnly}
        className="absolute inset-0 w-full h-full p-4 bg-transparent text-transparent caret-vscode-fg resize-none outline-none"
        style={{
          fontFamily: 'monospace',
          fontSize: '14px',
          lineHeight: '1.5',
          whiteSpace: 'pre-wrap',
          wordWrap: 'break-word',
        }}
        spellCheck={false}
      />
    </div>
  );
};

/**
 * Highlight syntax based on document type
 */
function highlightSyntax(content: string, documentType: string): string {
  let highlighted = content;

  // Escape HTML
  highlighted = highlighted.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Highlight EARS patterns
  highlighted = highlighted.replace(
    /\b(THE|WHEN|WHILE|WHERE|IF|THEN|SHALL|MUST|SHOULD)\b/g,
    '<span style="color: #569cd6; font-weight: bold;">$1</span>'
  );

  // Highlight markdown headers
  highlighted = highlighted.replace(
    /^(#{1,6})\s+(.+)$/gm,
    '<span style="color: #4ec9b0; font-weight: bold;">$1</span> <span style="color: #dcdcaa;">$2</span>'
  );

  // Highlight markdown bold
  highlighted = highlighted.replace(
    /\*\*(.+?)\*\*/g,
    '<span style="font-weight: bold; color: #ce9178;">$1</span>'
  );

  // Highlight markdown italic
  highlighted = highlighted.replace(
    /\*(.+?)\*/g,
    '<span style="font-style: italic; color: #ce9178;">$1</span>'
  );

  // Highlight code blocks
  highlighted = highlighted.replace(
    /```(\w+)?\n([\s\S]*?)```/g,
    '<span style="color: #608b4e;">```$1</span>\n<span style="color: #d4d4d4;">$2</span><span style="color: #608b4e;">```</span>'
  );

  // Highlight inline code
  highlighted = highlighted.replace(
    /`([^`]+)`/g,
    '<span style="background: rgba(255,255,255,0.1); color: #ce9178; padding: 2px 4px; border-radius: 3px;">$1</span>'
  );

  // Highlight task checkboxes
  highlighted = highlighted.replace(
    /^(\s*-\s*\[)([ x-])(\])/gm,
    '<span style="color: #569cd6;">$1</span><span style="color: #4ec9b0; font-weight: bold;">$2</span><span style="color: #569cd6;">$3</span>'
  );

  // Highlight requirement IDs (e.g., FR1.1, NFR2)
  highlighted = highlighted.replace(
    /\b([A-Z]{2,}[\d.]+)\b/g,
    '<span style="color: #4fc1ff; font-weight: bold;">$1</span>'
  );

  return highlighted;
}

/**
 * Validate content and return errors
 */
function validateContent(content: string, documentType: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    // Check for EARS pattern issues
    if (line.includes('SHALL') || line.includes('MUST')) {
      // Check if it starts with proper EARS keyword
      if (
        !line.match(/\b(THE|WHEN|WHILE|WHERE|IF)\b/) &&
        !line.trim().startsWith('#') &&
        !line.trim().startsWith('-')
      ) {
        errors.push({
          line: index + 1,
          column: 0,
          message: 'EARS requirement should start with THE, WHEN, WHILE, WHERE, or IF',
          severity: 'warning',
          type: 'ears',
        });
      }
    }

    // Check for empty headers
    if (line.match(/^#{1,6}\s*$/)) {
      errors.push({
        line: index + 1,
        column: 0,
        message: 'Header should not be empty',
        severity: 'warning',
        type: 'markdown',
      });
    }

    // Check for trailing whitespace
    if (line.endsWith(' ') || line.endsWith('\t')) {
      errors.push({
        line: index + 1,
        column: line.length - 1,
        message: 'Trailing whitespace detected',
        severity: 'info',
        type: 'syntax',
      });
    }
  });

  return errors;
}
