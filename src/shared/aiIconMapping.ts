/**
 * Icon mapping for AI responses
 *
 * This file provides a structured mapping of icons that the AI can reference
 * in its responses. The AI should use icon names (not emoji) in its responses.
 *
 * Usage in AI responses:
 * - Use format: [icon:iconName] in the response text
 * - Example: "[icon:check] Task completed successfully"
 * - Example: "[icon:code] Here's the code implementation"
 */

export interface AIIconMapping {
  name: string;
  description: string;
  usage: string[];
  category: 'action' | 'status' | 'content' | 'navigation' | 'feedback';
}

export const AI_ICON_MAPPINGS: AIIconMapping[] = [
  // Action Icons
  {
    name: 'check',
    description: 'Checkmark for completed tasks or success',
    usage: ['Task completed', 'Success', 'Verified', 'Correct'],
    category: 'action',
  },
  {
    name: 'x',
    description: 'X mark for errors or cancellation',
    usage: ['Error', 'Failed', 'Cancelled', 'Incorrect'],
    category: 'action',
  },
  {
    name: 'play',
    description: 'Play button for starting or running',
    usage: ['Start', 'Run', 'Execute', 'Begin'],
    category: 'action',
  },
  {
    name: 'pause',
    description: 'Pause button for pausing operations',
    usage: ['Pause', 'Wait', 'Hold'],
    category: 'action',
  },
  {
    name: 'refresh',
    description: 'Refresh or reload icon',
    usage: ['Refresh', 'Reload', 'Retry', 'Update'],
    category: 'action',
  },
  {
    name: 'download',
    description: 'Download icon',
    usage: ['Download', 'Save', 'Export'],
    category: 'action',
  },
  {
    name: 'upload',
    description: 'Upload icon',
    usage: ['Upload', 'Import', 'Load'],
    category: 'action',
  },
  {
    name: 'copy',
    description: 'Copy to clipboard',
    usage: ['Copy', 'Duplicate', 'Clone'],
    category: 'action',
  },
  {
    name: 'edit',
    description: 'Edit or modify',
    usage: ['Edit', 'Modify', 'Change', 'Update'],
    category: 'action',
  },
  {
    name: 'trash',
    description: 'Delete or remove',
    usage: ['Delete', 'Remove', 'Discard'],
    category: 'action',
  },
  {
    name: 'save',
    description: 'Save changes',
    usage: ['Save', 'Persist', 'Store'],
    category: 'action',
  },

  // Status Icons
  {
    name: 'loader',
    description: 'Loading spinner',
    usage: ['Loading', 'Processing', 'Working', 'In progress'],
    category: 'status',
  },
  {
    name: 'alert-circle',
    description: 'Warning or alert',
    usage: ['Warning', 'Caution', 'Alert', 'Important'],
    category: 'status',
  },
  {
    name: 'info',
    description: 'Information',
    usage: ['Info', 'Note', 'Tip', 'Details'],
    category: 'status',
  },
  {
    name: 'check-circle',
    description: 'Success with circle',
    usage: ['Success', 'Completed', 'Done', 'Verified'],
    category: 'status',
  },
  {
    name: 'x-circle',
    description: 'Error with circle',
    usage: ['Error', 'Failed', 'Problem', 'Issue'],
    category: 'status',
  },
  {
    name: 'clock',
    description: 'Time or pending',
    usage: ['Pending', 'Scheduled', 'Time', 'Duration'],
    category: 'status',
  },

  // Content Icons
  {
    name: 'code',
    description: 'Code or programming',
    usage: ['Code', 'Programming', 'Script', 'Function'],
    category: 'content',
  },
  {
    name: 'file',
    description: 'File or document',
    usage: ['File', 'Document', 'Text file'],
    category: 'content',
  },
  {
    name: 'folder',
    description: 'Folder or directory',
    usage: ['Folder', 'Directory', 'Path'],
    category: 'content',
  },
  {
    name: 'file-text',
    description: 'Text document',
    usage: ['Document', 'Text', 'Article', 'Content'],
    category: 'content',
  },
  {
    name: 'image',
    description: 'Image or picture',
    usage: ['Image', 'Picture', 'Photo', 'Visual'],
    category: 'content',
  },
  {
    name: 'database',
    description: 'Database',
    usage: ['Database', 'Data', 'Storage', 'Records'],
    category: 'content',
  },
  {
    name: 'package',
    description: 'Package or module',
    usage: ['Package', 'Module', 'Library', 'Dependency'],
    category: 'content',
  },
  {
    name: 'git-branch',
    description: 'Git branch',
    usage: ['Branch', 'Version', 'Git'],
    category: 'content',
  },
  {
    name: 'terminal',
    description: 'Terminal or command line',
    usage: ['Terminal', 'Command', 'CLI', 'Shell'],
    category: 'content',
  },
  {
    name: 'settings',
    description: 'Settings or configuration',
    usage: ['Settings', 'Config', 'Options', 'Preferences'],
    category: 'content',
  },
  {
    name: 'tool',
    description: 'Tool or utility',
    usage: ['Tool', 'Utility', 'Helper', 'Function'],
    category: 'content',
  },
  {
    name: 'bug',
    description: 'Bug or issue',
    usage: ['Bug', 'Issue', 'Problem', 'Defect'],
    category: 'content',
  },
  {
    name: 'zap',
    description: 'Performance or speed',
    usage: ['Fast', 'Performance', 'Optimize', 'Speed'],
    category: 'content',
  },
  {
    name: 'shield',
    description: 'Security',
    usage: ['Security', 'Protection', 'Safe', 'Secure'],
    category: 'content',
  },
  {
    name: 'lock',
    description: 'Locked or private',
    usage: ['Locked', 'Private', 'Secured', 'Protected'],
    category: 'content',
  },
  {
    name: 'unlock',
    description: 'Unlocked or public',
    usage: ['Unlocked', 'Public', 'Open', 'Accessible'],
    category: 'content',
  },

  // Navigation Icons
  {
    name: 'arrow-right',
    description: 'Arrow pointing right',
    usage: ['Next', 'Forward', 'Continue', 'Proceed'],
    category: 'navigation',
  },
  {
    name: 'arrow-left',
    description: 'Arrow pointing left',
    usage: ['Back', 'Previous', 'Return'],
    category: 'navigation',
  },
  {
    name: 'arrow-up',
    description: 'Arrow pointing up',
    usage: ['Up', 'Increase', 'Scroll up'],
    category: 'navigation',
  },
  {
    name: 'arrow-down',
    description: 'Arrow pointing down',
    usage: ['Down', 'Decrease', 'Scroll down'],
    category: 'navigation',
  },
  {
    name: 'chevron-right',
    description: 'Chevron pointing right',
    usage: ['Expand', 'Show more', 'Next'],
    category: 'navigation',
  },
  {
    name: 'chevron-down',
    description: 'Chevron pointing down',
    usage: ['Expand', 'Show details', 'Dropdown'],
    category: 'navigation',
  },
  {
    name: 'external-link',
    description: 'External link',
    usage: ['External', 'Open', 'Link', 'Visit'],
    category: 'navigation',
  },
  {
    name: 'home',
    description: 'Home',
    usage: ['Home', 'Main', 'Start'],
    category: 'navigation',
  },
  {
    name: 'search',
    description: 'Search',
    usage: ['Search', 'Find', 'Look up', 'Query'],
    category: 'navigation',
  },

  // Feedback Icons
  {
    name: 'thumbs-up',
    description: 'Positive feedback',
    usage: ['Good', 'Like', 'Approve', 'Positive'],
    category: 'feedback',
  },
  {
    name: 'thumbs-down',
    description: 'Negative feedback',
    usage: ['Bad', 'Dislike', 'Disapprove', 'Negative'],
    category: 'feedback',
  },
  {
    name: 'star',
    description: 'Favorite or important',
    usage: ['Favorite', 'Important', 'Star', 'Highlight'],
    category: 'feedback',
  },
  {
    name: 'heart',
    description: 'Love or favorite',
    usage: ['Love', 'Favorite', 'Like'],
    category: 'feedback',
  },
  {
    name: 'message-circle',
    description: 'Message or comment',
    usage: ['Message', 'Comment', 'Chat', 'Feedback'],
    category: 'feedback',
  },
];

