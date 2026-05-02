/**
 * Model Handlers
 * Handles model-related operations
 */

import { OllamaClient } from '../../core/ollama/OllamaClient';
import { MESSAGE_TYPES } from '../../shared/constants';
import { ModelId } from '../../shared/types';
import { ConfigurationManager } from '../ConfigurationManager';
import { WebviewViewProvider } from '../WebviewViewProvider';

export class ModelHandlers {
  constructor(
    private _ollamaClient: OllamaClient,
    private _webviewViewProvider: WebviewViewProvider,
    private _configurationManager: ConfigurationManager
  ) {}

  /**
   * Handle get available models request
   */
  public async handleGetAvailableModels(): Promise<void> {
    const models = await this._ollamaClient.getAvailableModels();
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.AVAILABLE_MODELS,
      payload: models,
    });
  }

  /**
   * Handle switch model request
   */
  public async handleSwitchModel(
    payload: unknown,
    onContextUsageUpdate: (conversationId: string) => Promise<void>
  ): Promise<void> {
    const { modelId, conversationId } = payload as { modelId: string; conversationId?: string };

    if (modelId) {
      await this._ollamaClient.switchModel(modelId as ModelId);

      await this._configurationManager.updateConfiguration({
        'kenikool-forge.ollama.defaultModel': modelId,
      });

      await this._webviewViewProvider.postMessage({
        type: MESSAGE_TYPES.MODEL_SWITCHED,
        payload: { modelId },
      });
    }
  }

  /**
   * Handle check model health request
   */
  public async handleCheckModelHealth(payload: unknown): Promise<void> {
    const { modelId } = payload as { modelId: string };

    if (modelId) {
      const healthResult = await this._ollamaClient.checkModelHealth(modelId as ModelId);
      await this._webviewViewProvider.postMessage({
        type: 'modelHealthChecked',
        payload: { modelId, health: healthResult },
      });
    }
  }

  /**
   * Handle preload model request
   */
  public async handlePreloadModel(payload: unknown): Promise<void> {
    const { modelId } = payload as { modelId: string };

    if (modelId) {
      try {
        await this._ollamaClient.connectToModel(modelId as ModelId);
        console.log(`Model ${modelId} preloaded successfully`);
      } catch (error) {
        console.error(`Failed to preload model ${modelId}:`, error);
      }
    }
  }
}
