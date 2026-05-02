/**
 * Token Management System
 * Provides real-time token counting and management for AI responses
 */

import { encode } from 'gpt-tokenizer';
import { getModelContextConfig } from '../shared/constants';

export interface TokenUsage {
  current: number;
  limit: number;
  percentage: number;
  warningLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

export interface TokenWarning {
  level: 'warning' | 'critical';
  percentage: number;
  tokensRemaining: number;
  message: string;
}

/**
 * Token Manager Class
 * Handles real-time token counting and progressive warnings
 */
export class TokenManager {
  private _currentTokens: number = 0;
  private _tokenLimit: number;
  private _modelId: string;
  private _warningCallbacks: ((warning: TokenWarning) => void)[] = [];
  private _lastWarningLevel: string = 'none';

  constructor(modelId: string) {
    this._modelId = modelId;
    const config = getModelContextConfig(modelId);
    this._tokenLimit = config.maxAIResponse;
  }

  /**
   * Count tokens in text using GPT tokenizer
   */
  public countTokens(text: string): number {
    try {
      return encode(text).length;
    } catch (error) {
      console.warn('[TokenManager] Failed to count tokens, using fallback:', error);
      // Fallback: rough estimation (1 token ≈ 4 characters)
      return Math.ceil(text.length / 4);
    }
  }

  /**
   * Add tokens to current count and check for warnings
   */
  public addTokens(text: string): TokenUsage {
    const tokens = this.countTokens(text);
    this._currentTokens += tokens;

    const usage = this.getCurrentUsage();
    this._checkWarnings(usage);

    return usage;
  }

  /**
   * Set absolute token count
   */
  public setTokens(text: string): TokenUsage {
    this._currentTokens = this.countTokens(text);

    const usage = this.getCurrentUsage();
    this._checkWarnings(usage);

    return usage;
  }

  /**
   * Get current token usage
   */
  public getCurrentUsage(): TokenUsage {
    const percentage = (this._currentTokens / this._tokenLimit) * 100;

    let warningLevel: TokenUsage['warningLevel'] = 'none';
    if (percentage >= 95) warningLevel = 'critical';
    else if (percentage >= 90) warningLevel = 'high';
    else if (percentage >= 80) warningLevel = 'medium';
    else if (percentage >= 70) warningLevel = 'low';

    return {
      current: this._currentTokens,
      limit: this._tokenLimit,
      percentage,
      warningLevel,
    };
  }

  /**
   * Check if response should be truncated
   */
  public shouldTruncate(): boolean {
    return this._currentTokens >= this._tokenLimit * 0.98; // 98% threshold
  }

  /**
   * Get tokens remaining
   */
  public getTokensRemaining(): number {
    return Math.max(0, this._tokenLimit - this._currentTokens);
  }

  /**
   * Generate AI warning message based on current usage
   */
  public generateAIWarningMessage(): string | null {
    const usage = this.getCurrentUsage();
    const remaining = this.getTokensRemaining();

    if (usage.warningLevel === 'critical') {
      return `CRITICAL: You have only ${remaining} tokens remaining (${usage.percentage.toFixed(1)}% used). Summarize immediately and prioritize code examples.`;
    } else if (usage.warningLevel === 'high') {
      return `WARNING: You have ${remaining} tokens remaining (${usage.percentage.toFixed(1)}% used). Start summarizing and focus on essential information.`;
    } else if (usage.warningLevel === 'medium') {
      return `NOTICE: You have ${remaining} tokens remaining (${usage.percentage.toFixed(1)}% used). Consider being more concise.`;
    }

    return null;
  }

  /**
   * Generate smart content prioritization message
   */
  public generatePrioritizationMessage(): string {
    const usage = this.getCurrentUsage();

    if (usage.warningLevel === 'critical' || usage.warningLevel === 'high') {
      return `PRIORITIZATION: Focus on code examples first, then brief explanations. Avoid verbose descriptions.`;
    } else if (usage.warningLevel === 'medium') {
      return `PRIORITIZATION: Provide code examples with concise explanations.`;
    }

    return '';
  }

  /**
   * Reset token count
   */
  public reset(): void {
    this._currentTokens = 0;
    this._lastWarningLevel = 'none';
  }

  /**
   * Register callback for token warnings
   */
  public onWarning(callback: (warning: TokenWarning) => void): void {
    this._warningCallbacks.push(callback);
  }

  /**
   * Check for warnings and trigger callbacks
   */
  private _checkWarnings(usage: TokenUsage): void {
    const { warningLevel, percentage } = usage;
    const remaining = this.getTokensRemaining();

    // Only trigger warning if level has increased
    if (this._shouldTriggerWarning(warningLevel)) {
      let warning: TokenWarning | null = null;

      if (warningLevel === 'critical') {
        warning = {
          level: 'critical',
          percentage,
          tokensRemaining: remaining,
          message: `Critical: Only ${remaining} tokens remaining! Summarize immediately.`,
        };
      } else if (warningLevel === 'high') {
        warning = {
          level: 'warning',
          percentage,
          tokensRemaining: remaining,
          message: `Warning: ${remaining} tokens remaining. Start summarizing.`,
        };
      } else if (warningLevel === 'medium') {
        warning = {
          level: 'warning',
          percentage,
          tokensRemaining: remaining,
          message: `Notice: ${remaining} tokens remaining. Consider being concise.`,
        };
      }

      if (warning) {
        this._warningCallbacks.forEach(callback => callback(warning!));
        this._lastWarningLevel = warningLevel;
      }
    }
  }

  /**
   * Determine if warning should be triggered
   */
  private _shouldTriggerWarning(currentLevel: string): boolean {
    const levels = ['none', 'low', 'medium', 'high', 'critical'];
    const currentIndex = levels.indexOf(currentLevel);
    const lastIndex = levels.indexOf(this._lastWarningLevel);

    return currentIndex > lastIndex;
  }

  /**
   * Create continuation prompt for truncated responses
   */
  public createContinuationPrompt(lastContent: string): string {
    return `Continue your previous response. You were explaining: "${lastContent.slice(-100)}...". Continue from where you left off, focusing on the most important remaining points. You have ${this.getTokensRemaining()} tokens available.`;
  }

  /**
   * Update model and recalculate limits
   */
  public updateModel(modelId: string): void {
    this._modelId = modelId;
    const config = getModelContextConfig(modelId);
    this._tokenLimit = config.maxAIResponse;

    // Recalculate current usage with new limits
    const usage = this.getCurrentUsage();
    this._checkWarnings(usage);
  }
}
