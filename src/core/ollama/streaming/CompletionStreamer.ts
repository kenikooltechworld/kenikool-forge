/**
 * Completion Streamer
 * Handles streaming completions with error recovery and retry logic
 */

import { ConfigurationManager } from '../../../extension/ConfigurationManager';
import { CompletionChunk, CompletionRequest, ModelId } from '../../../shared/types';
import { ModelConnectionManager } from '../connection/ModelConnectionManager';

export class CompletionStreamer {
  private _configurationManager: ConfigurationManager;
  private _connectionManager: ModelConnectionManager;
  private _modelConfig: any;

  constructor(
    configurationManager: ConfigurationManager,
    connectionManager: ModelConnectionManager,
    modelConfig: any
  ) {
    this._configurationManager = configurationManager;
    this._connectionManager = connectionManager;
    this._modelConfig = modelConfig;
  }

  public async *streamCompletion(request: CompletionRequest): AsyncIterable<CompletionChunk> {
    const maxRetries = 3;
    let retryCount = 0;
    let lastError: Error | null = null;

    while (retryCount < maxRetries) {
      try {
        console.log(
          `Streaming completion for model: ${request.model} (attempt ${retryCount + 1}/${maxRetries})`
        );

        if (!this._connectionManager.getConnection(request.model)) {
          await this._connectionManager.connectToModel(request.model);
        }

        const connection = this._connectionManager.getConnection(request.model);
        if (!connection) {
          throw new Error(`Failed to establish connection for model: ${request.model}`);
        }

        connection.lastActivity = new Date();

        const config = await this._configurationManager.loadConfiguration();
        const endpoint = config.ollama.endpoint;

        const modelConfig = this._getModelConfig(request.model);
        const systemPrompt = modelConfig?.systemPrompt || '';

        const prompt = request.messages
          .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
          .join('\n\n');

        const response = await fetch(`${endpoint}/api/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: request.model,
            prompt: prompt,
            system: systemPrompt,
            stream: true,
            options: {
              temperature: request.temperature ?? 0.7,
              num_predict: request.maxTokens ?? 2048,
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        if (!response.body) {
          throw new Error('Response body is null');
        }

        yield* this._processStream(response, request.model, connection);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.error(`Streaming attempt ${retryCount + 1} failed:`, lastError);

        const connection = this._connectionManager.getConnection(request.model);
        if (connection) {
          connection.metrics.successRate = Math.max(0, connection.metrics.successRate - 0.2);
        }

        retryCount++;

        if (retryCount < maxRetries) {
          const backoffMs = Math.min(1000 * Math.pow(2, retryCount), 10000);
          console.log(`Retrying in ${backoffMs}ms...`);
          await this._delay(backoffMs);

          if (retryCount === 2) {
            const fallbackModels = this._getFallbackHierarchy(request.model);
            if (fallbackModels.length > 0 && fallbackModels[0]) {
              console.log(`Attempting fallback to ${fallbackModels[0]}`);
              request.model = fallbackModels[0];
            }
          }
        }
      }
    }

    throw new Error(
      `Streaming failed after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`
    );
  }

  public async *streamCompletionWithTools(
    request: CompletionRequest,
    tools?: Array<{
      type: 'function';
      function: { name: string; description: string; parameters: any };
    }>
  ): AsyncIterable<CompletionChunk> {
    const maxRetries = 3;
    let retryCount = 0;
    let lastError: Error | null = null;

    while (retryCount < maxRetries) {
      try {
        console.log(
          `Streaming completion with tools for model: ${request.model} (attempt ${retryCount + 1}/${maxRetries})`
        );

        if (!this._connectionManager.getConnection(request.model)) {
          await this._connectionManager.connectToModel(request.model);
        }

        const connection = this._connectionManager.getConnection(request.model);
        if (!connection) {
          throw new Error(`Failed to establish connection for model: ${request.model}`);
        }

        connection.lastActivity = new Date();

        const config = await this._configurationManager.loadConfiguration();
        const endpoint = config.ollama.endpoint;

        const modelConfig = this._getModelConfig(request.model);
        const systemPrompt = modelConfig?.systemPrompt || '';

        console.log(`[OllamaClient] Model config for ${request.model}:`, {
          hasConfig: !!modelConfig,
          hasSystemPrompt: !!systemPrompt,
          systemPromptLength: systemPrompt.length,
          systemPromptPreview: systemPrompt.substring(0, 100),
        });

        let messages = request.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
          thinking: msg.thinking, // NEW: Preserve thinking field
        }));

        if (systemPrompt) {
          messages = [
            {
              role: 'system',
              content: systemPrompt,
              thinking: undefined, // System messages don't have thinking
            },
            ...messages,
          ];
          console.log(
            `[OllamaClient] Prepended system prompt as first message for model ${request.model}`
          );
        } else {
          console.warn(`[OllamaClient] No system prompt found for model ${request.model}`);
        }

        // Determine if this is a gpt-oss model
        const isGptOss = request.model.includes('gpt-oss');

        const requestBody: any = {
          model: request.model,
          messages,
          stream: true,
          options: {
            temperature: request.temperature ?? 0.7,
            num_predict: request.maxTokens ?? 2048,
          },
        };

        // CRITICAL: Only enable thinking for initial requests with tools
        // Disable thinking for follow-up responses to prevent infinite thinking loops
        const isFollowUpRequest = messages.some((m: any) => m.role === 'tool');

        if (!isFollowUpRequest) {
          // Enable thinking for ALL models (CRITICAL for tool calling)
          if (isGptOss) {
            requestBody.think = 'high'; // gpt-oss uses 'low', 'medium', 'high' - use 'high' for best reasoning
            console.log(`[CompletionStreamer] [OK] Enabled thinking mode (high) for gpt-oss model`);
          } else {
            requestBody.think = true; // All other models use boolean
            console.log(`[CompletionStreamer] [OK] Enabled thinking mode for ${request.model}`);
          }
        } else {
          // CRITICAL: Explicitly disable thinking for follow-up requests
          // Setting to false/none instead of omitting prevents model from defaulting to thinking mode
          if (isGptOss) {
            requestBody.think = false; // Explicitly disable for gpt-oss
            console.log(
              `[CompletionStreamer] [CRITICAL] Explicitly disabled thinking mode (false) for gpt-oss follow-up request`
            );
          } else {
            requestBody.think = false; // Explicitly disable for other models
            console.log(
              `[CompletionStreamer] [CRITICAL] Explicitly disabled thinking mode (false) for ${request.model} follow-up request`
            );
          }
        }

        if (tools && tools.length > 0) {
          requestBody.tools = tools;
          console.log(`[CompletionStreamer] Including ${tools.length} tools in request`);
        }

        const response = await fetch(`${endpoint}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        if (!response.body) {
          throw new Error('Response body is null');
        }

        yield* this._processStreamWithTools(response, request.model, connection);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.error(`Streaming with tools attempt ${retryCount + 1} failed:`, lastError);

        const connection = this._connectionManager.getConnection(request.model);
        if (connection) {
          connection.metrics.successRate = Math.max(0, connection.metrics.successRate - 0.2);
        }

        retryCount++;

        if (retryCount < maxRetries) {
          const backoffMs = Math.min(1000 * Math.pow(2, retryCount), 10000);
          console.log(`Retrying in ${backoffMs}ms...`);
          await this._delay(backoffMs);

          if (retryCount === 2) {
            const fallbackModels = this._getFallbackHierarchy(request.model);
            if (fallbackModels.length > 0 && fallbackModels[0]) {
              console.log(`Attempting fallback to ${fallbackModels[0]}`);
              request.model = fallbackModels[0];
            }
          }
        }
      }
    }

    throw new Error(
      `Streaming with tools failed after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`
    );
  }

  private async *_processStream(
    response: Response,
    modelId: ModelId,
    connection: any
  ): AsyncIterable<CompletionChunk> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let chunkIndex = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const text = decoder.decode(value, { stream: true });
      const lines = text.split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const data = JSON.parse(line);

          if (data.done) {
            const finalChunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                finishReason: 'stop',
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: chunkIndex,
              },
            };
            yield finalChunk;

