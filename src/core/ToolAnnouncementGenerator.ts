/**
 * Tool Announcement Generator
 * Generates human-friendly announcements for tool executions
 * Following 2026 AI streaming UX best practices
 */

import { ActionAnnouncement, ToolStatusUpdate } from '../shared/types';

export class ToolAnnouncementGenerator {
  /**
   * Generate a human-friendly announcement for tool execution
   */
  public static generateToolAnnouncement(
    toolName: string,
    arguments_: Record<string, any>,
    status: 'starting' | 'completed' | 'error'
  ): ToolStatusUpdate {
    const announcement = this.getAnnouncementText(toolName, arguments_, status);
    const metadata = this.extractMetadata(toolName, arguments_);

    return {
      toolName,
      status: status === 'starting' ? 'starting' : status === 'completed' ? 'completed' : 'error',
      announcement,
      metadata,
    };
  }

  /**
   * Generate action announcement for UI display
   */
  public static generateActionAnnouncement(
    toolName: string,
    arguments_: Record<string, any>
  ): ActionAnnouncement {
    const { title, description, type } = this.getActionDetails(toolName, arguments_);

    return {
      id: `${toolName}-${Date.now()}`,
      type,
      title,
      description,
      status: 'active',
      timestamp: new Date(),
      metadata: arguments_,
    };
  }

