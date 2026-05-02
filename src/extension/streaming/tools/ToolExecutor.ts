/**
 * Tool Executor
 * Handles tool call execution and result tracking with intelligent error enrichment
 */

import * as path from 'path';
import { ToolSystem } from '../../../core/ToolSystem';
import { ToolCall } from '../../../shared/types';
import { ConversationTabSystem } from '../../ConversationTabSystem';

interface EnrichedErrorContext {
  success: false;
  error: string;
  errorCode?: string;
  suggestedActions: string[];
  availableTools: string[];
  context: Record<string, any>;
  transparentMessage?: string;
}

export class ToolExecutor {
  constructor(
    private _toolSystem: ToolSystem,
    private _tabSystem: ConversationTabSystem
  ) {}

  /**
   * Execute tool calls inline and update the assistant message's toolCalls array
   */
  public async executeToolCallsInline(
    toolCalls: any[],
    tabId: string,
    messageId: string,
    allToolCalls: ToolCall[],
    request: any,
    onTokenContent?: (content: string) => void
  ): Promise<{ hasErrors: boolean; errorSummary: string }> {
    let hasErrors = false;
    const errorMessages: string[] = [];

    for (let i = 0; i < toolCalls.length; i++) {
      const toolCall = toolCalls[i];

      if (!toolCall || !toolCall.function) {
        console.error('[ToolExecutor] Malformed tool call object:', toolCall);
        hasErrors = true;
        errorMessages.push(`Malformed tool call at index ${i}`);
        continue;
      }

      // Normalize tool name - remove namespace prefix if present
      let toolName = toolCall.function.name;
      if (toolName.includes('/')) {
        toolName = toolName.split('/').pop() || toolName;
        console.log(
          `[ToolExecutor] 🔧 Normalized tool name: ${toolCall.function.name} -> ${toolName}`
        );
      }

      // AGGRESSIVE VALIDATION: Check tool name format (reject hallucinations)
      const toolNameValidation = this.validateToolName(toolName);
      if (!toolNameValidation.isValid) {
        console.error(
          `[ToolExecutor] REJECTED invalid tool name: ${toolName} - ${toolNameValidation.reason}`
        );
        hasErrors = true;
        errorMessages.push(`${toolName}: ${toolNameValidation.reason}`);

        const errorContent = JSON.stringify({
          success: false,
          error: `CRITICAL ERROR: Invalid tool name "${toolName}". ${toolNameValidation.reason}`,
          availableTools: this.getAllAvailableToolNames(),
          message:
            'You MUST use ONLY the tools from the available tools list. NEVER invent or guess tool names.',
        });

        this._tabSystem.addMessage({
          role: 'tool',
          content: errorContent,
          tool_name: toolCall.function.name,
        });

        request.messages.push({
          role: 'tool',
          tool_name: toolCall.function.name,
          content: errorContent,
        } as any);

        if (onTokenContent) {
          onTokenContent(errorContent);
        }
        continue;
      }

      // AGGRESSIVE VALIDATION: Check if tool exists in registry
      const availableTools = this.getAllAvailableToolNames();
      if (!availableTools.includes(toolName)) {
        console.error(
          `[ToolExecutor] REJECTED non-existent tool: ${toolName} - Tool not found in registry`
        );
        hasErrors = true;
        const similarTools = this.findSimilarToolNames(toolName, availableTools);

        const errorMsg =
          similarTools.length > 0
            ? `Tool "${toolName}" does not exist. Did you mean: ${similarTools.join(', ')}?`
            : `Tool "${toolName}" does not exist.`;

        errorMessages.push(errorMsg);

        const errorContent = JSON.stringify({
          success: false,
          error: `CRITICAL ERROR: ${errorMsg}`,
          availableTools: availableTools,
          suggestedTools: similarTools,
          message:
            'You MUST ONLY use tools that exist in the available tools list. Review the list and use the correct tool name.',
        });

        this._tabSystem.addMessage({
          role: 'tool',
          content: errorContent,
          tool_name: toolCall.function.name,
        });

        request.messages.push({
          role: 'tool',
          tool_name: toolCall.function.name,
          content: errorContent,
        } as any);

        if (onTokenContent) {
          onTokenContent(errorContent);
        }
        continue;
      }

      let toolArgs: any = {};
      try {
        toolArgs = JSON.parse(toolCall.function.arguments);
      } catch (parseError) {
        console.error('[ToolExecutor] Failed to parse tool arguments:', parseError);
        hasErrors = true;
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error';
        errorMessages.push(`${toolName}: Invalid arguments (${errorMsg})`);

        // Save parsing error directly to conversation messages
        const errorContent = JSON.stringify({
          success: false,
          error: errorMsg,
        });

        this._tabSystem.addMessage({
          role: 'tool',
          content: errorContent,
          tool_name: toolCall.function.name,
        });

        request.messages.push({
          role: 'tool',
          tool_name: toolCall.function.name,
          content: errorContent,
        } as any);

        if (onTokenContent) {
          onTokenContent(errorContent);
        }
        continue;
      }

      // Create tool call object for inline display
      const inlineToolCall: ToolCall = {
        id: `tool-${Date.now()}-${i}`,
        name: toolName,
        status: 'running',
        parameters: toolArgs,
        startTime: Date.now(),
      };

      // Add to accumulated tool calls
      allToolCalls.push(inlineToolCall);

      try {
        // Update message with new tool call (running state)
        this._tabSystem.updateMessage(messageId, undefined, {
          toolCalls: [...allToolCalls],
        });

        // Execute the tool
        const result = await this._toolSystem.executeTool({
          toolName,
          arguments: toolArgs,
          conversationId: tabId,
        });

        // Check if we should enrich the error with recovery context
        let finalResult = result;
        if (this.shouldEnrichError(result, toolName)) {
          const enrichedError = this.enrichError(result, toolName, toolArgs);

          // Merge enriched context into the result (keeping original structure)
          finalResult = {
            ...result,
            error: enrichedError.error,
            metadata: {
              ...result.metadata,
              errorCode: enrichedError.errorCode,
              suggestedActions: enrichedError.suggestedActions,
              availableTools: enrichedError.availableTools,
              enrichedContext: enrichedError.context,
              transparentMessage: enrichedError.transparentMessage,
            },
          };

          // If there's a transparent message, add it to help AI communicate progress
          if (enrichedError.transparentMessage) {
            console.log(
              `[ToolExecutor] 💡 Transparent message: ${enrichedError.transparentMessage}`
            );
          }
        }

        // Check if tool execution failed
        if (finalResult.success === false) {
          hasErrors = true;
          const errorMsg = finalResult.error || 'Unknown error';
          errorMessages.push(`${toolName}: ${errorMsg}`);
        }

        // Update tool call with result
        inlineToolCall.status = finalResult.success === false ? 'error' : 'success';
        inlineToolCall.endTime = Date.now();
        inlineToolCall.result = finalResult.data || finalResult;
        if (finalResult.success === false && finalResult.error) {
          inlineToolCall.error = finalResult.error;
        }

        // Update message with completed tool call
        this._tabSystem.updateMessage(messageId, undefined, {
          toolCalls: [...allToolCalls],
        });

        // Save tool result to conversation
        const resultString =
          typeof finalResult === 'string' ? finalResult : JSON.stringify(finalResult);

        this._tabSystem.addMessage({
          role: 'tool',
          content: resultString,
          tool_name: toolName,
        });

        // Add tool result to request
        request.messages.push({
          role: 'tool',
          tool_name: toolName,
          content: resultString,
        } as any);

        // Notify callback for token tracking
        if (onTokenContent) {
          onTokenContent(resultString);
        }
      } catch (error) {
        console.error('[ToolExecutor] Tool execution failed:', error);

        hasErrors = true;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        errorMessages.push(`${toolName}: ${errorMessage}`);

        // Update tool call with error
        inlineToolCall.status = 'error';
        inlineToolCall.error = errorMessage;
        inlineToolCall.endTime = Date.now();

        // Update message with error state
        this._tabSystem.updateMessage(messageId, undefined, {
          toolCalls: [...allToolCalls],
        });

        // Save error to conversation
        const errorContent = JSON.stringify({
          success: false,
          error: errorMessage,
        });

        this._tabSystem.addMessage({
          role: 'tool',
          content: errorContent,
          tool_name: toolCall.function.name,
        });

        request.messages.push({
          role: 'tool',
          tool_name: toolCall.function.name,
          content: errorContent,
        } as any);

        // Notify callback for token tracking
        if (onTokenContent) {
          onTokenContent(errorContent);
        }
      }
    }

    return {
      hasErrors,
      errorSummary: errorMessages.join('\n'),
    };
  }

