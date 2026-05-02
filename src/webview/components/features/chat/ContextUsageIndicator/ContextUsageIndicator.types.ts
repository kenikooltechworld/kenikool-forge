/**
 * Type definitions for ContextUsageIndicator component
 */

export interface ContextUsageIndicatorProps {
  conversationId: string | null;
  className?: string;
}

export interface ContextUsageInfo {
  promptCount: number;
  maxPrompts: number;
  promptPercentage: number;
  estimatedTokens: number;
  maxTokens: number;
  tokenPercentage: number;
  warningLevel: 'safe' | 'warning' | 'critical';
}