  /**
   * Get human-friendly announcement text
   */
  private static getAnnouncementText(
    toolName: string,
    arguments_: Record<string, any>,
    status: 'starting' | 'completed' | 'error'
  ): string {
    const verb = status === 'starting' ? 'ing' : status === 'completed' ? 'ed' : 'failed to';

    switch (toolName) {
      // File Operations
      case 'readFile':
      case 'read_file':
        return status === 'starting'
          ? `Reading ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Read ${this.getFileName(arguments_.path)}`
            : `Failed to read ${this.getFileName(arguments_.path)}`;

      case 'writeFile':
      case 'write_file':
      case 'fsWrite':
        return status === 'starting'
          ? `Writing to ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Wrote to ${this.getFileName(arguments_.path)}`
            : `Failed to write to ${this.getFileName(arguments_.path)}`;

      case 'strReplace':
        return status === 'starting'
          ? `Editing ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Edited ${this.getFileName(arguments_.path)}`
            : `Failed to edit ${this.getFileName(arguments_.path)}`;

      case 'fsAppend':
        return status === 'starting'
          ? `Appending to ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Appended to ${this.getFileName(arguments_.path)}`
            : `Failed to append to ${this.getFileName(arguments_.path)}`;

      case 'listDirectory':
      case 'list_directory':
        return status === 'starting'
          ? `Listing directory contents...`
          : status === 'completed'
            ? `Listed directory contents`
            : `Failed to list directory contents`;

      case 'createDirectory':
        return status === 'starting'
          ? `Creating directory ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Created directory ${this.getFileName(arguments_.path)}`
            : `Failed to create directory ${this.getFileName(arguments_.path)}`;

      case 'deleteDirectory':
        return status === 'starting'
          ? `Deleting directory ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Deleted directory ${this.getFileName(arguments_.path)}`
            : `Failed to delete directory ${this.getFileName(arguments_.path)}`;

      case 'copyFile':
        return status === 'starting'
          ? `Copying ${this.getFileName(arguments_.sourcePath)} to ${this.getFileName(arguments_.destinationPath)}...`
          : status === 'completed'
            ? `Copied ${this.getFileName(arguments_.sourcePath)} to ${this.getFileName(arguments_.destinationPath)}`
            : `Failed to copy file`;

      case 'moveFile':
        return status === 'starting'
          ? `Moving ${this.getFileName(arguments_.sourcePath)} to ${this.getFileName(arguments_.destinationPath)}...`
          : status === 'completed'
            ? `Moved ${this.getFileName(arguments_.sourcePath)} to ${this.getFileName(arguments_.destinationPath)}`
            : `Failed to move file`;

      case 'fileExists':
        return status === 'starting'
          ? `Checking if ${this.getFileName(arguments_.path)} exists...`
          : status === 'completed'
            ? `Checked file existence`
            : `Failed to check file existence`;

      case 'getFileInfo':
        return status === 'starting'
          ? `Getting info for ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Got file info for ${this.getFileName(arguments_.path)}`
            : `Failed to get file info`;

      case 'getWorkspaceInfo':
        return status === 'starting'
          ? `Getting workspace information...`
          : status === 'completed'
            ? `Got workspace information`
            : `Failed to get workspace info`;

      case 'listAllWorkspaceFiles':
        return status === 'starting'
          ? `Listing all workspace files...`
          : status === 'completed'
            ? `Listed workspace files`
            : `Failed to list workspace files`;

      case 'fileSearch':
        return status === 'starting'
          ? `Searching for files matching "${arguments_.query}"...`
          : status === 'completed'
            ? `Found files matching "${arguments_.query}"`
            : `Failed to search files`;

      case 'readMultipleFiles':
        return status === 'starting'
          ? `Reading ${arguments_.paths?.length || 'multiple'} files...`
          : status === 'completed'
            ? `Read ${arguments_.paths?.length || 'multiple'} files`
            : `Failed to read multiple files`;

      case 'grepSearch':
      case 'grep_search':
        return status === 'starting'
          ? `Searching for "${arguments_.query || arguments_.pattern}"...`
          : status === 'completed'
            ? `Found matches for "${arguments_.query || arguments_.pattern}"`
            : `Failed to search for "${arguments_.query || arguments_.pattern}"`;

      case 'executePwsh':
      case 'execute_command':
        return status === 'starting'
          ? `Executing command: ${arguments_.command}...`
          : status === 'completed'
            ? `Executed command: ${arguments_.command}`
            : `Failed to execute command: ${arguments_.command}`;

      case 'getDiagnostics':
        return status === 'starting'
          ? `Getting diagnostics for ${arguments_.paths?.length || 1} file(s)...`
          : status === 'completed'
            ? `Got diagnostics for ${arguments_.paths?.length || 1} file(s)`
            : `Failed to get diagnostics`;

      case 'listDirectory':
      case 'list_directory':
        return status === 'starting'
          ? `Listing directory contents...`
          : status === 'completed'
            ? `Listed directory contents`
            : `Failed to list directory contents`;

      case 'deleteFile':
      case 'delete_file':
        return status === 'starting'
          ? `Deleting ${this.getFileName(arguments_.path)}...`
          : status === 'completed'
            ? `Deleted ${this.getFileName(arguments_.path)}`
            : `Failed to delete ${this.getFileName(arguments_.path)}`;

      // Search Operations
      case 'grepSearch':
      case 'grep_search':
      case 'searchFiles':
        return status === 'starting'
          ? `Searching for "${arguments_.query || arguments_.pattern}"...`
          : status === 'completed'
            ? `Found search results for "${arguments_.query || arguments_.pattern}"`
            : `Search failed for "${arguments_.query || arguments_.pattern}"`;

      case 'fileSearch':
      case 'file_search':
        return status === 'starting'
          ? `Searching for files matching "${arguments_.query}"...`
          : status === 'completed'
            ? `Found files matching "${arguments_.query}"`
            : `File search failed for "${arguments_.query}"`;

      // Terminal Operations
      case 'executeCommand':
      case 'execute_command':
      case 'runCommand':
        return status === 'starting'
          ? `Running command: ${arguments_.command}`
          : status === 'completed'
            ? `Command completed: ${arguments_.command}`
            : `Command failed: ${arguments_.command}`;

      // Code Analysis
      case 'analyzeCode':
      case 'analyze_code':
        return status === 'starting'
          ? `Analyzing code structure...`
          : status === 'completed'
            ? `Code analysis complete`
            : `Code analysis failed`;

      case 'getDiagnostics':
      case 'get_diagnostics':
        return status === 'starting'
          ? `Checking for errors and warnings...`
          : status === 'completed'
            ? `Diagnostic check complete`
            : `Diagnostic check failed`;

      // Git Operations
      case 'gitStatus':
      case 'git_status':
        return status === 'starting'
          ? `Checking git status...`
          : status === 'completed'
            ? `Git status retrieved`
            : `Git status check failed`;

      case 'gitDiff':
      case 'git_diff':
        return status === 'starting'
          ? `Getting git diff...`
          : status === 'completed'
            ? `Git diff retrieved`
            : `Git diff failed`;

      // Default fallback
      default:
        return status === 'starting'
          ? `Execut${verb} ${this.humanizeToolName(toolName)}...`
          : status === 'completed'
            ? `${this.humanizeToolName(toolName)} complet${verb}`
            : `${this.humanizeToolName(toolName)} ${verb}`;
    }
  }

