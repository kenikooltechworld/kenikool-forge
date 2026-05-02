/**
 * Code analysis tools
 * Implements AC2: Code analysis and AST parsing functions
 */

import * as vscode from 'vscode';
import { CodeMetricsOptions, ToolDefinition, ToolExecutionResult } from '../../shared/types';

// Optional TypeScript import - gracefully handle if not available
let ts: typeof import('typescript') | null = null;
try {
  ts = require('typescript');
} catch (error) {
  console.warn(
    'TypeScript module not available. AST parsing will use VS Code symbol provider fallback.'
  );
}

export class CodeAnalysisTools {
  /**
   * Parse AST tool - parses source code into Abstract Syntax Tree
   */
  public static getParseASTTool(): ToolDefinition {
    return {
      name: 'parse_ast',
      description: 'Parse source code into Abstract Syntax Tree for analysis',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file to parse',
          },
          language: {
            type: 'string',
            description: 'Programming language (auto-detected if not specified)',
          },
          includeComments: {
            type: 'boolean',
            description: 'Include comments in AST (default: false)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const includeComments = args.includeComments as boolean;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);
          const sourceCode = document.getText();
          const language = args.language || document.languageId;

          let ast: any;
          let nodes: any[] = [];

          // Parse based on language
          if ((language === 'typescript' || language === 'javascript') && ts) {
            // Use TypeScript compiler API if available
            const sourceFile = ts.createSourceFile(
              filePath,
              sourceCode,
              ts.ScriptTarget.Latest,
              true
            );

            // Extract nodes
            const visit = (node: any) => {
              nodes.push({
                kind: ts.SyntaxKind[node.kind],
                start: node.getStart(),
                end: node.getEnd(),
                text: node.getText(sourceFile).substring(0, 100), // Truncate for readability
              });
              ts.forEachChild(node, visit);
            };

            visit(sourceFile);
            ast = {
              type: 'SourceFile',
              fileName: sourceFile.fileName,
              nodeCount: nodes.length,
            };
          } else {
            // For other languages or when TypeScript is not available, use VS Code's symbol provider as fallback
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
              'vscode.executeDocumentSymbolProvider',
              uri
            );

            nodes = CodeAnalysisTools._symbolsToNodes(symbols || []);
            ast = {
              type: 'SymbolTree',
              language,
              nodeCount: nodes.length,
            };
          }

          return {
            success: true,
            data: {
              filePath,
              language,
              ast,
              nodes: nodes.slice(0, 100), // Limit to first 100 nodes
              totalNodes: nodes.length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to parse AST',
          };
        }
      },
    };
  }

  /**
   * Analyze dependencies tool - analyzes imports and dependencies
   */
  public static getAnalyzeDependenciesTool(): ToolDefinition {
    return {
      name: 'analyze_dependencies',
      description: 'Analyze file dependencies, imports, and module relationships',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file to analyze',
          },
          includeTransitive: {
            type: 'boolean',
            description: 'Include transitive dependencies (default: false)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const includeTransitive = args.includeTransitive as boolean;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);
          const sourceCode = document.getText();

          const dependencies: Array<{
            type: 'import' | 'require' | 'export';
            module: string;
            specifiers: string[];
            line: number;
          }> = [];

          // Parse imports/requires/exports
          const lines = sourceCode.split('\n');
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            // ES6 imports
            const importMatch = line.match(
              /import\s+(?:{([^}]+)}|(\w+))\s+from\s+['"]([^'"]+)['"]/
            );
            if (importMatch) {
              const specifiers = importMatch[1]
                ? importMatch[1].split(',').map(s => s.trim())
                : [importMatch[2]];
              dependencies.push({
                type: 'import',
                module: importMatch[3],
                specifiers,
                line: i + 1,
              });
            }

            // CommonJS require
            const requireMatch = line.match(
              /(?:const|let|var)\s+(?:{([^}]+)}|(\w+))\s*=\s*require\(['"]([^'"]+)['"]\)/
            );
            if (requireMatch) {
              const specifiers = requireMatch[1]
                ? requireMatch[1].split(',').map(s => s.trim())
                : [requireMatch[2]];
              dependencies.push({
                type: 'require',
                module: requireMatch[3],
                specifiers,
                line: i + 1,
              });
            }

            // ES6 exports
            const exportMatch = line.match(/export\s+(?:{([^}]+)}|(?:default\s+)?(\w+))/);
            if (exportMatch) {
              const specifiers = exportMatch[1]
                ? exportMatch[1].split(',').map(s => s.trim())
                : [exportMatch[2]];
              dependencies.push({
                type: 'export',
                module: filePath,
                specifiers,
                line: i + 1,
              });
            }
          }

          // Categorize dependencies
          const internal = dependencies.filter(d => d.module.startsWith('.'));
          const external = dependencies.filter(d => !d.module.startsWith('.'));
          const circular: string[] = [];

          // Check for circular dependencies
          if (includeTransitive) {
            // Build dependency map for circular detection
            const depMap = new Map<string, Set<string>>();
            depMap.set(filePath, new Set(internal.map(d => d.module)));

            // Detect circular dependencies using depth-first search
            const visited = new Set<string>();
            const recursionStack = new Set<string>();

            const detectCycle = (currentFile: string): boolean => {
              visited.add(currentFile);
              recursionStack.add(currentFile);

              const deps = depMap.get(currentFile);
              if (deps) {
                for (const dep of deps) {
                  if (!visited.has(dep)) {
                    if (detectCycle(dep)) {
                      circular.push(`${currentFile} -> ${dep}`);
                      return true;
                    }
                  } else if (recursionStack.has(dep)) {
                    circular.push(`${currentFile} -> ${dep}`);
                    return true;
                  }
                }
              }

              recursionStack.delete(currentFile);
              return false;
            };

            detectCycle(filePath);
          }

          return {
            success: true,
            data: {
              filePath,
              dependencies,
              summary: {
                total: dependencies.length,
                internal: internal.length,
                external: external.length,
                circular: circular.length,
              },
              internal,
              external,
              circular,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to analyze dependencies',
          };
        }
      },
    };
  }

  /**
   * Get document symbols tool - extracts symbols from a file
   */
  public static getDocumentSymbolsTool(): ToolDefinition {
    return {
      name: 'get_document_symbols',
      description: 'Extract symbols (functions, classes, variables) from a file',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file to analyze',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Get document symbols using VS Code's language server
          const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
            'vscode.executeDocumentSymbolProvider',
            uri
          );

          const extractedSymbols = CodeAnalysisTools._extractSymbols(symbols || []);

          return {
            success: true,
            data: {
              filePath,
              symbols: extractedSymbols,
              count: extractedSymbols.length,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get document symbols',
          };
        }
      },
    };
  }

  /**
   * Find references tool - finds all references to a symbol
   */
  public static getFindReferencesTool(): ToolDefinition {
    return {
      name: 'find_references',
      description: 'Find all references to a symbol in the workspace',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath', 'line', 'column'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file containing the symbol',
          },
          line: {
            type: 'number',
            description: 'Line number of the symbol (1-indexed)',
          },
          column: {
            type: 'number',
            description: 'Column number of the symbol (1-indexed)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1;
          const column = (args.column as number) - 1;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Create position
          const position = new vscode.Position(line, column);

          // Find references
          const locations = await vscode.commands.executeCommand<vscode.Location[]>(
            'vscode.executeReferenceProvider',
            uri,
            position
          );

          const references = locations?.map(loc => ({
            file: loc.uri.fsPath,
            line: loc.range.start.line + 1,
            column: loc.range.start.character + 1,
          }));

          return {
            success: true,
            data: {
              references: references || [],
              count: references?.length || 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to find references',
          };
        }
      },
    };
  }

  /**
   * Get definition tool - finds the definition of a symbol
   */
  public static getDefinitionTool(): ToolDefinition {
    return {
      name: 'get_definition',
      description: 'Get the definition location of a symbol',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath', 'line', 'column'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file containing the symbol',
          },
          line: {
            type: 'number',
            description: 'Line number of the symbol (1-indexed)',
          },
          column: {
            type: 'number',
            description: 'Column number of the symbol (1-indexed)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;
          const line = (args.line as number) - 1;
          const column = (args.column as number) - 1;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          await vscode.workspace.openTextDocument(uri);

          // Create position
          const position = new vscode.Position(line, column);

          // Get definition
          const locations = await vscode.commands.executeCommand<vscode.Location[]>(
            'vscode.executeDefinitionProvider',
            uri,
            position
          );

          const definitions = locations?.map(loc => ({
            file: loc.uri.fsPath,
            line: loc.range.start.line + 1,
            column: loc.range.start.character + 1,
          }));

          return {
            success: true,
            data: {
              definitions: definitions || [],
              count: definitions?.length || 0,
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to get definition',
          };
        }
      },
    };
  }

  /**
   * Get code metrics tool - calculates code complexity and metrics
   */
  public static getCodeMetricsTool(): ToolDefinition {
    return {
      name: 'get_code_metrics',
      description: 'Calculate code metrics (lines, complexity) for a file',
      category: 'code-analysis',
      permissionLevel: 'safe',
      parameters: {
        type: 'object',
        required: ['filePath'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file to analyze',
          },
          metrics: {
            type: 'array',
            description: 'Metrics to calculate (complexity, lines, maintainability)',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const options = args as unknown as CodeMetricsOptions;

          // Open the document
          const uri = vscode.Uri.file(options.filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          const text = document.getText();
          const lines = text.split('\n');

          // Calculate basic metrics
          const totalLines = lines.length;
          const codeLines = lines.filter(
            line => line.trim() && !line.trim().startsWith('//')
          ).length;
          const commentLines = lines.filter(line => line.trim().startsWith('//')).length;
          const blankLines = lines.filter(line => !line.trim()).length;

          // Simple complexity estimation (count control flow statements)
          const complexityKeywords = ['if', 'else', 'for', 'while', 'switch', 'case', 'catch', '?'];
          let complexity = 1; // Base complexity

          for (const line of lines) {
            for (const keyword of complexityKeywords) {
              const regex = new RegExp(`\\b${keyword}\\b`, 'g');
              const matches = line.match(regex);
              if (matches) {
                complexity += matches.length;
              }
            }
          }

          return {
            success: true,
            data: {
              filePath: options.filePath,
              metrics: {
                totalLines,
                codeLines,
                commentLines,
                blankLines,
                cyclomaticComplexity: complexity,
                maintainabilityIndex: Math.max(0, 100 - complexity * 2), // Simple estimation
              },
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to calculate code metrics',
          };
        }
      },
    };
  }

  /**
   * Format document tool - formats code using VS Code formatters
   */
  public static getFormatDocumentTool(): ToolDefinition {
    return {
      name: 'format_document',
      description: 'Format a document using the configured formatter',
      category: 'code-analysis',
      permissionLevel: 'moderate',
      parameters: {
        type: 'object',
        required: ['filePath'],
        properties: {
          filePath: {
            type: 'string',
            description: 'Path to the file to format',
          },
        },
      },
      handler: async (args: Record<string, unknown>): Promise<ToolExecutionResult> => {
        try {
          const filePath = args.filePath as string;

          // Open the document
          const uri = vscode.Uri.file(filePath);
          const document = await vscode.workspace.openTextDocument(uri);

          // Format the document
          const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
            'vscode.executeFormatDocumentProvider',
            uri,
            { tabSize: 2, insertSpaces: true }
          );

          if (edits && edits.length > 0) {
            const workspaceEdit = new vscode.WorkspaceEdit();
            for (const edit of edits) {
              workspaceEdit.replace(uri, edit.range, edit.newText);
            }
            await vscode.workspace.applyEdit(workspaceEdit);

            return {
              success: true,
              data: {
                filePath,
                formatted: true,
                editsApplied: edits.length,
              },
            };
          }

          return {
            success: true,
            data: {
              filePath,
              formatted: false,
              message: 'No formatting changes needed',
            },
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to format document',
          };
        }
      },
    };
  }

  // Private helper methods

  private static _extractSymbols(
    symbols: vscode.DocumentSymbol[],
    parentName?: string
  ): Array<{
    name: string;
    kind: string;
    line: number;
    column: number;
    parent?: string;
  }> {
    const result: Array<{
      name: string;
      kind: string;
      line: number;
      column: number;
      parent?: string;
    }> = [];

    for (const symbol of symbols) {
      result.push({
        name: symbol.name,
        kind: vscode.SymbolKind[symbol.kind],
        line: symbol.range.start.line + 1,
        column: symbol.range.start.character + 1,
        parent: parentName,
      });

      // Recursively extract child symbols
      if (symbol.children && symbol.children.length > 0) {
        const childSymbols = CodeAnalysisTools._extractSymbols(symbol.children, symbol.name);
        result.push(...childSymbols);
      }
    }

    return result;
  }

  private static _symbolsToNodes(symbols: vscode.DocumentSymbol[]): any[] {
    const nodes: any[] = [];

    const visit = (symbol: vscode.DocumentSymbol, parent?: string) => {
      nodes.push({
        kind: vscode.SymbolKind[symbol.kind],
        name: symbol.name,
        start: symbol.range.start.line,
        end: symbol.range.end.line,
        parent,
      });

      if (symbol.children) {
        symbol.children.forEach(child => visit(child, symbol.name));
      }
    };

    symbols.forEach(symbol => visit(symbol));
    return nodes;
  }
}
