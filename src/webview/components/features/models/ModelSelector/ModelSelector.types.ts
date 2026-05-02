/**
 * Model selector component types
 *
 * Implements Requirement 5: Model Selection and Switching
 */

export interface ModelPerformanceMetrics {
  speed: number; // 1-5 rating
  quality: number; // 1-5 rating
  averageResponseTime: number; // in milliseconds
  successRate: number; // 0-1
}

export interface ModelResourceUsage {
  memory?: number; // in MB
  gpu?: number; // percentage 0-100
}

export interface ModelLimitations {
  maxContextWindow: number;
  maxTokensPerRequest: number;
  rateLimit?: string;
  constraints: string[];
}

export interface ModelDocumentation {
  docsUrl?: string;
  helpUrl?: string;
  benchmarkUrl?: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  status?: 'available' | 'loading' | 'error' | 'offline';
  contextWindow?: number;
  maxTokens?: number;
  capabilities?: Array<{ type: string; level: string }>;
  recommendedUse?: string[];
  performance?: ModelPerformanceMetrics;
  resourceUsage?: ModelResourceUsage;
  limitations?: ModelLimitations;
  documentation?: ModelDocumentation;
  isFavorite?: boolean;
  customOrder?: number;
  loadingProgress?: number; // 0-100
  estimatedLoadTime?: number; // in seconds
  errorDetails?: string;
}

export interface ModelSelectorProps {
  models?: ModelInfo[];
  activeModel?: string | null;
  onModelSelect?: (modelId: string) => void;
  onToggleFavorite?: (modelId: string) => void;
  onReorderModels?: (modelIds: string[]) => void;
  onRefreshHealth?: (modelId: string) => void;
  onModelHover?: (modelId: string) => void;
  disabled?: boolean;
  className?: string;
  showHealthStatus?: boolean;
  showPerformanceMetrics?: boolean;
  showResourceUsage?: boolean;
  allowReordering?: boolean;
}
