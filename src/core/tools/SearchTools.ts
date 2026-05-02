/**
 * Workspace search and navigation tools
 * Implements AC4: Workspace search and navigation functions
 */

import * as vscode from 'vscode';
import {
  FindReplaceOptions,
  ToolDefinition,
  ToolExecutionResult,
  WorkspaceSearchOptions,
  WorkspaceSearchResult,
} from '../../shared/types';

export class SearchTools {
  /**
   * Semantic search tool - performs intelligent semantic search
   */
  public static getSemanticSearchTool(): ToolDefinition {
    return {
      name: 'semantic_search',
      description: 'Perform semantic search to find conceptually related code',
      category: 'search',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            description: 'Natural language query describing what to find',
          },
          filePattern: {
            type: 'string',
            description: 'Glob pattern for files to include',
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of results (default: 20)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const query = args.query as string;
          const filePattern = (args.filePattern as string) || '**/*';
          const maxResults = (args.maxResults as number) || 20;

          // Use VS Code's workspace symbol search as semantic search
          const symbols = await vscode.commands.executeCommand<vscode.SymbolInformation[]>(
            'vscode.executeWorkspaceSymbolProvider',
            query
          );

          // Also search in comments and documentation
          const files = await vscode.workspace.findFiles(filePattern, '**/node_modules/**');
          const semanticResults: Array<{
            file: string;
            line: number;
            score: number;
            context: string;
            reason: string;
          }> = [];

          // Search for query terms in code and comments
          const queryTerms = query.toLowerCase().split(/\s+/);

          for (const file of files.slice(0, 50)) {
            // Limit file search
            try {
              const document = await vscode.workspace.openTextDocument(file);
              const text = document.getText();
              const lines = text.split('\n');

              for (let i = 0; i < lines.length; i++) {
                const line = lines[i].toLowerCase();
                let score = 0;
                const matchedTerms: string[] = [];

                // Calculate relevance score
                for (const term of queryTerms) {
                  if (line.includes(term)) {
                    score += 1;
                    matchedTerms.push(term);
                  }
                }

                // Boost score for comments and documentation
                if (line.trim().startsWith('//') || line.trim().startsWith('*')) {
                  score *= 1.5;
                }

                if (score > 0 && semanticResults.length < maxResults) {
                  semanticResults.push({
                    file: file.fsPath,
                    line: i + 1,
                    score,
                    context: lines[i].trim(),
                    reason: `Matched terms: ${matchedTerms.join(', ')}`,
                  });
                }
              }
            } catch (error) {
              // Skip files that can't be read
            }
          }

          // Sort by score
          semanticResults.sort((a, b) => b.score - a.score);

          // Combine with symbol results
          const symbolResults = symbols?.slice(0, maxResults / 2).map(symbol => ({
            file: symbol.location.uri.fsPath,
            line: symbol.location.range.start.line + 1,
            score: 10, // High score for exact symbol matches
            context: `${vscode.SymbolKind[symbol.kind]}: ${symbol.name}`,
            reason: 'Symbol match',
          }));

          const allResults = [...(symbolResults || []), ...semanticResults]
            .sort((a, b) => b.score - a.score)
            .slice(0, maxResults);

          return {
            success: true,
            data: {
              query,
              results: allResults,
              count: allResults.length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to perform semantic search',
          };
        }
      },
    };
  }

  /**
   * Get code completion tool - provides intelligent code completion suggestions
   */
  public static getCodeCompletionTool(): ToolDefinition {
    return {
      name: 'get_code_completion',
      description: 'Get intelligent code completion suggestions at a position',
      category: 'search',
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
          triggerCharacter: {
            type: 'string',
            description: 'Character that triggered completion (e.g., ".")',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1;
          const column = (args.column as number) - 1;
          const triggerCharacter = args.triggerCharacter as string;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Create position
          const position = new vscode.Position(line, column);

          // Get completion items
          const completions = await vscode.commands.executeCommand<vscode.CompletionList>(
            'vscode.executeCompletionItemProvider',
            uri,
            position,
            triggerCharacter
          );

          const suggestions = completions?.items.map(item => ({
            label: item.label,
            kind: vscode.CompletionItemKind[item.kind || 0],
            detail: item.detail,
            documentation: typeof item.documentation === 'string' ? item.documentation : '',
            insertText: typeof item.insertText === 'string' ? item.insertText : item.label,
            sortText: item.sortText,
          }));

          return {
            success: true,
            data: {
              filePath,
              position: { line: line + 1, column: column + 1 },
              suggestions: suggestions || [],
              count: suggestions?.length || 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get code completion',
          };
        }
      },
    };
  }

  /**
   * Search workspace tool - performs text search across workspace
   */
  public static getSearchWorkspaceTool(): ToolDefinition {
    return {
      name: 'search_workspace',
      description: 'Search for text across the entire workspace',
      category: 'search',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            description: 'The text to search for',
          },
          filePattern: {
            type: 'string',
            description: 'Glob pattern for files to include (e.g., "**/*.ts")',
          },
          excludePattern: {
            type: 'string',
            description: 'Glob pattern for files to exclude',
          },
          caseSensitive: {
            type: 'boolean',
            description: 'Whether the search should be case sensitive (default: false)',
          },
          isRegex: {
            type: 'boolean',
            description: 'Whether the query is a regular expression (default: false)',
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of results to return (default: 100)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as WorkspaceSearchOptions;
          const maxResults = options.maxResults || 100;

          // Use VS Code's findFiles and search APIs
          const includePattern = options.filePattern || '**/*';
          const excludePattern = options.excludePattern || '**/node_modules/**';

          const files = await vscode.workspace.findFiles(includePattern, excludePattern);

          const results: WorkspaceSearchResult[] = [];
          let resultCount = 0;

          for (const file of files) {
            if (resultCount >= maxResults) {
              break;
            }

            try {
              const document = await vscode.workspace.openTextDocument(file);
              const text = document.getText();
              const lines = text.split('\n');

              // Search in file
              for (let i = 0; i < lines.length; i++) {
                if (resultCount >= maxResults) {
                  break;
                }

                const line = lines[i];
                let match: RegExpMatchArray | null = null;

                if (options.isRegex) {
                  const flags = options.caseSensitive ? 'g' : 'gi';
                  const regex = new RegExp(options.query, flags);
                  match = line.match(regex);
                } else {
                  const searchText = options.caseSensitive ? line : line.toLowerCase();
                  const queryText = options.caseSensitive
                    ? options.query
                    : options.query.toLowerCase();

                  if (searchText.includes(queryText)) {
                    match = [queryText];
                  }
                }

                if (match) {
                  const column = line.indexOf(match[0]);
                  results.push({
                    filePath: file.fsPath,
                    line: i + 1,
                    column: column + 1,
                    match: match[0],
                    context: line.trim(),
                  });
                  resultCount++;
                }
              }
            } catch (error) {
              // Skip files that can't be read
              console.warn(`Failed to search file ${file.fsPath}:`, error);
            }
          }

          return {
            success: true,
            data: {
              results,
              count: results.length,
              truncated: resultCount >= maxResults,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to search workspace',
          };
        }
      },
    };
  }

  /**
   * Find and replace tool - performs find and replace across workspace
   */
  public static getFindReplaceTool(): ToolDefinition {
    return {
      name: 'find_replace',
      description: 'Find and replace text across the workspace',
      category: 'search',
      permissionLevel: 'destructive',
      parameters: {
        type: 'object',
        required: ['find', 'replace'],
        properties: {
          find: {
            type: 'string',
            description: 'The text to find',
          },
          replace: {
            type: 'string',
            description: 'The replacement text',
          },
          filePattern: {
            type: 'string',
            description: 'Glob pattern for files to include',
          },
          excludePattern: {
            type: 'string',
            description: 'Glob pattern for files to exclude',
          },
          caseSensitive: {
            type: 'boolean',
            description: 'Whether the search should be case sensitive (default: false)',
          },
          isRegex: {
            type: 'boolean',
            description: 'Whether the find pattern is a regular expression (default: false)',
          },
          dryRun: {
            type: 'boolean',
            description: 'Preview changes without applying them (default: false)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as FindReplaceOptions;
          const dryRun = options.dryRun || false;

          // Use VS Code's findFiles API
          const includePattern = options.filePattern || '**/*';
          const excludePattern = options.excludePattern || '**/node_modules/**';

          const files = await vscode.workspace.findFiles(includePattern, excludePattern);

          const changes: Array<{
            file: string;
            replacements: number;
            preview?: string;
          }> = [];

          for (const file of files) {
            try {
              const document = await vscode.workspace.openTextDocument(file);
              let text = document.getText();
              let replacementCount = 0;

              // Perform find and replace
              if (options.isRegex) {
                const flags = options.caseSensitive ? 'g' : 'gi';
                const regex = new RegExp(options.find, flags);
                const newText = text.replace(regex, match => {
                  replacementCount++;
                  return options.replace;
                });
                text = newText;
              } else {
                const searchText = options.caseSensitive ? text : text.toLowerCase();
                const findText = options.caseSensitive ? options.find : options.find.toLowerCase();

                let index = 0;
                while ((index = searchText.indexOf(findText, index)) !== -1) {
                  text =
                    text.substring(0, index) +
                    options.replace +
                    text.substring(index + options.find.length);
                  replacementCount++;
                  index += options.replace.length;
                }
              }

              if (replacementCount > 0) {
                changes.push({
                  file: file.fsPath,
                  replacements: replacementCount,
                  preview: dryRun ? text.substring(0, 500) : undefined,
                });

                // Apply changes if not dry run
                if (!dryRun) {
                  const edit = new vscode.WorkspaceEdit();
                  edit.replace(
                    file,
                    new vscode.Range(
                      document.lineAt(0).range.start,
                      document.lineAt(document.lineCount - 1).range.end
                    ),
                    text
                  );
                  await vscode.workspace.applyEdit(edit);
                }
              }
            } catch (error) {
              console.warn(`Failed to process file ${file.fsPath}:`, error);
            }
          }

          return {
            success: true,
            data: {
              changes,
              totalReplacements: changes.reduce((sum, c) => sum + c.replacements, 0),
              filesModified: changes.length,
              dryRun,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to perform find and replace',
          };
        }
      },
    };
  }

  /**
   * Find symbol tool - finds symbols in workspace
   */
  public static getFindSymbolTool(): ToolDefinition {
    return {
      name: 'find_symbol',
      description: 'Find symbols (functions, classes, variables) in the workspace',
      category: 'search',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            description: 'The symbol name to search for',
          },
          symbolType: {
            type: 'string',
            description: 'Type of symbol (function, class, variable, interface, type)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const query = args.query as string;

          // Use VS Code's workspace symbol provider
          const symbols = await vscode.commands.executeCommand<vscode.SymbolInformation[]>(
            'vscode.executeWorkspaceSymbolProvider',
            query
          );

          const results = symbols?.map(symbol => ({
            name: symbol.name,
            kind: vscode.SymbolKind[symbol.kind],
            location: {
              file: symbol.location.uri.fsPath,
              line: symbol.location.range.start.line + 1,
              column: symbol.location.range.start.character + 1,
            },
            containerName: symbol.containerName,
          }));

          return {
            success: true,
            data: {
              symbols: results || [],
              count: results?.length || 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to find symbols',
          };
        }
      },
    };
  }
}
