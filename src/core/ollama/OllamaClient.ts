/**
 * OllamaClient - Main orchestrator for Ollama model interactions
 * Delegates to specialized components for connection, streaming, and platform management
 */

import { ConfigurationManager } from '../../extension/ConfigurationManager';
import {
  CompletionChunk,
  CompletionRequest,
  ModelConnection,
  ModelId,
  ModelInfo,
  ModelStatus,
} from '../../shared/types';
import { OllamaClient as IOllamaClient, ModelConfiguration } from '../types';
import { ModelConnectionManager } from './connection/ModelConnectionManager';
import { AVAILABLE_MODELS } from './models/ModelRegistry';
import { PlatformDetector } from './models/PlatformDetector';
import { getDefaultModelConfiguration } from './prompts/SystemPrompts';
import { CompletionStreamer } from './streaming/CompletionStreamer';

export class OllamaClient implements IOllamaClient {
  private _connectionManager: ModelConnectionManager;
  private _completionStreamer: CompletionStreamer;
  private _configurationManager: ConfigurationManager;
  private _modelConfig: ModelConfiguration;
  private _workspaceRoot: string | null = null;

  public readonly onConnectionStatusChanged;

  constructor(configurationManager: ConfigurationManager) {
    this._configurationManager = configurationManager;
    // Initialize with default config (will be updated when workspace root is set)
    const platform = PlatformDetector.detectPlatform();
    const platformName = PlatformDetector.getPlatformName(platform);
    this._modelConfig = getDefaultModelConfiguration(null, platformName);
    this._connectionManager = new ModelConnectionManager(configurationManager);
    this._completionStreamer = new CompletionStreamer(
      configurationManager,
      this._connectionManager,
      this._modelConfig
    );
    this.onConnectionStatusChanged = this._connectionManager.onConnectionStatusChanged;
  }

  /**
   * Checks if the client has been initialized
   */
  private validateInitialization(): void {
    if (this._workspaceRoot === null) {
      throw new Error(
        '[OllamaClient] Client not initialized. setWorkspaceRoot must be called before operating.'
      );
    }
  }

  /**
   * Set the workspace root - called by ExtensionManager during activation
   */
  public setWorkspaceRoot(root: string): void {
    this._workspaceRoot = root;
    const platform = PlatformDetector.detectPlatform();
    const platformName = PlatformDetector.getPlatformName(platform);

    // Update the model config - recreate it with new configuration
    this._modelConfig = getDefaultModelConfiguration(root, platformName);

    // Update the completion streamer with the new config
    this._completionStreamer = new CompletionStreamer(
      this._configurationManager,
      this._connectionManager,
      this._modelConfig
    );

    console.log(`[OllamaClient] Workspace root set to: ${root}`);
    console.log(`[OllamaClient] Model config updated with system prompts`);
  }

  /**
   * Get the workspace root
   */
  public getWorkspaceRoot(): string | null {
    return this._workspaceRoot;
  }

  /**
   * Connect to a specific Ollama model
   */
  public async connectToModel(modelId: ModelId): Promise<ModelConnection> {
    this.validateInitialization();
    return this._connectionManager.connectToModel(modelId);
  }

  /**
   * Switch to a different model
   */
  public async switchModel(modelId: ModelId): Promise<void> {
    this.validateInitialization();
    return this._connectionManager.switchModel(modelId);
  }

  /**
   * Stream completion from the active model with error recovery
   */
  public async *streamCompletion(request: CompletionRequest): AsyncIterable<CompletionChunk> {
    this.validateInitialization();
    yield* this._completionStreamer.streamCompletion(request);
  }

  /**
   * Stream completion with tool calling support using /api/chat endpoint
   */
  public async *streamCompletionWithTools(
    request: CompletionRequest,
    tools?: Array<{
      type: 'function';
      function: { name: string; description: string; parameters: any };
    }>
  ): AsyncIterable<CompletionChunk> {
    this.validateInitialization();
    yield* this._completionStreamer.streamCompletionWithTools(request, tools);
  }

  /**
   * Get status of a specific model
   */
  public getModelStatus(modelId: ModelId): ModelStatus {
    this.validateInitialization();
    return this._connectionManager.getModelStatus(modelId);
  }

  /**
   * Get available models with their information
   */
  public async getAvailableModels(): Promise<ModelInfo[]> {
    return AVAILABLE_MODELS;
  }

  /**
   * Get model loading progress
   */
  public getModelLoadingProgress(modelId: ModelId): {
    progress: number;
    estimatedTime?: number;
  } | null {
    this.validateInitialization();
    return this._connectionManager.getModelLoadingProgress(modelId);
  }

  /**
   * Dispose the Ollama client and clean up connections
   */
  public async dispose(): Promise<void> {
    return this._connectionManager.dispose();
  }

  /**
   * Get the currently active model
   */
  public getActiveModel(): ModelId | null {
    return this._connectionManager.getActiveModel();
  }

  /**
   * Check model health and availability
   */
  public async checkModelHealth(modelId: ModelId): Promise<{
    isHealthy: boolean;
    responseTime: number;
    error?: string;
  }> {
    this.validateInitialization();
    return this._connectionManager.checkModelHealth(modelId);
  }

  /**
   * Get fallback model hierarchy
   */
  public getFallbackHierarchy(primaryModel: ModelId): ModelId[] {
    const hierarchy: Record<ModelId, ModelId[]> = {
      'qwen3-coder:480b-cloud': ['gpt-oss:120b-cloud', 'gpt-oss:20b-cloud'],
      'gpt-oss:20b-cloud': ['qwen3-coder:480b-cloud', 'gpt-oss:120b-cloud'],
      'gpt-oss:120b-cloud': ['qwen3-coder:480b-cloud', 'gpt-oss:20b-cloud'],
    };

    return hierarchy[primaryModel] || [];
  }
}
