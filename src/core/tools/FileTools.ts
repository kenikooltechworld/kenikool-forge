/**
 * File Tools - File system operations
 * Provides tools for reading, writing, and managing files
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import * as vscode from 'vscode';
import { ToolDefinition } from '../../shared/types';

export class FileTools {
  /**
   * Resolve a file path to an absolute path, handling multi-root workspaces
   * Tries to find the file in each workspace folder
   */
  private static async resolveWorkspacePath(filePath: string): Promise<string> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      throw new Error('No workspace folder open');
    }

    // If path is absolute, use it directly
    if (path.isAbsolute(filePath)) {
      return filePath;
    }

    // Try each workspace folder until we find one where the file exists
    for (const folder of workspaceFolders) {
      const testPath = path.resolve(folder.uri.fsPath, filePath);
      try {
        await fs.access(testPath);
        return testPath;
      } catch {
        // File doesn't exist in this workspace, try next
        continue;
      }
    }

    // If file not found in any workspace, use the first workspace as fallback
    // This allows creating new files
    return path.resolve(workspaceFolders[0].uri.fsPath, filePath);
  }

  /**
   * Get all file tool definitions
   */
  public static getTools(): ToolDefinition[] {
    return [
      this.getReadFileTool(),
      this.getReadMultipleFilesTool(),
      this.getWriteFileTool(),
      this.getStringReplaceTool(),
      this.getFsAppendTool(),
      this.getListDirectoryTool(),
      this.getDeleteFileTool(),
      this.getCreateDirectoryTool(),
      this.getDeleteDirectoryTool(),
      this.getCopyFileTool(),
      this.getMoveFileTool(),
      this.getFileExistsTool(),
      this.getFileInfoTool(),
      this.getWorkspaceInfoTool(),
      this.getListAllWorkspaceFilesTool(),
      this.getFileSearchTool(),
      this.getGrepSearchTool(),
      this.getExecutePwshTool(),
      this.getGetDiagnosticsTool(),
      this.getWatchFileTool(),
      this.getUnwatchFileTool(),
      this.getSemanticRenameTool(),
      this.getSmartRelocateTool(),
      this.getBatchCreateFilesTool(),
      this.getBatchCreateDirectoriesTool(),
      this.getScaffoldProjectTool(),
    ];
  }

  public static getReadMultipleFilesTool(): ToolDefinition {
    return {
      name: 'readMultipleFiles',
      description: 'Read multiple files at once',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          paths: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of file paths to read',
          },
        },
        required: ['paths'],
      },
      handler: async args => {
        const paths = args.paths as string[];

        const results = await Promise.all(
          paths.map(async filePath => {
            try {
              const fullPath = await FileTools.resolveWorkspacePath(filePath);
              const content = await fs.readFile(fullPath, 'utf-8');
              return { path: filePath, content, success: true };
            } catch (error) {
              return { path: filePath, error: (error as Error).message, success: false };
            }
          })
        );

        return {
          success: true,
          data: results,
        };
      },
    };
  }

  public static getFsWriteTool(): ToolDefinition {
    return this.getWriteFileTool();
  }

  public static getStringReplaceTool(): ToolDefinition {
    return {
      name: 'strReplace',
      description: 'Replace text in a file',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file' },
          oldStr: { type: 'string', description: 'Text to replace' },
          newStr: { type: 'string', description: 'Replacement text' },
        },
        required: ['path', 'oldStr', 'newStr'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const oldStr = args.oldStr as string;
        const newStr = args.newStr as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        let content = await fs.readFile(fullPath, 'utf-8');

        if (!content.includes(oldStr)) {
          throw new Error(`Text not found in file: ${oldStr.substring(0, 50)}...`);
        }

        content = content.replace(oldStr, newStr);
        await fs.writeFile(fullPath, content, 'utf-8');

        return {
          success: true,
          data: `Text replaced in ${filePath}`,
        };
      },
    };
  }

  public static getFsAppendTool(): ToolDefinition {
    return {
      name: 'fsAppend',
      description: 'Append content to a file',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file' },
          text: { type: 'string', description: 'Content to append' },
        },
        required: ['path', 'text'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const content = args.text as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        await fs.appendFile(fullPath, content, 'utf-8');

        return {
          success: true,
          data: `Content appended to ${filePath}`,
        };
      },
    };
  }

  public static getListFilesTool(): ToolDefinition {
    return this.getListDirectoryTool();
  }

  public static getCreateDirectoryTool(): ToolDefinition {
    return {
      name: 'createDirectory',
      description: 'Create a new directory',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the directory to create' },
        },
        required: ['path'],
      },
      handler: async args => {
        const dirPath = args.path as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, dirPath);
        await fs.mkdir(fullPath, { recursive: true });

        return {
          success: true,
          data: `Directory created: ${dirPath}`,
        };
      },
    };
  }

  public static getDeleteDirectoryTool(): ToolDefinition {
    return {
      name: 'deleteDirectory',
      description: 'Delete a directory',
      category: 'file',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the directory to delete' },
          recursive: { type: 'boolean', description: 'Delete recursively' },
        },
        required: ['path'],
      },
      handler: async args => {
        const dirPath = args.path as string;
        const recursive = (args.recursive as boolean) || false;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, dirPath);
        await fs.rm(fullPath, { recursive, force: true });

        return {
          success: true,
          data: `Directory deleted: ${dirPath}`,
        };
      },
    };
  }

  public static getCopyFileTool(): ToolDefinition {
    return {
      name: 'copyFile',
      description: 'Copy a file',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Source file path' },
          destination: { type: 'string', description: 'Destination file path' },
        },
        required: ['source', 'destination'],
      },
      handler: async args => {
        const source = args.source as string;
        const destination = args.destination as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const sourcePath = path.resolve(workspaceRoot, source);
        const destPath = path.resolve(workspaceRoot, destination);
        const destDir = path.dirname(destPath);
        await fs.mkdir(destDir, { recursive: true });
        await fs.copyFile(sourcePath, destPath);

        return {
          success: true,
          data: `File copied from ${source} to ${destination}`,
        };
      },
    };
  }

  public static getMoveFileTool(): ToolDefinition {
    return {
      name: 'moveFile',
      description: 'Move or rename a file',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Source file path' },
          destination: { type: 'string', description: 'Destination file path' },
        },
        required: ['source', 'destination'],
      },
      handler: async args => {
        const source = args.source as string;
        const destination = args.destination as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const sourcePath = path.resolve(workspaceRoot, source);
        const destPath = path.resolve(workspaceRoot, destination);
        const destDir = path.dirname(destPath);
        await fs.mkdir(destDir, { recursive: true });
        await fs.rename(sourcePath, destPath);

        return {
          success: true,
          data: `File moved from ${source} to ${destination}`,
        };
      },
    };
  }

  public static getFileExistsTool(): ToolDefinition {
    return {
      name: 'fileExists',
      description: 'Check if a file exists',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to check' },
        },
        required: ['path'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        try {
          await fs.access(fullPath);
          return { success: true, data: { exists: true } };
        } catch {
          return { success: true, data: { exists: false } };
        }
      },
    };
  }

  public static getFileInfoTool(): ToolDefinition {
    return {
      name: 'fileInfo',
      description: 'Get file information',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file' },
        },
        required: ['path'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        const stats = await fs.stat(fullPath);

        return {
          success: true,
          data: {
            size: stats.size,
            isFile: stats.isFile(),
            isDirectory: stats.isDirectory(),
            created: stats.birthtime,
            modified: stats.mtime,
          },
        };
      },
    };
  }

  public static getWorkspaceInfoTool(): ToolDefinition {
    return {
      name: 'workspaceInfo',
      description: 'Get workspace information',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {},
      },
      handler: async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
          throw new Error('No workspace folder open');
        }

        return {
          success: true,
          data: {
            folders: workspaceFolders.map(folder => ({
              name: folder.name,
              path: folder.uri.fsPath,
            })),
          },
        };
      },
    };
  }

  public static getListAllWorkspaceFilesTool(): ToolDefinition {
    return {
      name: 'listAllWorkspaceFiles',
      description: 'List all files in the workspace',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          pattern: { type: 'string', description: 'Glob pattern to filter files' },
        },
      },
      handler: async args => {
        const pattern = (args.pattern as string) || '**/*';
        const files = await vscode.workspace.findFiles(pattern);

        return {
          success: true,
          data: files.map(file => vscode.workspace.asRelativePath(file)),
        };
      },
    };
  }

  public static getFileSearchTool(): ToolDefinition {
    return {
      name: 'fileSearch',
      description: 'Search for files by name',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
        },
        required: ['query'],
      },
      handler: async args => {
        const query = args.query as string;
        const files = await vscode.workspace.findFiles(`**/*${query}*`);

        return {
          success: true,
          data: files.map(file => vscode.workspace.asRelativePath(file)),
        };
      },
    };
  }

  public static getGrepSearchTool(): ToolDefinition {
    return {
      name: 'grepSearch',
      description: 'Search for text in files',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Text to search for' },
          includePattern: { type: 'string', description: 'File pattern to include' },
        },
        required: ['query'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'Grep search not yet fully implemented',
        };
      },
    };
  }

  public static getExecutePwshTool(): ToolDefinition {
    return {
      name: 'executePwsh',
      description: 'Execute a PowerShell command',
      category: 'terminal',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'Command to execute' },
          cwd: { type: 'string', description: 'Working directory' },
        },
        required: ['command', 'cwd'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'Execute command not yet fully implemented',
        };
      },
    };
  }

  public static getGetDiagnosticsTool(): ToolDefinition {
    return {
      name: 'getDiagnostics',
      description: 'Get diagnostics for files',
      category: 'diagnostic',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          paths: {
            type: 'array',
            items: { type: 'string' },
            description: 'File paths to get diagnostics for',
          },
        },
        required: ['paths'],
      },
      handler: async args => {
        const paths = args.paths as string[];
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const diagnostics = paths.map(filePath => {
          const fullPath = path.resolve(workspaceRoot, filePath);
          const uri = vscode.Uri.file(fullPath);
          const fileDiagnostics = vscode.languages.getDiagnostics(uri);

          return {
            file: filePath,
            diagnostics: fileDiagnostics.map(d => ({
              message: d.message,
              severity: d.severity,
              line: d.range.start.line,
              character: d.range.start.character,
            })),
          };
        });

        return {
          success: true,
          data: diagnostics,
        };
      },
    };
  }

  public static getWatchFileTool(): ToolDefinition {
    return {
      name: 'watchFile',
      description: 'Watch a file for changes',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to watch' },
        },
        required: ['path'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'File watching not yet implemented',
        };
      },
    };
  }

  public static getUnwatchFileTool(): ToolDefinition {
    return {
      name: 'unwatchFile',
      description: 'Stop watching a file',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to stop watching' },
        },
        required: ['path'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'File unwatching not yet implemented',
        };
      },
    };
  }

  private static getReadFileTool(): ToolDefinition {
    return {
      name: 'readFile',
      description: 'Read the contents of a file',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to the file to read',
          },
        },
        required: ['path'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        const content = await fs.readFile(fullPath, 'utf-8');

        return {
          success: true,
          data: content,
        };
      },
    };
  }

  private static getWriteFileTool(): ToolDefinition {
    return {
      name: 'fsWrite',
      description: 'Write content to a file',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to the file to write',
          },
          text: {
            type: 'string',
            description: 'Content to write to the file',
          },
        },
        required: ['path', 'text'],
      },
      handler: async args => {
        const filePath = args.path as string;
        const content = args.text as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        const dir = path.dirname(fullPath);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(fullPath, content, 'utf-8');

        return {
          success: true,
          data: `File written successfully: ${filePath}`,
        };
      },
    };
  }

  /**
   * Recursively search for directories by name (exact match)
   */
  private static async searchDirectoriesRecursive(
    basePath: string,
    searchName: string,
    maxDepth: number = 10,
    currentDepth: number = 0,
    ignorePatterns: string[] = ['node_modules', '.git', 'dist', 'build', '.next']
  ): Promise<string[]> {
    if (currentDepth >= maxDepth) {
      return [];
    }

    const results: string[] = [];

    try {
      const entries = await fs.readdir(basePath, { withFileTypes: true });

      for (const entry of entries) {
        // Skip ignored patterns
        if (ignorePatterns.includes(entry.name)) {
          continue;
        }

        if (entry.isDirectory()) {
          const fullPath = path.join(basePath, entry.name);

          // Check if this directory matches the search (exact match, case-insensitive)
          if (entry.name.toLowerCase() === searchName.toLowerCase()) {
            results.push(fullPath);
          }

          // Recursively search subdirectories
          const subResults = await this.searchDirectoriesRecursive(
            fullPath,
            searchName,
            maxDepth,
            currentDepth + 1,
            ignorePatterns
          );
          results.push(...subResults);
        }
      }
    } catch (error) {
      // Skip directories we can't read (permissions, etc.)
    }

    return results;
  }

  /**
   * Recursively list directory contents up to specified depth
   */
  private static async listDirectoryRecursive(
    fullPath: string,
    currentDepth: number,
    maxDepth: number,
    ignorePatterns: string[] = ['node_modules', '.git', 'dist', 'build', '.next', '.vscode']
  ): Promise<any[]> {
    const entries = await fs.readdir(fullPath, { withFileTypes: true });
    const result: any[] = [];

    for (const entry of entries) {
      // Skip ignored patterns
      if (ignorePatterns.includes(entry.name)) {
        continue;
      }

      const entryPath = path.join(fullPath, entry.name);
      const item: any = {
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : 'file',
      };

      // If it's a directory and we haven't reached max depth, recurse
      if (entry.isDirectory() && currentDepth < maxDepth) {
        try {
          item.children = await this.listDirectoryRecursive(
            entryPath,
            currentDepth + 1,
            maxDepth,
            ignorePatterns
          );
        } catch (error) {
          // If we can't read a subdirectory (permissions, etc.), just skip it
          item.error = 'Unable to read directory';
        }
      }

      result.push(item);
    }

    return result;
  }

  private static getListDirectoryTool(): ToolDefinition {
    return {
      name: 'listDirectory',
      description: 'List contents of a directory. Supports recursive listing with depth parameter.',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to the directory',
          },
          depth: {
            type: 'number',
            description:
              'Depth of recursion (1 = only immediate children, 2 = children + grandchildren, etc.). Default: 1. Max: 5.',
          },
        },
        required: ['path'],
      },
      handler: async args => {
        const dirPath = args.path as string;
        const depth = Math.min((args.depth as number) || 1, 5); // Default 1, max 5
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        let fullPath = path.resolve(workspaceRoot, dirPath);
        let searchPerformed = false;
        let foundPath: string | null = null;

        // Try direct path first
        try {
          await fs.access(fullPath);
          foundPath = fullPath;
        } catch (error) {
          // Directory doesn't exist at the given path, try searching for it
          console.log(`[listDirectory] Direct path failed, searching for directory: ${dirPath}`);
          searchPerformed = true;

          const searchResults = await FileTools.searchDirectoriesRecursive(workspaceRoot, dirPath);

          if (searchResults.length === 0) {
            throw new Error(
              `Directory '${dirPath}' not found. Searched the entire workspace but couldn't find any directory with that name.`
            );
          }

          // Use the first match (usually the most relevant)
          foundPath = searchResults[0];
          console.log(
            `[listDirectory] Found ${searchResults.length} match(es), using: ${path.relative(workspaceRoot, foundPath)}`
          );
        }

        // Now list the directory contents
        if (!foundPath) {
          throw new Error(`Unable to locate directory: ${dirPath}`);
        }

        // Use recursive listing if depth > 1
        if (depth > 1) {
          const result = await FileTools.listDirectoryRecursive(foundPath, 1, depth);

          // Include metadata about the search if it was performed
          if (searchPerformed) {
            const relativePath = path.relative(workspaceRoot, foundPath).replace(/\\/g, '/');
            return {
              success: true,
              data: result,
              metadata: {
                searchPerformed: true,
                actualPath: relativePath,
                message: `Found directory at: ${relativePath}`,
              },
            };
          }

          return {
            success: true,
            data: result,
          };
        }

        // Original behavior for depth = 1
        const entries = await fs.readdir(foundPath, { withFileTypes: true });
        const result = entries.map(entry => ({
          name: entry.name,
          type: entry.isDirectory() ? 'directory' : 'file',
        }));

        // Include metadata about the search if it was performed
        if (searchPerformed) {
          const relativePath = path.relative(workspaceRoot, foundPath).replace(/\\/g, '/');
          return {
            success: true,
            data: result,
            metadata: {
              searchPerformed: true,
              actualPath: relativePath,
              message: `Found directory at: ${relativePath}`,
            },
          };
        }

        return {
          success: true,
          data: result,
        };
      },
    };
  }

  private static getDeleteFileTool(): ToolDefinition {
    return {
      name: 'deleteFile',
      description: 'Delete a file',
      category: 'file',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        properties: {
          targetFile: {
            type: 'string',
            description: 'Path to the file to delete',
          },
        },
        required: ['targetFile'],
      },
      handler: async args => {
        const filePath = args.targetFile as string;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        const fullPath = path.resolve(workspaceRoot, filePath);
        await fs.unlink(fullPath);

        return {
          success: true,
          data: `File deleted: ${filePath}`,
        };
      },
    };
  }

  private static getSemanticRenameTool(): ToolDefinition {
    return {
      name: 'semanticRename',
      description: 'Rename a symbol across the codebase',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          line: { type: 'number' },
          character: { type: 'number' },
          oldName: { type: 'string' },
          newName: { type: 'string' },
        },
        required: ['path', 'line', 'character', 'oldName', 'newName'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'Semantic rename not yet implemented',
        };
      },
    };
  }

  private static getSmartRelocateTool(): ToolDefinition {
    return {
      name: 'smartRelocate',
      description: 'Move or rename a file with automatic import updates',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          sourcePath: { type: 'string' },
          destinationPath: { type: 'string' },
        },
        required: ['sourcePath', 'destinationPath'],
      },
      handler: async () => {
        return {
          success: true,
          data: 'Smart relocate not yet implemented',
        };
      },
    };
  }

  private static getBatchCreateFilesTool(): ToolDefinition {
    return {
      name: 'batchCreateFiles',
      description: 'Create multiple files at once',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          files: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                path: { type: 'string' },
                content: { type: 'string' },
              },
            },
          },
        },
        required: ['files'],
      },
      handler: async args => {
        const files = args.files as Array<{ path: string; content: string }>;
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        for (const file of files) {
          const fullPath = path.resolve(workspaceRoot, file.path);
          const dir = path.dirname(fullPath);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(fullPath, file.content, 'utf-8');
        }

        return {
          success: true,
          data: `Created ${files.length} files`,
        };
      },
    };
  }

  private static getBatchCreateDirectoriesTool(): ToolDefinition {
    return {
      name: 'batchCreateDirectories',
      description: 'Create multiple directories at once',
      category: 'file',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          directories: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['directories'],
      },
      handler: async args => {
        const directories = args.directories as string[];
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        for (const dir of directories) {
          const fullPath = path.resolve(workspaceRoot, dir);
          await fs.mkdir(fullPath, { recursive: true });
        }

        return {
          success: true,
          data: `Created ${directories.length} directories`,
        };
      },
    };
  }

  private static getScaffoldProjectTool(): ToolDefinition {
    return {
      name: 'scaffoldProject',
      description: 'Create a complete project structure with files and directories',
      category: 'file',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          structure: {
            type: 'object',
            properties: {
              directories: {
                type: 'array',
                items: { type: 'string' },
              },
              files: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    path: { type: 'string' },
                    content: { type: 'string' },
                  },
                },
              },
            },
          },
        },
        required: ['structure'],
      },
      handler: async args => {
        const structure = args.structure as {
          directories: string[];
          files: Array<{ path: string; content: string }>;
        };
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
          throw new Error('No workspace folder open');
        }

        // Create directories first
        for (const dir of structure.directories || []) {
          const fullPath = path.resolve(workspaceRoot, dir);
          await fs.mkdir(fullPath, { recursive: true });
        }

        // Create files
        for (const file of structure.files || []) {
          const fullPath = path.resolve(workspaceRoot, file.path);
          const dir = path.dirname(fullPath);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(fullPath, file.content, 'utf-8');
        }

        return {
          success: true,
          data: `Scaffolded project with ${structure.directories?.length || 0} directories and ${structure.files?.length || 0} files`,
        };
      },
    };
  }
}