  /**
   * Enrich error with actionable context and suggested recovery actions
   * This helps the AI understand what went wrong and what tools it can use to recover
   */
  private enrichError(
    error: any,
    toolName: string,
    params: any,
    workspaceRoot?: string
  ): EnrichedErrorContext {
    const errorMessage = error?.message || error?.error || 'Unknown error';
    const errorCode = error?.code || error?.errorCode;

    // FILE NOT FOUND ERRORS (ENOENT)
    if (
      (errorCode === 'ENOENT' ||
        errorMessage.includes('ENOENT') ||
        errorMessage.includes('not found')) &&
      (toolName === 'readFile' || toolName === 'readMultipleFiles')
    ) {
      const fileName = params.path ? path.basename(params.path) : 'unknown';
      return {
        success: false,
        error: `File not found: ${params.path || 'unknown path'}`,
        errorCode: 'ENOENT',
        suggestedActions: [
          `Use fileSearch("${fileName}") to locate the file by name across the workspace`,
          `Use grepSearch to search for content if you know what's inside the file`,
          `Use listDirectory to explore the workspace structure and find the file`,
          `Check the workspace file tree provided in your context for file locations`,
        ],
        availableTools: ['fileSearch', 'grepSearch', 'listDirectory', 'listAllWorkspaceFiles'],
        context: {
          attemptedPath: params.path,
          fileName: fileName,
          workspaceRoot: workspaceRoot || 'unknown',
          toolName: toolName,
        },
        transparentMessage: `Looking for ${fileName}...`,
      };
    }

    // DIRECTORY NOT FOUND ERRORS
    if (
      (errorCode === 'ENOENT' || errorMessage.includes('not found')) &&
      toolName === 'listDirectory'
    ) {
      const dirName = params.path ? path.basename(params.path) : 'unknown';
      const parentPath = params.path ? path.dirname(params.path) : '.';
      return {
        success: false,
        error: `Directory not found: ${params.path || 'unknown path'}`,
        errorCode: 'ENOENT',
        suggestedActions: [
          `Use listDirectory("${parentPath}") to explore the parent directory`,
          `Use fileSearch("${dirName}") to find similar directory names`,
          `Use listAllWorkspaceFiles() to see the complete workspace structure`,
          `Check the workspace file tree in your context`,
        ],
        availableTools: ['listDirectory', 'fileSearch', 'listAllWorkspaceFiles'],
        context: {
          attemptedPath: params.path,
          parentPath: parentPath,
          dirName: dirName,
          toolName: toolName,
        },
        transparentMessage: `Searching for directory ${dirName}...`,
      };
    }

    // SEARCH RETURNED NO RESULTS
    if (
      toolName === 'fileSearch' &&
      (errorMessage.includes('No files found') ||
        errorMessage.includes('no results') ||
        error?.results?.length === 0)
    ) {
      const searchQuery = params.query || params.pattern || 'unknown';
      return {
        success: false,
        error: `No files found matching: ${searchQuery}`,
        errorCode: 'NO_RESULTS',
        suggestedActions: [
          `Try a broader search query with fewer characters`,
          `Use grepSearch to search file contents instead of filenames`,
          `Use listDirectory to explore common locations (src/, lib/, components/)`,
          `The file might not exist - consider asking the user or creating it`,
        ],
        availableTools: ['fileSearch', 'grepSearch', 'listDirectory', 'listAllWorkspaceFiles'],
        context: {
          searchQuery: searchQuery,
          searchedLocations: 'entire workspace',
          toolName: toolName,
        },
        transparentMessage: `No matches found for "${searchQuery}", trying alternative search methods...`,
      };
    }

    // GREP SEARCH NO RESULTS
    if (
      toolName === 'grepSearch' &&
      (errorMessage.includes('No matches') ||
        errorMessage.includes('no results') ||
        error?.matches?.length === 0)
    ) {
      const pattern = params.pattern || params.query || 'unknown';
      return {
        success: false,
        error: `No content matches found for pattern: ${pattern}`,
        errorCode: 'NO_RESULTS',
        suggestedActions: [
          `Try a simpler or broader search pattern`,
          `Use fileSearch to search by filename instead of content`,
          `Use listDirectory to explore the workspace structure`,
          `The content might not exist - consider alternative approaches`,
        ],
        availableTools: ['grepSearch', 'fileSearch', 'listDirectory'],
        context: {
          searchPattern: pattern,
          toolName: toolName,
        },
        transparentMessage: `No content matches found, trying alternative search...`,
      };
    }

    // PERMISSION DENIED ERRORS
    if (errorCode === 'EACCES' || errorMessage.includes('Permission denied')) {
      return {
        success: false,
        error: `Permission denied: ${errorMessage}`,
        errorCode: 'EACCES',
        suggestedActions: [
          `This file or directory requires elevated permissions`,
          `Try accessing a different file or directory`,
          `Ask the user for guidance on permission issues`,
        ],
        availableTools: [],
        context: {
          attemptedPath: params.path,
          toolName: toolName,
        },
        transparentMessage: `Permission denied for ${params.path}`,
      };
    }

    // TOOL NOT FOUND ERRORS
    if (errorMessage.includes('not found') && errorMessage.includes('Tool')) {
      const availableTools = this.getAllAvailableToolNames();
      const similarTools = this.findSimilarToolNames(toolName, availableTools);

      return {
        success: false,
        error: `Tool '${toolName}' not found`,
        errorCode: 'TOOL_NOT_FOUND',
        suggestedActions:
          similarTools.length > 0
            ? [
                `Did you mean: ${similarTools.join(', ')}?`,
                `Available tools: ${availableTools.slice(0, 10).join(', ')}`,
              ]
            : [`Available tools: ${availableTools.slice(0, 10).join(', ')}`],
        availableTools: availableTools,
        context: {
          attemptedTool: toolName,
          similarTools: similarTools,
          toolName: toolName,
        },
      };
    }

    // GENERIC ERROR FALLBACK
    return {
      success: false,
      error: errorMessage,
      errorCode: errorCode || 'UNKNOWN',
      suggestedActions: [
        `Analyze the error message: "${errorMessage}"`,
        `Try an alternative approach to accomplish the same goal`,
        `Use available discovery tools: fileSearch, grepSearch, listDirectory`,
      ],
      availableTools: this.getAllAvailableToolNames(),
      context: {
        toolName: toolName,
        params: params,
        originalError: errorMessage,
      },
    };
  }