  /**
   * Get action details for UI display
   */
  private static getActionDetails(
    toolName: string,
    arguments_: Record<string, any>
  ): { title: string; description?: string; type: ActionAnnouncement['type'] } {
    switch (toolName) {
      case 'readFile':
      case 'read_file':
        return {
          title: 'Reading File',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'writeFile':
      case 'write_file':
      case 'fsWrite':
        return {
          title: 'Writing File',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'strReplace':
        return {
          title: 'Editing File',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'fsAppend':
        return {
          title: 'Appending to File',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'listDirectory':
      case 'list_directory':
        return {
          title: 'Listing Directory',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'createDirectory':
        return {
          title: 'Creating Directory',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'deleteDirectory':
        return {
          title: 'Deleting Directory',
          description: this.getFileName(arguments_.path),
          type: 'file_operation',
        };

      case 'copyFile':
        return {
          title: 'Copying File',
          description: `${this.getFileName(arguments_.sourcePath)} → ${this.getFileName(arguments_.destinationPath)}`,
          type: 'file_operation',
        };

      case 'moveFile':
        return {
          title: 'Moving File',
          description: `${this.getFileName(arguments_.sourcePath)} → ${this.getFileName(arguments_.destinationPath)}`,
          type: 'file_operation',
        };

      case 'fileExists':
        return {
          title: 'Checking File',
          description: this.getFileName(arguments_.path),
          type: 'analysis',
        };

      case 'getFileInfo':
        return {
          title: 'Getting File Info',
          description: this.getFileName(arguments_.path),
          type: 'analysis',
        };

      case 'getWorkspaceInfo':
        return {
          title: 'Getting Workspace Info',
          description: 'Analyzing workspace structure',
          type: 'analysis',
        };

      case 'listAllWorkspaceFiles':
        return {
          title: 'Listing Workspace Files',
          description: arguments_.pattern || 'All files',
          type: 'analysis',
        };

      case 'fileSearch':
        return {
          title: 'Searching Files',
          description: `Looking for "${arguments_.query}"`,
          type: 'analysis',
        };

      case 'readMultipleFiles':
        return {
          title: 'Reading Multiple Files',
          description: `${arguments_.paths?.length || 'Multiple'} files`,
          type: 'file_operation',
        };

      case 'grepSearch':
      case 'grep_search':
        return {
          title: 'Searching Code',
          description: `Looking for "${arguments_.query || arguments_.pattern}"`,
          type: 'analysis',
        };

      case 'executePwsh':
      case 'execute_command':
        return {
          title: 'Running Command',
          description: arguments_.command,
          type: 'tool_execution',
        };

      case 'getDiagnostics':
        return {
          title: 'Getting Diagnostics',
          description: `${arguments_.paths?.length || 1} file(s)`,
          type: 'analysis',
        };

      case 'grepSearch':
      case 'grep_search':
        return {
          title: 'Searching Code',
          description: `Looking for "${arguments_.query || arguments_.pattern}"`,
          type: 'analysis',
        };

      case 'executeCommand':
      case 'execute_command':
        return {
          title: 'Running Command',
          description: arguments_.command,
          type: 'tool_execution',
        };

      case 'analyzeCode':
      case 'analyze_code':
        return {
          title: 'Analyzing Code',
          description: 'Examining code structure and patterns',
          type: 'analysis',
        };

      default:
        return {
          title: this.humanizeToolName(toolName),
          type: 'tool_execution',
        };
    }
  }

  /**
   * Extract metadata from tool arguments
   */
  private static extractMetadata(
    toolName: string,
    arguments_: Record<string, any>
  ): Record<string, any> {
    const metadata: Record<string, any> = {};

    // Extract file path if present
    if (arguments_.path || arguments_.filePath || arguments_.file) {
      metadata.filePath = arguments_.path || arguments_.filePath || arguments_.file;
    }

    // Extract operation type
    if (toolName.includes('read')) {
      metadata.operation = 'read';
    } else if (toolName.includes('write')) {
      metadata.operation = 'write';
    } else if (toolName.includes('search')) {
      metadata.operation = 'search';
    } else if (toolName.includes('execute') || toolName.includes('command')) {
      metadata.operation = 'execute';
    } else if (toolName.includes('analyze')) {
      metadata.operation = 'analyze';
    }

    return metadata;
  }

  /**
   * Get filename from path
   */
  private static getFileName(path: string | undefined): string {
    if (!path) return 'file';
    const parts = path.split(/[/\\]/);
    return parts[parts.length - 1] || path;
  }

  /**
   * Convert tool name to human-readable format
   */
  private static humanizeToolName(toolName: string): string {
    return toolName
      .replace(/([A-Z])/g, ' $1')
      .replace(/[_-]/g, ' ')
      .toLowerCase()
      .replace(/^\w/, c => c.toUpperCase())
      .trim();
  }

  /**
   * Generate thinking status message
   */
  public static generateThinkingStatus(
    stage: 'analyzing' | 'planning' | 'executing' | 'reviewing'
  ): string {
    switch (stage) {
      case 'analyzing':
        return 'Analyzing your request...';
      case 'planning':
        return 'Planning the approach...';
      case 'executing':
        return 'Executing the plan...';
      case 'reviewing':
        return 'Reviewing the results...';
      default:
        return 'Thinking...';
    }
  }
}
