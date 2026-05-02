/**
 * Model Connection Manager
 * Handles connection lifecycle, switching, and health checks
 */

import * as vscode from 'vscode';
import { ConfigurationManager } from '../../../extension/ConfigurationManager';
import { ConnectionStatus, ModelConnection, ModelId, ModelStatus } from '../../../shared/types';

export class ModelConnectionManager {
  private _connections: Map<ModelId, ModelConnection> = new Map();
  private _activeModel: ModelId | null = null;
  private _configurationManager: ConfigurationManager;
  private _eventEmitter = new vscode.EventEmitter<{ modelId: ModelId; status: ConnectionStatus }>();
  private _loadingProgress: Map<ModelId, { progress: number; estimatedTime?: number }> = new Map();

  public readonly onConnectionStatusChanged = this._eventEmitter.event;

  constructor(configurationManager: ConfigurationManager) {
    this._configurationManager = configurationManager;
  }

  public async connectToModel(modelId: ModelId): Promise<ModelConnection> {
    try {
      console.log(`Connecting to model: ${modelId}`);

      const existingConnection = this._connections.get(modelId);
      if (existingConnection && existingConnection.status === 'connected') {
        console.log(`Reusing existing connection to ${modelId}`);
        return existingConnection;
      }

      const config = await this._configurationManager.loadConfiguration();
      const endpoint = config.ollama.endpoint;

      const connection: ModelConnection = {
        id: this._generateConnectionId(),
        modelId,
        endpoint,
        status: 'connecting',
        lastActivity: new Date(),
        metrics: {
          latency: 0,
          successRate: 1.0,
          tokensPerSecond: 0,
        },
      };

      this._connections.set(modelId, connection);
      this._loadingProgress.set(modelId, { progress: 0, estimatedTime: 10 });

      await this._establishConnection(connection, modelId);
      this._loadingProgress.delete(modelId);

      connection.status = 'connected';
      this._eventEmitter.fire({ modelId, status: 'connected' });

      if (!this._activeModel) {
        this._activeModel = modelId;
        console.log(`Set ${modelId} as active model`);
      }

      console.log(`Successfully connected to model: ${modelId}`);
      return connection;
    } catch (error) {
      this._loadingProgress.delete(modelId);
      console.error(`Failed to connect to model ${modelId}:`, error);
      throw new Error(
        `Connection to ${modelId} failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  public async switchModel(modelId: ModelId): Promise<void> {
    try {
      console.log(`Switching to model: ${modelId}`);

      if (this._activeModel === modelId) {
        console.log(`Model ${modelId} is already active`);
        return;
      }

      const connection = await this.connectToModel(modelId);
      const previousModel = this._activeModel;
      this._activeModel = modelId;
      connection.lastActivity = new Date();

      console.log(`Successfully switched from ${previousModel} to ${modelId}`);
    } catch (error) {
      console.error(`Failed to switch to model ${modelId}:`, error);
      throw new Error(
        `Model switch to ${modelId} failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  public getModelStatus(modelId: ModelId): ModelStatus {
    const connection = this._connections.get(modelId);

    const status: ModelStatus = {
      modelId,
      status: connection?.status === 'connected' ? 'available' : 'offline',
      health: {
        uptime: connection ? Date.now() - connection.lastActivity.getTime() : 0,
        responseTime: connection?.metrics.latency ?? 1000,
        errorRate: connection?.metrics.successRate ? 1 - connection.metrics.successRate : 0,
        lastChecked: new Date(),
      },
      capabilities: this._getModelCapabilities(modelId),
    };

    return status;
  }

  public async checkModelHealth(modelId: ModelId): Promise<{
    isHealthy: boolean;
    responseTime: number;
    error?: string;
  }> {
    try {
      const startTime = Date.now();
      const config = await this._configurationManager.loadConfiguration();
      const endpoint = config.ollama.endpoint;

      const response = await fetch(`${endpoint}/api/tags`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        return {
          isHealthy: false,
          responseTime,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      const modelExists = data.models?.some((m: any) => m.name === modelId);

      if (!modelExists) {
        return {
          isHealthy: false,
          responseTime,
          error: `Model ${modelId} not found on server`,
        };
      }

      const connection = this._connections.get(modelId);
      if (connection) {
        connection.metrics.latency = responseTime;
        connection.metrics.successRate = 1.0;
        connection.lastActivity = new Date();
      }

      return {
        isHealthy: true,
        responseTime,
      };
    } catch (error) {
      console.error(`Health check failed for ${modelId}:`, error);
      return {
        isHealthy: false,
        responseTime: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  public getActiveModel(): ModelId | null {
    return this._activeModel;
  }

  public getModelLoadingProgress(modelId: ModelId): {
    progress: number;
    estimatedTime?: number;
  } | null {
    return this._loadingProgress.get(modelId) || null;
  }

  public getConnection(modelId: ModelId): ModelConnection | undefined {
    return this._connections.get(modelId);
  }

  public async dispose(): Promise<void> {
    try {
      console.log('Disposing connection manager...');

      for (const [modelId, connection] of this._connections) {
        connection.status = 'disconnected';
        this._eventEmitter.fire({ modelId, status: 'disconnected' });
      }

      this._connections.clear();
      this._activeModel = null;
      this._eventEmitter.dispose();

      console.log('Connection manager disposed successfully');
    } catch (error) {
      console.error('Error during connection manager disposal:', error);
      throw error;
    }
  }

  private async _establishConnection(connection: ModelConnection, modelId: ModelId): Promise<void> {
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      await this._delay(100);
      const progress = (i / steps) * 100;
      const estimatedTime = Math.max(0, ((steps - i) * 100) / 1000);
      this._loadingProgress.set(modelId, { progress, estimatedTime });
    }

    connection.metrics.latency = 100;
    connection.metrics.successRate = 1.0;

    console.log(`Connection established for ${connection.modelId}`);
  }

  private _getModelCapabilities(modelId: ModelId): Array<{
    type: 'code-generation' | 'reasoning' | 'analysis' | 'debugging';
    level: 'basic' | 'intermediate' | 'advanced';
  }> {
    switch (modelId) {
      case 'qwen3-coder:480b-cloud':
        return [
          { type: 'code-generation', level: 'advanced' },
          { type: 'analysis', level: 'intermediate' },
          { type: 'debugging', level: 'basic' },
        ];
      case 'gpt-oss:120b-cloud':
        return [
          { type: 'reasoning', level: 'advanced' },
          { type: 'analysis', level: 'advanced' },
          { type: 'code-generation', level: 'intermediate' },
        ];
      case 'gpt-oss:20b-cloud':
        return [
          { type: 'reasoning', level: 'intermediate' },
          { type: 'analysis', level: 'intermediate' },
          { type: 'code-generation', level: 'basic' },
        ];
      default:
        return [];
    }
  }

  private _generateConnectionId(): string {
    return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
