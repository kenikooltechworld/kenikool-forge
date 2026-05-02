/**
 * Git version control tools
 * Implements AC6: Git integration for version control operations
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as vscode from 'vscode';
import {
  GitBranchOptions,
  GitCommitOptions,
  GitDiffOptions,
  GitStatusOptions,
  ToolDefinition,
  ToolExecutionResult,
} from '../../shared/types';

const execAsync = promisify(exec);

export class GitTools {
  /**
   * Git status tool - gets repository status
   */
  public static getGitStatusTool(): ToolDefinition {
    return {
      name: 'git_status',
      description: 'Get the current git status of the repository',
      category: 'git',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to check status (default: workspace root)',
          },
          includeUntracked: {
            type: 'boolean',
            description: 'Include untracked files (default: true)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as GitStatusOptions;
          const cwd = await GitTools._getWorkspacePath(options.path);

          const { stdout } = await execAsync('git status --porcelain', { cwd });

          const files = stdout
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
              const status = line.substring(0, 2);
              const file = line.substring(3);
              return { status, file };
            });

          return {
            success: true,
            data: {
              files,
              clean: files.length === 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get git status',
          };
        }
      },
    };
  }

  /**
   * Git diff tool - shows differences
   */
  public static getGitDiffTool(): ToolDefinition {
    return {
      name: 'git_diff',
      description: 'Show git diff for files',
      category: 'git',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to diff (default: all changes)',
          },
          staged: {
            type: 'boolean',
            description: 'Show staged changes (default: false)',
          },
          commit: {
            type: 'string',
            description: 'Compare with specific commit',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as GitDiffOptions;
          const cwd = await GitTools._getWorkspacePath(options.path);

          let command = 'git diff';
          if (options.staged) {
            command += ' --staged';
          }
          if (options.commit) {
            command += ` ${options.commit}`;
          }
          if (options.path) {
            command += ` -- ${options.path}`;
          }

          const { stdout } = await execAsync(command, { cwd });

          return {
            success: true,
            data: {
              diff: stdout,
              hasChanges: stdout.length > 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get git diff',
          };
        }
      },
    };
  }

  /**
   * Git commit tool - creates commits
   */
  public static getGitCommitTool(): ToolDefinition {
    return {
      name: 'git_commit',
      description: 'Create a git commit',
      category: 'git',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['message'],
        properties: {
          message: {
            type: 'string',
            description: 'Commit message',
          },
          files: {
            type: 'array',
            description: 'Specific files to commit (default: all staged)',
          },
          amend: {
            type: 'boolean',
            description: 'Amend the previous commit (default: false)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as GitCommitOptions;
          const cwd = await GitTools._getWorkspacePath();

          // Stage files if specified
          if (options.files && options.files.length > 0) {
            const addCommand = `git add ${options.files.join(' ')}`;
            await execAsync(addCommand, { cwd });
          }

          // Create commit
          let command = `git commit -m "${options.message.replace(/"/g, '\\"')}"`;
          if (options.amend) {
            command += ' --amend';
          }

          const { stdout } = await execAsync(command, { cwd });

          return {
            success: true,
            data: {
              output: stdout,
              message: options.message,
              amend: options.amend || false,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to create commit',
          };
        }
      },
    };
  }

  /**
   * Git branch tool - manages branches
   */
  public static getGitBranchTool(): ToolDefinition {
    return {
      name: 'git_branch',
      description: 'Manage git branches (list, create, delete, switch)',
      category: 'git',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        required: ['action'],
        properties: {
          action: {
            type: 'string',
            description: 'Action to perform (list, create, delete, switch)',
          },
          branchName: {
            type: 'string',
            description: 'Branch name (required for create, delete, switch)',
          },
          force: {
            type: 'boolean',
            description: 'Force the operation (default: false)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as GitBranchOptions;
          const cwd = await GitTools._getWorkspacePath();

          let command = 'git branch';

          switch (options.action) {
            case 'list':
              command = 'git branch -a';
              break;
            case 'create':
              if (!options.branchName) {
                return {
                  success: false,
                  error: 'Branch name is required for create action',
                };
              }
              command = `git branch ${options.branchName}`;
              break;
            case 'delete':
              if (!options.branchName) {
                return {
                  success: false,
                  error: 'Branch name is required for delete action',
                };
              }
              command = `git branch ${options.force ? '-D' : '-d'} ${options.branchName}`;
              break;
            case 'switch':
              if (!options.branchName) {
                return {
                  success: false,
                  error: 'Branch name is required for switch action',
                };
              }
              command = `git checkout ${options.branchName}`;
              break;
            default:
              return {
                success: false,
                error: `Unknown action: ${options.action}`,
              };
          }

          const { stdout } = await execAsync(command, { cwd });

          return {
            success: true,
            data: {
              action: options.action,
              output: stdout,
              branchName: options.branchName,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to manage branch',
          };
        }
      },
    };
  }

  /**
   * Git log tool - shows commit history
   */
  public static getGitLogTool(): ToolDefinition {
    return {
      name: 'git_log',
      description: 'Show git commit history',
      category: 'git',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          maxCount: {
            type: 'number',
            description: 'Maximum number of commits to show (default: 10)',
          },
          path: {
            type: 'string',
            description: 'Show history for specific path',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const maxCount = (args.maxCount as number) || 10;
          const path = args.path as string | undefined;
          const cwd = await GitTools._getWorkspacePath();

          let command = `git log --oneline -n ${maxCount}`;
          if (path) {
            command += ` -- ${path}`;
          }

          const { stdout } = await execAsync(command, { cwd });

          const commits = stdout
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
              const [hash, ...messageParts] = line.split(' ');
              return {
                hash,
                message: messageParts.join(' '),
              };
            });

          return {
            success: true,
            data: {
              commits,
              count: commits.length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get git log',
          };
        }
      },
    };
  }

  /**
   * Detect merge conflicts tool - detects and analyzes merge conflicts
   */
  public static getDetectMergeConflictsTool(): ToolDefinition {
    return {
      name: 'detect_merge_conflicts',
      description: 'Detect and analyze merge conflicts in the repository',
      category: 'git',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path to check for conflicts (default: all files)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const cwd = await GitTools._getWorkspacePath();

          // Check for files with conflicts
          const { stdout } = await execAsync('git diff --name-only --diff-filter=U', { cwd });

          const conflictFiles = stdout.split('\n').filter(line => line.trim());

          const conflicts: Array<{
            file: string;
            markers: Array<{ line: number; type: string; content: string }>;
          }> = [];

          // Analyze each conflict file
          for (const file of conflictFiles) {
            const filePath = `${cwd}/${file}`;
            try {
              const uri = vscode.Uri.file(filePath);
              const document = await vscode.workspace.openTextDocument(uri);
              const lines = document.getText().split('\n');

              const markers: Array<{ line: number; type: string; content: string }> = [];

              for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                if (line.startsWith('<<<<<<<')) {
                  markers.push({ line: i + 1, type: 'start', content: line });
                } else if (line.startsWith('=======')) {
                  markers.push({ line: i + 1, type: 'separator', content: line });
                } else if (line.startsWith('>>>>>>>')) {
                  markers.push({ line: i + 1, type: 'end', content: line });
                }
              }

              if (markers.length > 0) {
                conflicts.push({ file, markers });
              }
            } catch (error) {
              console.warn(`Failed to analyze conflict in ${file}:`, error);
            }
          }

          return {
            success: true,
            data: {
              hasConflicts: conflicts.length > 0,
              conflicts,
              count: conflicts.length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to detect merge conflicts',
          };
        }
      },
    };
  }

  /**
   * Resolve merge conflict tool - assists with resolving merge conflicts
   */
  public static getResolveMergeConflictTool(): ToolDefinition {
    return {
      name: 'resolve_merge_conflict',
      description: 'Resolve a merge conflict by choosing a resolution strategy',
      category: 'git',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['filePath', 'strategy'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the conflicted file',
          },
          strategy: {
            type: 'string',
            description: 'Resolution strategy: ours, theirs, both, manual',
          },
          manualResolution: {
            type: 'string',
            description: 'Manual resolution content (required if strategy is manual)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const strategy = args.strategy as string;
          const manualResolution = args.manualResolution as string;

          const cwd = await GitTools._getWorkspacePath();
          const fullPath = `${cwd}/${filePath}`;

          if (strategy === 'ours') {
            await execAsync(`git checkout --ours ${filePath}`, { cwd });
            await execAsync(`git add ${filePath}`, { cwd });
          } else if (strategy === 'theirs') {
            await execAsync(`git checkout --theirs ${filePath}`, { cwd });
            await execAsync(`git add ${filePath}`, { cwd });
          } else if (strategy === 'manual' && manualResolution) {
            // Write manual resolution
            const uri = vscode.Uri.file(fullPath);
            const edit = new vscode.WorkspaceEdit();
            const document = await vscode.workspace.openTextDocument(uri);
            const fullRange = new vscode.Range(
              document.lineAt(0).range.start,
              document.lineAt(document.lineCount - 1).range.end
            );
            edit.replace(uri, fullRange, manualResolution);
            await vscode.workspace.applyEdit(edit);
            await execAsync(`git add ${filePath}`, { cwd });
          } else {
            return {
              success: false,
              error: `Invalid strategy: ${strategy}`,
            };
          }

          return {
            success: true,
            data: {
              filePath,
              strategy,
              resolved: true,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to resolve merge conflict',
          };
        }
      },
    };
  }

  /**
   * Git workflow automation tool - automates common git workflows
   */
  public static getGitWorkflowTool(): ToolDefinition {
    return {
      name: 'git_workflow',
      description: 'Automate common git workflows (feature, hotfix, release)',
      category: 'git',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['workflow', 'action'],
        properties: {
          workflow: {
            type: 'string',
            description: 'Workflow type: feature, hotfix, release',
          },
          action: {
            type: 'string',
            description: 'Action: start, finish',
          },
          name: {
            type: 'string',
            description: 'Branch name for the workflow',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const workflow = args.workflow as string;
          const action = args.action as string;
          const name = args.name as string;
          const cwd = await GitTools._getWorkspacePath();

          const commands: string[] = [];

          if (workflow === 'feature') {
            if (action === 'start') {
              commands.push(`git checkout -b feature/${name} develop`);
            } else if (action === 'finish') {
              commands.push('git checkout develop');
              commands.push(`git merge --no-ff feature/${name}`);
              commands.push(`git branch -d feature/${name}`);
            }
          } else if (workflow === 'hotfix') {
            if (action === 'start') {
              commands.push(`git checkout -b hotfix/${name} main`);
            } else if (action === 'finish') {
              commands.push('git checkout main');
              commands.push(`git merge --no-ff hotfix/${name}`);
              commands.push('git checkout develop');
              commands.push(`git merge --no-ff hotfix/${name}`);
              commands.push(`git branch -d hotfix/${name}`);
            }
          } else if (workflow === 'release') {
            if (action === 'start') {
              commands.push(`git checkout -b release/${name} develop`);
            } else if (action === 'finish') {
              commands.push('git checkout main');
              commands.push(`git merge --no-ff release/${name}`);
              commands.push(`git tag -a v${name} -m "Release ${name}"`);
              commands.push('git checkout develop');
              commands.push(`git merge --no-ff release/${name}`);
              commands.push(`git branch -d release/${name}`);
            }
          }

          const results: string[] = [];
          for (const command of commands) {
            const { stdout } = await execAsync(command, { cwd });
            results.push(stdout);
          }

          return {
            success: true,
            data: {
              workflow,
              action,
              name,
              commands,
              results,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to execute git workflow',
          };
        }
      },
    };
  }

  // Private helper methods

  private static async _getWorkspacePath(relativePath?: string): Promise<string> {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      throw new Error('No workspace folder open');
    }

    const basePath = workspaceFolders[0].uri.fsPath;
    return relativePath ? `${basePath}/${relativePath}` : basePath;
  }
}
