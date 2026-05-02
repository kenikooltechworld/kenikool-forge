/**
 * VS Code diagnostic tools
 * Implements AC7: Diagnostic information retrieval from VS Code
 */

import * as vscode from 'vscode';
import {
  DiagnosticInfo,
  DiagnosticOptions,
  ToolDefinition,
  ToolExecutionResult,
} from '../../shared/types';

export class DiagnosticTools {
  private static _customDiagnostics: vscode.DiagnosticCollection | null = null;

  /**
   * Create custom diagnostic provider tool - creates custom diagnostic analyzer
   */
  public static getCreateDiagnosticProviderTool(): ToolDefinition {
    return {
      name: 'create_diagnostic_provider',
      description: 'Create a custom diagnostic provider for code analysis',
      category: 'diagnostic',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        required: ['name'],
        properties: {
          name: {
            type: 'string',
            description: 'Name for the diagnostic provider',
          },
          rules: {
            type: 'array',
            description: 'Diagnostic rules to apply',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const name = args.name as string;

          // Create diagnostic collection if not exists
          if (!DiagnosticTools._customDiagnostics) {
            DiagnosticTools._customDiagnostics = vscode.languages.createDiagnosticCollection(name);
          }

          return {
            success: true,
            data: {
              name,
              message: 'Custom diagnostic provider created',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to create diagnostic provider',
          };
        }
      },
    };
  }

  /**
   * Add custom diagnostic tool - adds a custom diagnostic to a file
   */
  public static getAddCustomDiagnosticTool(): ToolDefinition {
    return {
      name: 'add_custom_diagnostic',
      description: 'Add a custom diagnostic (error/warning) to a file',
      category: 'diagnostic',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        required: ['filePath', 'line', 'message', 'severity'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file',
          },
          line: {
            type: 'number',
            description: 'Line number (1-indexed)',
          },
          column: {
            type: 'number',
            description: 'Column number (1-indexed, default: 0)',
          },
          message: {
            type: 'string',
            description: 'Diagnostic message',
          },
          severity: {
            type: 'string',
            description: 'Severity: error, warning, info, hint',
          },
          code: {
            type: 'string',
            description: 'Diagnostic code',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1;
          const column = ((args.column as number) || 1) - 1;
          const message = args.message as string;
          const severityStr = args.severity as string;
          const code = args.code as string;

          // Create diagnostic collection if not exists
          if (!DiagnosticTools._customDiagnostics) {
            DiagnosticTools._customDiagnostics =
              vscode.languages.createDiagnosticCollection('kenikool-forge');
          }

          const uri = vscode.Uri.file(filePath);

          // Map severity
          const severityMap: Record<string, vscode.DiagnosticSeverity> = {
            error: vscode.DiagnosticSeverity.Error,
            warning: vscode.DiagnosticSeverity.Warning,
            info: vscode.DiagnosticSeverity.Information,
            hint: vscode.DiagnosticSeverity.Hint,
          };

          const severity = severityMap[severityStr] || vscode.DiagnosticSeverity.Warning;

          // Create diagnostic
          const range = new vscode.Range(line, column, line, column + 1);
          const diagnostic = new vscode.Diagnostic(range, message, severity);
          if (code) {
            diagnostic.code = code;
          }
          diagnostic.source = 'Kenikool Forge';

          // Get existing diagnostics for this file
          const existingDiagnostics = DiagnosticTools._customDiagnostics.get(uri) || [];

          // Add new diagnostic
          DiagnosticTools._customDiagnostics.set(uri, [...existingDiagnostics, diagnostic]);

          return {
            success: true,
            data: {
              filePath,
              line: line + 1,
              column: column + 1,
              message,
              severity: severityStr,
              code,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to add custom diagnostic',
          };
        }
      },
    };
  }

  /**
   * Clear custom diagnostics tool - clears custom diagnostics
   */
  public static getClearCustomDiagnosticsTool(): ToolDefinition {
    return {
      name: 'clear_custom_diagnostics',
      description: 'Clear custom diagnostics for a file or all files',
      category: 'diagnostic',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file (omit to clear all)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;

          if (!DiagnosticTools._customDiagnostics) {
            return {
              success: true,
              data: {
                message: 'No custom diagnostics to clear',
              },
            };
          }

          if (filePath) {
            const uri = vscode.Uri.file(filePath);
            DiagnosticTools._customDiagnostics.delete(uri);
          } else {
            DiagnosticTools._customDiagnostics.clear();
          }

          return {
            success: true,
            data: {
              filePath: filePath || 'all',
              message: 'Custom diagnostics cleared',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to clear custom diagnostics',
          };
        }
      },
    };
  }