  /**
   * Get all available tool names from the tool system
   */
  private getAllAvailableToolNames(): string[] {
    try {
      const allTools = this._toolSystem.getAllTools();
      return allTools.map(tool => tool.name);
    } catch (error) {
      // Fallback to common tools if we can't get the full list
      return [
        'readFile',
        'fileSearch',
        'grepSearch',
        'listDirectory',
        'listAllWorkspaceFiles',
        'fsWrite',
        'strReplace',
        'execute_command',
      ];
    }
  }

  /**
   * Find similar tool names for suggestions
   */
  private findSimilarToolNames(toolName: string, availableTools: string[]): string[] {
    const lowerToolName = toolName.toLowerCase();
    return availableTools
      .filter(
        t => t.toLowerCase().includes(lowerToolName) || lowerToolName.includes(t.toLowerCase())
      )
      .slice(0, 3);
  }

  /**
   * Check if an error should be enriched with recovery context
   */
  private shouldEnrichError(result: any, toolName: string): boolean {
    // Enrich if the tool failed
    if (result.success === false) {
      return true;
    }

    // Enrich if it's a file/search tool that returned empty results
    if (
      (toolName === 'fileSearch' || toolName === 'grepSearch') &&
      (result.data?.length === 0 || result.results?.length === 0)
    ) {
      return true;
    }

    return false;
  }

