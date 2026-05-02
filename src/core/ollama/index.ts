/**
 * Ollama module - Main exports
 * Everything related to Ollama AI model integration
 */

export { OllamaClient } from './OllamaClient';
export { ModelConnectionManager } from './connection';
export { AVAILABLE_MODELS, PlatformDetector } from './models';
export { getDefaultModelConfiguration } from './prompts';
export { CompletionStreamer } from './streaming';
