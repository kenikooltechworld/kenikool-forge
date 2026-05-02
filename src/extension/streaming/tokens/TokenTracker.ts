/**
 * Token Tracker
 * Handles token counting, warnings, and limits
 */

import { TokenManager } from '../../../core/TokenManager';
import { MESSAGE_TYPES } from '../../../shared/constants';
import { TokenUsage, TokenWarning } from '../../../shared/types';
import { WebviewViewProvider } from '../../WebviewViewProvider';

export class TokenTracker {
  private _tokenManager: TokenManager | null = null;

  constructor(private _webviewViewProvider: WebviewViewProvider) {}

  /**
   * Initialize token manager for a model
   */
  public initialize(modelId: string): TokenManager {
    this._tokenManager = new TokenManager(modelId);

    // Set up token warning callbacks with safety catch
    this._tokenManager.onWarning((warning: TokenWarning) => {
      console.log(`[TokenTracker] [WARNING] Token warning:`, warning);
      this.sendTokenWarning(warning).catch(error => {
        console.error('[TokenTracker] Failed to send token warning:', error);
      });
    });

    return this._tokenManager;
  }

  /**
   * Get current token manager
   */
  public getTokenManager(): TokenManager {
    if (!this._tokenManager) {
      throw new Error('[TokenTracker] Token manager not initialized');
    }
    return this._tokenManager;
  }

  /**
   * Add tokens and send usage update
   */
  public async addTokensAndUpdate(content: string): Promise<TokenUsage | null> {
    if (!this._tokenManager) {
      console.warn('[TokenTracker] Token manager not initialized. Returning null.');
      return null;
    }

    const usage = this._tokenManager.addTokens(content);
    await this.sendTokenUsageUpdate(usage);

    // Check if we should truncate
    if (this._tokenManager.shouldTruncate()) {
      console.log('[TokenTracker] [WARNING] Token limit reached, truncating response');
      await this.sendTokenLimitReached(usage);
      return null; // Signal to stop streaming
    }

    return usage;
  }

  /**
   * Check if should truncate
   */
  public shouldTruncate(): boolean {
    if (!this._tokenManager) {
      return false;
    }
    return this._tokenManager.shouldTruncate();
  }

  /**
   * Get current usage
   */
  public getCurrentUsage(): TokenUsage {
    if (!this._tokenManager) {
      throw new Error('[TokenTracker] Token manager not initialized');
    }
    return this._tokenManager.getCurrentUsage();
  }

  /**
   * Send token usage update to webview
   */
  public async sendTokenUsageUpdate(usage: TokenUsage): Promise<void> {
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.TOKEN_USAGE_UPDATE,
      payload: usage,
    });
  }

  /**
   * Send token warning to webview
   */
  public async sendTokenWarning(warning: TokenWarning): Promise<void> {
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.TOKEN_WARNING,
      payload: warning,
    });
  }

  /**
   * Send token limit reached notification
   */
  public async sendTokenLimitReached(usage: TokenUsage): Promise<void> {
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.TOKEN_LIMIT_REACHED,
      payload: {
        usage,
        canContinue: true,
        message: 'Response truncated due to token limit. Click continue to get more.',
      },
    });
  }

  /**
   * Reset token manager
   */
  public reset(): void {
    if (!this._tokenManager) {
      console.warn('[TokenTracker] Attempted to reset uninitialized token manager');
      return;
    }
    this._tokenManager.reset();
  }

  /**
   * Create continuation prompt
   */
  public createContinuationPrompt(lastMessageContent: string): string {
    if (!this._tokenManager) {
      return 'continue';
    }
    return this._tokenManager.createContinuationPrompt(lastMessageContent);
  }

  /**
   * Get tokens remaining
   */
  public getTokensRemaining(): number {
    if (!this._tokenManager) {
      return 0;
    }
    return this._tokenManager.getTokensRemaining();
  }

  /**
   * Generate prioritization message
   */
  public generatePrioritizationMessage(): string {
    if (!this._tokenManager) {
      return '';
    }
    return this._tokenManager.generatePrioritizationMessage();
  }
}