  /**
   * Get diagnostics tool - retrieves VS Code diagnostics
   */
  public static getGetDiagnosticsTool(): ToolDefinition {
    return {
      name: 'get_diagnostics',
      description: 'Get diagnostic information (errors, warnings) from VS Code',
      category: 'diagnostic',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: 'Get diagnostics for specific file (default: all files)',
          },
          severity: {
            type: 'string',
            description: 'Filter by severity (error, warning, info, hint)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as DiagnosticOptions;

          const diagnostics: DiagnosticInfo[] = [];

          // Get all diagnostics from VS Code
          const allDiagnostics = vscode.languages.getDiagnostics();

          for (const [uri, fileDiagnostics] of allDiagnostics) {
            // Filter by file path if specified
            if (options.filePath && !uri.fsPath.includes(options.filePath)) {
              continue;
            }

            for (const diagnostic of fileDiagnostics) {
              // Filter by severity if specified
              if (options.severity) {
                const severityMap: Record<string, vscode.DiagnosticSeverity> = {
                  error: vscode.DiagnosticSeverity.Error,
                  warning: vscode.DiagnosticSeverity.Warning,
                  info: vscode.DiagnosticSeverity.Information,
                  hint: vscode.DiagnosticSeverity.Hint,
                };

                if (diagnostic.severity !== severityMap[options.severity]) {
                  continue;
                }
              }

              const severityName = DiagnosticTools._getSeverityName(diagnostic.severity);

              diagnostics.push({
                filePath: uri.fsPath,
                line: diagnostic.range.start.line + 1,
                column: diagnostic.range.start.character + 1,
                severity: severityName,
                message: diagnostic.message,
                source: diagnostic.source,
                code: diagnostic.code as string | number | undefined,
              });
            }
          }

          return {
            success: true,
            data: {
              diagnostics,
              count: diagnostics.length,
              errorCount: diagnostics.filter(d => d.severity === 'error').length,
              warningCount: diagnostics.filter(d => d.severity === 'warning').length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get diagnostics',
          };
        }
      },
    };
  }

  /**
   * Get code actions tool - retrieves available code actions for diagnostics
   */
  public static getCodeActionsTool(): ToolDefinition {
    return {
      name: 'get_code_actions',
      description: 'Get available code actions (quick fixes) for a file location',
      category: 'diagnostic',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath', 'line', 'column'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file',
          },
          line: {
            type: 'number',
            description: 'Line number (1-indexed)',
          },
          column: {
            type: 'number',
            description: 'Column number (1-indexed)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1; // Convert to 0-indexed
          const column = (args.column as number) - 1; // Convert to 0-indexed

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Create range for the position
          const position = new vscode.Position(line, column);
          const range = new vscode.Range(position, position);

          // Get code actions
          const codeActions = await vscode.commands.executeCommand<vscode.CodeAction[]>(
            'vscode.executeCodeActionProvider',
            uri,
            range
          );

          const actions = codeActions?.map(action => ({
            title: action.title,
            kind: action.kind?.value,
            isPreferred: action.isPreferred,
          }));

          return {
            success: true,
            data: {
              actions: actions || [],
              count: actions?.length || 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get code actions',
          };
        }
      },
    };
  }

  /**
   * Apply code action tool - applies a code action (quick fix)
   */
  public static getApplyCodeActionTool(): ToolDefinition {
    return {
      name: 'apply_code_action',
      description: 'Apply a code action (quick fix) to a file',
      category: 'diagnostic',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['filePath', 'line', 'column', 'actionTitle'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file',
          },
          line: {
            type: 'number',
            description: 'Line number (1-indexed)',
          },
          column: {
            type: 'number',
            description: 'Column number (1-indexed)',
          },
          actionTitle: {
            type: 'string',
            description: 'Title of the code action to apply',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1;
          const column = (args.column as number) - 1;
          const actionTitle = args.actionTitle as string;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Create range for the position
          const position = new vscode.Position(line, column);
          const range = new vscode.Range(position, position);

          // Get code actions
          const codeActions = await vscode.commands.executeCommand<vscode.CodeAction[]>(
            'vscode.executeCodeActionProvider',
            uri,
            range
          );

          // Find the matching action
          const action = codeActions?.find(a => a.title === actionTitle);

          if (!action) {
            return {
              success: false,
              error: `Code action '${actionTitle}' not found`,
            };
          }

          // Apply the action
          if (action.edit) {
            await vscode.workspace.applyEdit(action.edit);
          }

          if (action.command) {
            await vscode.commands.executeCommand(
              action.command.command,
              ...(action.command.arguments || [])
            );
          }

          return {
            success: true,
            data: {
              applied: true,
              actionTitle,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to apply code action',
          };
        }
      },
    };
  }

  // Private helper methods

  private static _getSeverityName(
    severity: vscode.DiagnosticSeverity
  ): 'error' | 'warning' | 'info' | 'hint' {
    switch (severity) {
      case vscode.DiagnosticSeverity.Error:
        return 'error';
      case vscode.DiagnosticSeverity.Warning:
        return 'warning';
      case vscode.DiagnosticSeverity.Information:
        return 'info';
      case vscode.DiagnosticSeverity.Hint:
        return 'hint';
      default:
        return 'info';
    }
  }
}