/**
 * Get icon by name
 */
export function getIconByName(name: string): AIIconMapping | undefined {
  return AI_ICON_MAPPINGS.find(icon => icon.name === name);
}

/**
 * Get icons by category
 */
export function getIconsByCategory(category: AIIconMapping['category']): AIIconMapping[] {
  return AI_ICON_MAPPINGS.filter(icon => icon.category === category);
}

/**
 * Search icons by usage context
 */
export function searchIconsByUsage(query: string): AIIconMapping[] {
  const lowerQuery = query.toLowerCase();
  return AI_ICON_MAPPINGS.filter(
    icon =>
      icon.usage.some(usage => usage.toLowerCase().includes(lowerQuery)) ||
      icon.description.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Format icon mapping for AI system prompt
 */
export function formatIconMappingForAI(): string {
  const categories = ['action', 'status', 'content', 'navigation', 'feedback'] as const;

  let formatted = 'Available Icons (use format [icon:name] in responses):\n\n';

  for (const category of categories) {
    const icons = getIconsByCategory(category);
    formatted += `${category.toUpperCase()} ICONS:\n`;
    for (const icon of icons) {
      formatted += `- [icon:${icon.name}]: ${icon.description} (use for: ${icon.usage.join(', ')})\n`;
    }
    formatted += '\n';
  }

  formatted += 'IMPORTANT: Never use emoji. Always use [icon:name] format instead.\n';
  formatted += 'Example: "[icon:check] Task completed" instead of "[CHECK] Task completed"\n';
  formatted +=
    'Example: "[icon:code] Here\'s the implementation" instead of "[CODE] Here\'s the implementation"\n';

  return formatted;
}
