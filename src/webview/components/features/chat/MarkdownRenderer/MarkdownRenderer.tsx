/**
 * Markdown renderer with syntax highlighting and icon support
 * Uses marked for reliable and lightweight rendering with custom icon extension
 */

import { marked } from 'marked';
import { memo, useMemo } from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Icon mapping for converting [icon:name] or [name] to emoji
 * Comprehensive set of icons for common use cases
 */
const ICON_MAP: Record<string, string> = {
  // Basic icons
  check: '[CHECK]',
  x: '✕',
  info: 'ℹ',
  warning: '⚠',
  error: '✕',
  success: '[CHECK]',

  // Directional icons
  'arrow-right': '→',
  'arrow-left': '←',
  'arrow-up': '↑',
  'arrow-down': '↓',

  // Code/Development icons
  code: '{ }',
  file: '📄',
  folder: '📁',
  terminal: '⌘',
  settings: '⚙',
  bug: '🐛',
  zap: '⚡',
  shield: '🛡',
  loader: '⟳',
  'alert-circle': '⚠',
  search: '🔍',

  // Additional common icons
  star: '★',
  heart: '♥',
  link: '🔗',
  download: '⬇',
  upload: '⬆',
  refresh: '↻',
  delete: '🗑',
  edit: '✎',
  copy: '📋',
  paste: '📌',
  wave: '👋',
  smile: '😊',
  rocket: '🚀',
  fire: '🔥',
  lightbulb: '💡',
  target: '🎯',
  clock: '🕐',
  bell: '🔔',
  book: '[DOCS]',
  chart: '[STATS]',
};

/**
 * Custom marked extension for icon syntax
 * Handles both [icon:name] and [name] formats as inline tokens
 * This is the production-ready approach using marked's extension system
 */
const iconExtension = {
  name: 'icon',
  level: 'inline' as const,
  start(src: string): number | undefined {
    // Look for opening bracket that could be an icon
    const iconMatch = src.match(/\[icon:[a-z-]+\]|\[[a-z-]+\]/);
    return iconMatch?.index;
  },
  tokenizer(src: string) {
    // Try to match [icon:name] format first (most specific)
    const iconFormatMatch = /^\[icon:([a-z-]+)\]/.exec(src);
    if (iconFormatMatch) {
      const iconName = iconFormatMatch[1];
      if (iconName in ICON_MAP) {
        const emoji = ICON_MAP[iconName];
        console.log('[MarkdownRenderer] Icon matched (icon: format):', {
          iconName,
          emoji,
          raw: iconFormatMatch[0],
        });
        return {
          type: 'icon',
          raw: iconFormatMatch[0],
          iconName,
          emoji,
        };
      }
    }

    // Try to match [name] format (only if it's a known icon)
    const simpleFormatMatch = /^\[([a-z-]+)\]/.exec(src);
    if (simpleFormatMatch) {
      const iconName = simpleFormatMatch[1];
      if (iconName in ICON_MAP) {
        const emoji = ICON_MAP[iconName];
        console.log('[MarkdownRenderer] Icon matched (simple format):', {
          iconName,
          emoji,
          raw: simpleFormatMatch[0],
        });
        return {
          type: 'icon',
          raw: simpleFormatMatch[0],
          iconName,
          emoji,
        };
      }
    }

    // Return undefined to let marked handle it as normal text
    return undefined;
  },
  renderer(token: any) {
    // Render the emoji directly - this is what gets inserted into the HTML
    console.log('[MarkdownRenderer] Rendering icon token:', {
      iconName: token.iconName,
      emoji: token.emoji,
    });
    return token.emoji;
  },
};

/**
 * Initialize marked with custom icon extension
 * This is done once at module load time to avoid recursion issues
 */
let markedInitialized = false;

const initializeMarked = () => {
  if (markedInitialized) {
    return;
  }

  marked.use({
    breaks: true, // Convert '\n' in paragraphs into <br>
    gfm: true, // GitHub Flavored Markdown (includes tables)
    extensions: [iconExtension],
  });

  markedInitialized = true;
};

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
  className = '',
}: MarkdownRendererProps) {
  // Initialize marked with icon extension on first render
  useMemo(() => {
    initializeMarked();
  }, []);

  // DEBUG: Log markdown content and rendering
  console.log('[MarkdownRenderer] Rendering content:', {
    contentLength: content.length,
    contentPreview: content.substring(0, 200),
    className,
    hasContent: !!content,
    isMarkdown:
      content.includes('#') ||
      content.includes('*') ||
      content.includes('`') ||
      content.includes('|'),
  });

  // Early return for empty content
  if (!content || content.trim() === '') {
    console.log('[MarkdownRenderer] Empty content, returning null');
    return null;
  }

  // Process markdown to HTML using marked with custom icon extension
  const processedHtml = useMemo(() => {
    try {
      console.log('[MarkdownRenderer] Processing markdown with marked (icon extension enabled)');

      // Parse markdown with custom icon extension
      // Icons are handled by the tokenizer/renderer, not as text replacement
      const html = marked(content) as string;

      console.log('[MarkdownRenderer] Processed HTML:', html.substring(0, 200));
      return html;
    } catch (error) {
      console.error('[MarkdownRenderer] marked failed:', error);
      return `<pre class="error-fallback whitespace-pre-wrap">${content}</pre>`;
    }
  }, [content]);

  try {
    return (
      <div className={`markdown-content text-vscode ${className}`}>
        <div
          dangerouslySetInnerHTML={{ __html: processedHtml }}
          className="prose prose-sm max-w-none
            prose-headings:text-vscode prose-headings:font-semibold
            prose-p:text-vscode prose-p:leading-relaxed
            prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
            prose-strong:text-vscode prose-strong:font-semibold
            prose-em:text-vscode prose-em:italic
            prose-code:text-orange-400 prose-code:bg-vscode prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
            prose-pre:bg-vscode prose-pre:border prose-pre:border-vscode prose-pre:rounded-md prose-pre:p-4 prose-pre:overflow-x-auto
            prose-blockquote:border-l-4 prose-blockquote:border-blue-400 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-vscode
            prose-ul:text-vscode prose-ol:text-vscode prose-li:text-vscode
            prose-table:text-vscode prose-table:border-collapse
            prose-th:border prose-th:border-vscode prose-th:bg-vscode prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:font-semibold
            prose-td:border prose-td:border-vscode prose-td:px-3 prose-td:py-2
            prose-hr:border-vscode"
        />
      </div>
    );
  } catch (error) {
    console.error('[MarkdownRenderer] Rendering failed:', error);
    console.log('[MarkdownRenderer] Falling back to plain text rendering');

    // Fallback to plain text with basic formatting
    return (
      <div className={`markdown-content text-vscode ${className}`}>
        <div className="text-vscode whitespace-pre-wrap wrap-break-word">{content}</div>
        <div className="text-xs text-red-500 mt-2 opacity-70">
          Note: Markdown rendering failed, showing plain text
        </div>
      </div>
    );
  }
});