            connection.metrics.successRate = Math.min(1.0, connection.metrics.successRate + 0.1);

            return;
          }

          if (data.response) {
            const chunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                content: data.response,
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: -1,
              },
            };

            yield chunk;

            connection.metrics.tokensPerSecond = data.eval_count
              ? data.eval_count / (data.eval_duration / 1e9)
              : 20;
          }
        } catch (parseError) {
          console.error('Failed to parse Ollama response line:', line, parseError);
        }
      }
    }

    console.log(`Completed streaming for model: ${modelId}`);
  }

  private async *_processStreamWithTools(
    response: Response,
    modelId: ModelId,
    connection: any
  ): AsyncIterable<CompletionChunk> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let chunkIndex = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      const text = decoder.decode(value, { stream: true });
      const lines = text.split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const data = JSON.parse(line);

          if (data.done) {
            const finalChunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                finishReason: 'stop',
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: chunkIndex,
              },
            };
            yield finalChunk;

            connection.metrics.successRate = Math.min(1.0, connection.metrics.successRate + 0.1);

            return;
          }

          // NEW: Capture thinking field for gpt-oss models
          if (data.message?.thinking) {
            const chunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                thinking: data.message.thinking,
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: -1,
              },
            };

            yield chunk;
          }

          if (data.message?.content) {
            const chunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                content: data.message.content,
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: -1,
              },
            };

            yield chunk;
          }

          if (data.message?.tool_calls) {
            const chunk: CompletionChunk = {
              id: this._generateChunkId(),
              model: modelId,
              delta: {
                toolCalls: data.message.tool_calls.map((tc: any) => {
                  // Ensure arguments don't double serialize when stringified
                  const argsString =
                    typeof tc.function.arguments === 'object'
                      ? JSON.stringify(tc.function.arguments)
                      : tc.function.arguments;

                  return {
                    id: tc.id || this._generateChunkId(),
                    type: 'function' as const,
                    function: {
                      name: tc.function.name,
                      arguments: argsString,
                    },
                  };
                }),
              },
              metadata: {
                timestamp: new Date(),
                chunkIndex: chunkIndex++,
                totalChunks: -1,
              },
            };

            yield chunk;
          }
        } catch (parseError) {
          console.error('Failed to parse Ollama response line:', line, parseError);
        }
      }
    }

    console.log(`Completed streaming with tools for model: ${modelId}`);
  }

  private _getModelConfig(modelId: ModelId): any {
    return this._modelConfig[this._getModelConfigKey(modelId)];
  }

  private _getModelConfigKey(modelId: ModelId): string {
    switch (modelId) {
      case 'qwen3-coder:480b-cloud':
        return 'qwen3Coder';
      case 'gpt-oss:20b-cloud':
        return 'gptOss20b';
      case 'gpt-oss:120b-cloud':
        return 'gptOss';
      default:
        throw new Error(`Unknown model: ${modelId}`);
    }
  }

  private _getFallbackHierarchy(primaryModel: ModelId): ModelId[] {
    const hierarchy: Record<ModelId, ModelId[]> = {
      'qwen3-coder:480b-cloud': ['gpt-oss:120b-cloud', 'gpt-oss:20b-cloud'],
      'gpt-oss:20b-cloud': ['qwen3-coder:480b-cloud', 'gpt-oss:120b-cloud'],
      'gpt-oss:120b-cloud': ['qwen3-coder:480b-cloud', 'gpt-oss:20b-cloud'],
    };

    return hierarchy[primaryModel] || [];
  }

  private _generateChunkId(): string {
    return `chunk_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  private async _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
