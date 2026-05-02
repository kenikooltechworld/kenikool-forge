/**
 * ToolRegistry - Initializes and registers all available tools
 */

import { ToolSystem } from './ToolSystem';
import {
  CodeAnalysisTools,
  DiagnosticTools,
  FileTools,
  GitTools,
  SearchTools,
  SpecTools,
  TerminalTools,
} from './tools';

export class ToolRegistry {
  /**
   * Register all available tools with the ToolSystem
   * Tools are organized by functional category, not by phase
   */
  public static registerAllTools(toolSystem: ToolSystem): void {
    console.log('Registering all tools...');

    // File Operations Tools - Complete file and folder operations
    this._registerFileTools(toolSystem);

    // Code Analysis Tools - AST parsing, dependency analysis, symbol search
    this._registerCodeAnalysisTools(toolSystem);

    // Terminal Tools - Command execution and terminal interaction
    this._registerTerminalTools(toolSystem);

    // Search Tools - Semantic search, code completion, workspace search
    this._registerSearchTools(toolSystem);

    // Git Tools - Version control operations
    this._registerGitTools(toolSystem);

    // Diagnostic Tools - Code diagnostics and actions
    this._registerDiagnosticTools(toolSystem);

    // Spec Tools - Spec-driven development workflow
    this._registerSpecTools(toolSystem);

    console.log(`Registered ${toolSystem.getAllTools().length} tools`);
  }

  /**
   * Register File Operations Tools
   * These tools handle all file and folder operations
   */
  private static _registerFileTools(toolSystem: ToolSystem): void {
    // Use getTools() method which returns all file tools without duplicates
    FileTools.getTools().forEach(tool => {
      toolSystem.registerTool(tool);
    });
  }

  /**
   * Register Code Analysis Tools
   * These tools analyze code structure, dependencies, and metrics
   */
  private static _registerCodeAnalysisTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(CodeAnalysisTools.getParseASTTool());
    toolSystem.registerTool(CodeAnalysisTools.getAnalyzeDependenciesTool());
    toolSystem.registerTool(CodeAnalysisTools.getDocumentSymbolsTool());
    toolSystem.registerTool(CodeAnalysisTools.getFindReferencesTool());
    toolSystem.registerTool(CodeAnalysisTools.getDefinitionTool());
    toolSystem.registerTool(CodeAnalysisTools.getCodeMetricsTool());
    toolSystem.registerTool(CodeAnalysisTools.getFormatDocumentTool());
  }

  /**
   * Register Terminal Tools
   * These tools execute commands and interact with the terminal
   */
  private static _registerTerminalTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(TerminalTools.getExecuteInteractiveCommandTool());
    toolSystem.registerTool(TerminalTools.getSendTerminalInputTool());
    toolSystem.registerTool(TerminalTools.getExecuteCommandTool());
    toolSystem.registerTool(TerminalTools.getCommandHistoryTool());
    toolSystem.registerTool(TerminalTools.getExecTool()); // Alias for execute_command
  }

  /**
   * Register Search Tools
   * These tools search code and workspace content
   */
  private static _registerSearchTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(SearchTools.getSemanticSearchTool());
    toolSystem.registerTool(SearchTools.getCodeCompletionTool());
    toolSystem.registerTool(SearchTools.getSearchWorkspaceTool());
    toolSystem.registerTool(SearchTools.getFindReplaceTool());
    toolSystem.registerTool(SearchTools.getFindSymbolTool());
  }

  /**
   * Register Git Tools
   * These tools handle version control operations
   */
  private static _registerGitTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(GitTools.getGitStatusTool());
    toolSystem.registerTool(GitTools.getGitDiffTool());
    toolSystem.registerTool(GitTools.getGitCommitTool());
    toolSystem.registerTool(GitTools.getGitBranchTool());
    toolSystem.registerTool(GitTools.getGitLogTool());
    toolSystem.registerTool(GitTools.getDetectMergeConflictsTool());
    toolSystem.registerTool(GitTools.getResolveMergeConflictTool());
    toolSystem.registerTool(GitTools.getGitWorkflowTool());
  }

  /**
   * Register Diagnostic Tools
   * These tools provide code diagnostics and quick fixes
   */
  private static _registerDiagnosticTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(DiagnosticTools.getCreateDiagnosticProviderTool());
    toolSystem.registerTool(DiagnosticTools.getAddCustomDiagnosticTool());
    toolSystem.registerTool(DiagnosticTools.getClearCustomDiagnosticsTool());
    toolSystem.registerTool(DiagnosticTools.getGetDiagnosticsTool());
    toolSystem.registerTool(DiagnosticTools.getCodeActionsTool());
    toolSystem.registerTool(DiagnosticTools.getApplyCodeActionTool());
  }

  /**
   * Register Spec Tools
   * These tools manage spec-driven development workflows
   */
  private static _registerSpecTools(toolSystem: ToolSystem): void {
    toolSystem.registerTool(SpecTools.getCreateSpecTool());
    toolSystem.registerTool(SpecTools.getListSpecsTool());
    toolSystem.registerTool(SpecTools.getReadSpecDocumentTool());
    toolSystem.registerTool(SpecTools.getUpdateSpecDocumentTool());
  }

  /**
   * Get tool definitions in Ollama format for AI model
   */
  public static getToolDefinitionsForOllama(toolSystem: ToolSystem): Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: any;
    };
  }> {
    const tools = toolSystem.getAllTools();

    return tools.map(tool => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }
}
