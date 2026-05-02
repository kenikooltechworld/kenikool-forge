/**
 * Model Registry - Centralized model definitions
 * Extracted from OllamaClient to keep file size under 500 lines
 */

import { ModelInfo } from '../../../shared/types';

export const AVAILABLE_MODELS: ModelInfo[] = [
  {
    id: 'qwen3-coder:480b-cloud',
    name: 'Qwen3 Coder',
    description: 'Specialized code generation and analysis model optimized for programming tasks',
    contextWindow: 32768,
    maxTokens: 4096,
    capabilities: [
      { type: 'code-generation', level: 'advanced' },
      { type: 'analysis', level: 'intermediate' },
      { type: 'debugging', level: 'basic' },
    ],
    recommendedUse: ['Code generation', 'Bug fixing', 'Refactoring', 'Code review'],
    performance: {
      speed: 5,
      quality: 4,
      averageResponseTime: 850,
      successRate: 0.96,
    },
    resourceUsage: {
      memory: 480,
      gpu: 65,
    },
    limitations: {
      maxContextWindow: 32768,
      maxTokensPerRequest: 4096,
      rateLimit: '100 requests/minute',
      constraints: [
        'Best for code-focused tasks, may struggle with complex reasoning',
        'Limited context window compared to other models',
        'Optimized for TypeScript, JavaScript, Python, and Go',
      ],
    },
    documentation: {
      docsUrl: 'https://qwen.readthedocs.io',
      helpUrl: 'https://github.com/QwenLM/Qwen/issues',
      benchmarkUrl: 'https://qwen.readthedocs.io/benchmarks',
    },
  },
  {
    id: 'gpt-oss:20b-cloud',
    name: 'GPT OSS 20B',
    description: 'Lightweight general reasoning model for quick responses and simple tasks',
    contextWindow: 32000,
    maxTokens: 4096,
    capabilities: [
      { type: 'reasoning', level: 'intermediate' },
      { type: 'analysis', level: 'intermediate' },
      { type: 'code-generation', level: 'basic' },
    ],
    recommendedUse: ['Quick questions', 'Simple tasks', 'General chat', 'Documentation'],
    performance: {
      speed: 5,
      quality: 3,
      averageResponseTime: 650,
      successRate: 0.94,
    },
    resourceUsage: {
      memory: 200,
      gpu: 45,
    },
    limitations: {
      maxContextWindow: 32000,
      maxTokensPerRequest: 4096,
      rateLimit: '150 requests/minute',
      constraints: [
        'Best for simple, quick tasks',
        'May struggle with complex reasoning',
        'Limited code generation capabilities',
      ],
    },
    documentation: {
      docsUrl: 'https://gpt-oss.ai/docs',
      helpUrl: 'https://gpt-oss.ai/support',
      benchmarkUrl: 'https://gpt-oss.ai/benchmarks',
    },
  },
  {
    id: 'gpt-oss:120b-cloud',
    name: 'GPT OSS 120B',
    description: 'General reasoning and problem-solving model for complex tasks',
    contextWindow: 128000,
    maxTokens: 8192,
    capabilities: [
      { type: 'reasoning', level: 'advanced' },
      { type: 'analysis', level: 'advanced' },
      { type: 'code-generation', level: 'intermediate' },
    ],
    recommendedUse: ['Architecture design', 'Problem solving', 'Documentation', 'Planning'],
    performance: {
      speed: 3,
      quality: 5,
      averageResponseTime: 1850,
      successRate: 0.98,
    },
    resourceUsage: {
      memory: 1200,
      gpu: 78,
    },
    limitations: {
      maxContextWindow: 128000,
      maxTokensPerRequest: 8192,
      rateLimit: '50 requests/minute',
      constraints: [
        'Slower response times due to larger model size',
        'Higher resource consumption',
        'May be overkill for simple code generation tasks',
      ],
    },
    documentation: {
      docsUrl: 'https://gpt-oss.ai/docs',
      helpUrl: 'https://gpt-oss.ai/support',
      benchmarkUrl: 'https://gpt-oss.ai/benchmarks',
    },
  },
];
