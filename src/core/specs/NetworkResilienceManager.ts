/**
 * Network Resilience Manager - Handles network failures gracefully
 * Implements NFR2 AC2: Handle network failures gracefully
 */

import { EventEmitter } from 'events';

/**
 * Network status
 */
export enum NetworkStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  DEGRADED = 'degraded',
  UNKNOWN = 'unknown',
}

/**
 * Retry strategy
 */
export interface RetryStrategy {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  jitterFactor: number;
}

/**
 * Network request options
 */
export interface NetworkRequestOptions {
  timeout?: number;
  retryStrategy?: Partial<RetryStrategy>;
  fallbackValue?: unknown;
  cacheResult?: boolean;
  cacheDurationMs?: number;
}

/**
 * Cached response
 */
interface CachedResponse {
  data: unknown;
  timestamp: number;
  expiresAt: number;
}

/**
 * Network Resilience Manager
 */
export class NetworkResilienceManager extends EventEmitter {
  private _networkStatus: NetworkStatus = NetworkStatus.UNKNOWN;
  private _isOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private _responseCache: Map<string, CachedResponse> = new Map();
  private _failedRequests: Map<string, number> = new Map();
  private _defaultRetryStrategy: RetryStrategy = {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
    jitterFactor: 0.1,
  };

  constructor() {
    super();
    this._setupNetworkListeners();
    this._updateNetworkStatus();
  }

  /**
   * Setup network event listeners
   */
  private _setupNetworkListeners(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this._handleOnline());
      window.addEventListener('offline', () => this._handleOffline());
    }
  }

  /**
   * Handle online event
   */
  private _handleOnline(): void {
    this._isOnline = true;
    this._updateNetworkStatus();

    this.emit('network-online', {
      timestamp: new Date(),
    });
  }

  /**
   * Handle offline event
   */
  private _handleOffline(): void {
    this._isOnline = false;
    this._updateNetworkStatus();

    this.emit('network-offline', {
      timestamp: new Date(),
    });
  }

  /**
   * Update network status
   */
  private _updateNetworkStatus(): void {
    if (!this._isOnline) {
      this._networkStatus = NetworkStatus.OFFLINE;
    } else {
      // Try to determine if connection is degraded
      this._networkStatus = NetworkStatus.ONLINE;
    }

    this.emit('network-status-changed', {
      status: this._networkStatus,
      timestamp: new Date(),
    });
  }

  /**
   * Get current network status
   */
  public getNetworkStatus(): NetworkStatus {
    return this._networkStatus;
  }

  /**
   * Check if online
   */
  public isOnline(): boolean {
    return this._isOnline;
  }

  /**
   * Execute request with retry logic
   */
  public async executeWithRetry<T>(
    requestId: string,
    requestFn: () => Promise<T>,
    options: NetworkRequestOptions = {}
  ): Promise<T> {
    const retryStrategy = { ...this._defaultRetryStrategy, ...options.retryStrategy };
    const timeout = options.timeout || 30000;

    // Check cache first
    if (options.cacheResult) {
      const cached = this._getFromCache(requestId);
      if (cached !== undefined) {
        return cached as T;
      }
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retryStrategy.maxRetries; attempt++) {
      try {
        // Check network status
        if (!this._isOnline) {
          throw new Error('Network is offline');
        }

        // Execute request with timeout
        const result = await this._executeWithTimeout(requestFn, timeout);

        // Cache result if requested
        if (options.cacheResult && options.cacheDurationMs) {
          this._setInCache(requestId, result, options.cacheDurationMs);
        }

        // Clear failed request count on success
        this._failedRequests.delete(requestId);

        this.emit('request-succeeded', {
          requestId,
          attempt,
          timestamp: new Date(),
        });

        return result;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if we should retry
        if (attempt < retryStrategy.maxRetries) {
          const delayMs = this._calculateBackoffDelay(
            attempt,
            retryStrategy.initialDelayMs,
            retryStrategy.maxDelayMs,
            retryStrategy.backoffMultiplier,
            retryStrategy.jitterFactor
          );

          this.emit('request-retry', {
            requestId,
            attempt,
            delayMs,
            error: lastError.message,
            timestamp: new Date(),
          });

          await this._delay(delayMs);
        } else {
          // All retries exhausted
          this._failedRequests.set(requestId, Date.now());

          this.emit('request-failed', {
            requestId,
            attempts: attempt + 1,
            error: lastError.message,
            timestamp: new Date(),
          });
        }
      }
    }

    // Use fallback value if provided
    if (options.fallbackValue !== undefined) {
      this.emit('request-fallback', {
        requestId,
        error: lastError?.message,
        timestamp: new Date(),
      });

      return options.fallbackValue as T;
    }

    throw new Error(
      `Request '${requestId}' failed after ${retryStrategy.maxRetries + 1} attempts: ${lastError?.message}`
    );
  }

  /**
   * Execute request with timeout
   */
  private _executeWithTimeout<T>(requestFn: () => Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
      requestFn(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`Request timeout after ${timeoutMs}ms`)), timeoutMs)
      ),
    ]);
  }

  /**
   * Calculate exponential backoff delay
   */
  private _calculateBackoffDelay(
    attempt: number,
    initialDelayMs: number,
    maxDelayMs: number,
    backoffMultiplier: number,
    jitterFactor: number
  ): number {
    // Exponential backoff: initialDelay * (multiplier ^ attempt)
    let delay = initialDelayMs * Math.pow(backoffMultiplier, attempt);

    // Cap at max delay
    delay = Math.min(delay, maxDelayMs);

    // Add jitter: delay * (1 ± jitterFactor * random)
    const jitter = delay * jitterFactor * (Math.random() * 2 - 1);
    delay = Math.max(0, delay + jitter);

    return Math.round(delay);
  }

  /**
   * Get from cache
   */
  private _getFromCache(key: string): unknown | undefined {
    const cached = this._responseCache.get(key);

    if (!cached) {
      return undefined;
    }

    // Check if expired
    if (Date.now() > cached.expiresAt) {
      this._responseCache.delete(key);
      return undefined;
    }

    return cached.data;
  }

  /**
   * Set in cache
   */
  private _setInCache(key: string, data: unknown, durationMs: number): void {
    const now = Date.now();
    this._responseCache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + durationMs,
    });
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this._responseCache.clear();

    this.emit('cache-cleared', {
      timestamp: new Date(),
    });
  }

  /**
   * Clear cache entry
   */
  public clearCacheEntry(key: string): void {
    this._responseCache.delete(key);
  }

  /**
   * Get cache stats
   */
  public getCacheStats() {
    return {
      cacheSize: this._responseCache.size,
      failedRequests: this._failedRequests.size,
    };
  }

  /**
   * Get failed requests
   */
  public getFailedRequests(): Map<string, number> {
    return new Map(this._failedRequests);
  }

  /**
   * Clear failed requests
   */
  public clearFailedRequests(): void {
    this._failedRequests.clear();
  }

  /**
   * Delay helper
   */
  private _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    this._responseCache.clear();
    this._failedRequests.clear();

    this.emit('manager-cleaned-up', {
      timestamp: new Date(),
    });
  }
}
