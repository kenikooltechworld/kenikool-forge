/**
 * Core type definitions for Kenikool Forge business logic layer
 */

import {
  CompletionChunk,
  CompletionRequest,
  ModelConnection,
  ModelId,
  ModelInfo,
  ModelStatus,
  ToolCategory,
  ToolDefinition,
  ToolExecutionLog,
  ToolExecutionRequest,
  ToolExecutionResult,
} from '../shared/types';

export interface ModelConfiguration {
  qwen3Coder: {
    id: 'qwen3-coder:480b-cloud';
    specialization: 'code-generation';
    contextWindow: 32768;
    maxTokens: 4096;
    temperature: 0.1;
    stopSequences: ['```', '\n\n\n'];
    systemPrompt: string;
  };
  gptOss20b: {
    id: 'gpt-oss:20b-cloud';
    specialization: 'quick-responses';
    contextWindow: 32768;
    maxTokens: 2048;
    temperature: 0.5;
    systemPrompt: string;
  };
  gptOss: {
    id: 'gpt-oss:120b-cloud';
    specialization: 'reasoning';
    contextWindow: 128000;
    maxTokens: 8192;
    temperature: 0.3;
    systemPrompt: string;
  };
}

export interface OllamaClient {
  connectToModel(modelId: ModelId): Promise<ModelConnection>;
  switchModel(modelId: ModelId): Promise<void>;
  streamCompletion(request: CompletionRequest): AsyncIterable<CompletionChunk>;
  streamCompletionWithTools(
    request: CompletionRequest,
    tools: Array<{
      type: 'function';
      function: { name: string; description: string; parameters: any };
    }>
  ): AsyncIterable<CompletionChunk>;
  getModelStatus(modelId: ModelId): ModelStatus;
  getAvailableModels(): Promise<ModelInfo[]>;
  checkModelHealth(modelId: ModelId): Promise<{
    isHealthy: boolean;
    responseTime: number;
    error?: string;
  }>;
  getModelLoadingProgress(modelId: ModelId): {
    progress: number;
    estimatedTime?: number;
  } | null;
}

export interface ToolSystem {
  registerTool(tool: ToolDefinition): void;
  unregisterTool(toolName: string): void;
  getTool(toolName: string): ToolDefinition | undefined;
  getAllTools(): ToolDefinition[];
  getToolsByCategory(category: ToolCategory): ToolDefinition[];
  executeTool(request: ToolExecutionRequest): Promise<ToolExecutionResult>;
  validatePermission(toolName: string, args: Record<string, unknown>): Promise<boolean>;
  requestUserConfirmation(toolName: string, args: Record<string, unknown>): Promise<boolean>;
  getExecutionLogs(limit?: number): ToolExecutionLog[];
}