  /**
   * Validate tool name format (reject hallucinations and malformed names)
   */
  private validateToolName(toolName: string): { isValid: boolean; reason?: string } {
    // Check for empty or whitespace-only names
    if (!toolName || toolName.trim().length === 0) {
      return {
        isValid: false,
        reason: 'Tool name cannot be empty',
      };
    }

    // Check for special characters that indicate hallucination
    const invalidChars = ['<', '>', '|', '{', '}', '[', ']', '(', ')', ' ', '\n', '\t'];
    for (const char of invalidChars) {
      if (toolName.includes(char)) {
        return {
          isValid: false,
          reason: `Tool name contains invalid character "${char}". Tool names must be alphanumeric with underscores or hyphens only.`,
        };
      }
    }

    // Check for valid tool name pattern (alphanumeric, underscore, hyphen only)
    const validPattern = /^[a-zA-Z0-9_-]+$/;
    if (!validPattern.test(toolName)) {
      return {
        isValid: false,
        reason:
          'Tool name contains invalid characters. Tool names must contain only letters, numbers, underscores, and hyphens.',
      };
    }

    // Check for suspiciously long names (likely hallucination)
    if (toolName.length > 50) {
      return {
        isValid: false,
        reason: `Tool name is too long (${toolName.length} characters). Maximum length is 50 characters.`,
      };
    }

    return { isValid: true };
  }
}
