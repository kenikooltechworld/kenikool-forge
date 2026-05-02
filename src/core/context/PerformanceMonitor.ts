/**
 * PerformanceMonitor - Performance Monitoring for Context-Aware Agent System
 *
 * Tracks performance metrics for all context management operations.
 * Monitors timing, memory usage, and token processing performance.
 *
 * Key Features:
 * - Operation timing with high precision
 * - Memory usage tracking
 * - Token processing performance
 * - Performance threshold alerts
 * - Historical performance data
 * - Performance regression detection
 *
 * Performance Requirements:
 * - Budget tracking overhead: < 5ms per operation
 * - Checkpoint creation: < 100ms
 * - Summary generation: < 500ms
 * - Continuation setup: < 1000ms
 * - Memory usage: < 10MB for checkpoint storage
 *
 * Requirements: 16.1-16.4
 */

import { Logger } from './Logger';

export interface PerformanceMetrics {
  operationName: string;
  component: string;
  startTime: number;
  endTime: number;
  duration: number;
  memoryBefore: number;
  memoryAfter: number;
  memoryDelta: number;
  tokenCount?: number;
  success: boolean;
  error?: string;
}

export interface PerformanceThresholds {
  budgetTrackingOverhead: number; // 5ms
  checkpointCreation: number; // 100ms
  summaryGeneration: number; // 500ms
  continuationSetup: number; // 1000ms
  memoryUsage: number; // 10MB
}

export interface PerformanceStats {
  totalOperations: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  averageMemoryUsage: number;
  thresholdViolations: number;
  successRate: number;
}

/**
 * PerformanceMonitor Class
 *
 * Monitors and tracks performance metrics for all context management operations.
 */
export class PerformanceMonitor {
  private static instance: PerformanceMonitor | null = null;
  private _logger: Logger;
  private _metrics: PerformanceMetrics[] = [];
  private _activeOperations: Map<string, { startTime: number; memoryBefore: number }> = new Map();
  private _thresholds: PerformanceThresholds;
  private _maxMetricsHistory: number = 1000;

  /**
   * Constructor (private for singleton)
   */
  private constructor() {
    this._logger = Logger.getInstance();
    this._thresholds = {
      budgetTrackingOverhead: 5, // 5ms
      checkpointCreation: 100, // 100ms
      summaryGeneration: 500, // 500ms
      continuationSetup: 1000, // 1000ms
      memoryUsage: 10 * 1024 * 1024, // 10MB in bytes
    };
  }

  /**
   * Get performance monitor instance (singleton)
   */
  public static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  /**
   * Start tracking an operation
   */
  public startOperation(operationId: string, operationName: string, component: string): void {
    const startTime = performance.now();
    const memoryBefore = this._getMemoryUsage();

    this._activeOperations.set(operationId, {
      startTime,
      memoryBefore,
    });

    this._logger.trace(
      component,
      'performance-start',
      `Started tracking operation: ${operationName}`,
      {
        operationId,
        operationName,
        startTime,
        memoryBefore,
      }
    );
  }

  /**
   * End tracking an operation
   */
  public endOperation(
    operationId: string,
    operationName: string,
    component: string,
    success: boolean = true,
    error?: string,
    tokenCount?: number
  ): PerformanceMetrics {
    const endTime = performance.now();
    const memoryAfter = this._getMemoryUsage();

    const activeOp = this._activeOperations.get(operationId);
    if (!activeOp) {
      throw new Error(`No active operation found for ID: ${operationId}`);
    }

    const duration = endTime - activeOp.startTime;
    const memoryDelta = memoryAfter - activeOp.memoryBefore;

    const metrics: PerformanceMetrics = {
      operationName,
      component,
      startTime: activeOp.startTime,
      endTime,
      duration,
      memoryBefore: activeOp.memoryBefore,
      memoryAfter,
      memoryDelta,
      tokenCount,
      success,
      error,
    };

    // Add to metrics history
    this._metrics.push(metrics);

    // Maintain max history limit
    if (this._metrics.length > this._maxMetricsHistory) {
      this._metrics = this._metrics.slice(-this._maxMetricsHistory);
    }

    // Remove from active operations
    this._activeOperations.delete(operationId);

    // Check performance thresholds
    this._checkThresholds(metrics);

    // Log performance metrics
    this._logger.logPerformance(component, operationName, duration, {
      operationId,
      memoryDelta: Math.round(memoryDelta / 1024), // KB
      tokenCount,
      success,
      error,
    });

    return metrics;
  }

  /**
   * Track a simple operation (start and end in one call)
   */
  public trackOperation<T>(
    operationName: string,
    component: string,
    operation: () => T,
    tokenCount?: number
  ): T {
    const operationId = `${component}-${operationName}-${Date.now()}-${Math.random()}`;
    this.startOperation(operationId, operationName, component);

    try {
      const result = operation();
      this.endOperation(operationId, operationName, component, true, undefined, tokenCount);
      return result;
    } catch (error) {
      this.endOperation(
        operationId,
        operationName,
        component,
        false,
        (error as Error).message,
        tokenCount
      );
      throw error;
    }
  }

  /**
   * Track an async operation
   */
  public async trackAsyncOperation<T>(
    operationName: string,
    component: string,
    operation: () => Promise<T>,
    tokenCount?: number
  ): Promise<T> {
    const operationId = `${component}-${operationName}-${Date.now()}-${Math.random()}`;
    this.startOperation(operationId, operationName, component);

    try {
      const result = await operation();
      this.endOperation(operationId, operationName, component, true, undefined, tokenCount);
      return result;
    } catch (error) {
      this.endOperation(
        operationId,
        operationName,
        component,
        false,
        (error as Error).message,
        tokenCount
      );
      throw error;
    }
  }

  /**
   * Get performance statistics
   */
  public getStats(component?: string, operationName?: string): PerformanceStats {
    let filteredMetrics = this._metrics;

    if (component) {
      filteredMetrics = filteredMetrics.filter(m => m.component === component);
    }

    if (operationName) {
      filteredMetrics = filteredMetrics.filter(m => m.operationName === operationName);
    }

    if (filteredMetrics.length === 0) {
      return {
        totalOperations: 0,
        averageDuration: 0,
        minDuration: 0,
        maxDuration: 0,
        averageMemoryUsage: 0,
        thresholdViolations: 0,
        successRate: 0,
      };
    }

    const durations = filteredMetrics.map(m => m.duration);
    const memoryUsages = filteredMetrics.map(m => Math.abs(m.memoryDelta));
    const successfulOps = filteredMetrics.filter(m => m.success).length;
    const thresholdViolations = filteredMetrics.filter(m => this._isThresholdViolation(m)).length;

    return {
      totalOperations: filteredMetrics.length,
      averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      averageMemoryUsage: memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length,
      thresholdViolations,
      successRate: (successfulOps / filteredMetrics.length) * 100,
    };
  }

  /**
   * Get recent performance metrics
   */
  public getRecentMetrics(count: number = 100): PerformanceMetrics[] {
    return this._metrics.slice(-count);
  }

  /**
   * Get metrics by component
   */
  public getMetricsByComponent(component: string): PerformanceMetrics[] {
    return this._metrics.filter(m => m.component === component);
  }

  /**
   * Get threshold violations
   */
  public getThresholdViolations(): PerformanceMetrics[] {
    return this._metrics.filter(m => this._isThresholdViolation(m));
  }

  /**
   * Update performance thresholds
   */
  public updateThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this._thresholds = { ...this._thresholds, ...thresholds };

    this._logger.info('PerformanceMonitor', 'update-thresholds', 'Performance thresholds updated', {
      thresholds: this._thresholds,
    });
  }

  /**
   * Clear performance metrics
   */
  public clearMetrics(): void {
    this._metrics = [];
    this._activeOperations.clear();

    this._logger.info('PerformanceMonitor', 'clear-metrics', 'Performance metrics cleared');
  }

  /**
   * Export performance data
   */
  public exportMetrics(): string {
    return JSON.stringify(
      {
        thresholds: this._thresholds,
        metrics: this._metrics,
        stats: this.getStats(),
      },
      null,
      2
    );
  }

  /**
   * Get memory usage in bytes
   */
  private _getMemoryUsage(): number {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return 0; // Fallback if memory API not available
  }

  /**
   * Check if metrics violate performance thresholds
   */
  private _isThresholdViolation(metrics: PerformanceMetrics): boolean {
    // Check duration thresholds based on operation type
    if (metrics.operationName.includes('budget') || metrics.operationName.includes('token')) {
      return metrics.duration > this._thresholds.budgetTrackingOverhead;
    }

    if (metrics.operationName.includes('checkpoint')) {
      return metrics.duration > this._thresholds.checkpointCreation;
    }

    if (metrics.operationName.includes('summary')) {
      return metrics.duration > this._thresholds.summaryGeneration;
    }

    if (metrics.operationName.includes('continuation')) {
      return metrics.duration > this._thresholds.continuationSetup;
    }

    // Check memory threshold
    if (Math.abs(metrics.memoryDelta) > this._thresholds.memoryUsage) {
      return true;
    }

    return false;
  }

  /**
   * Check performance thresholds and log violations
   */
  private _checkThresholds(metrics: PerformanceMetrics): void {
    if (this._isThresholdViolation(metrics)) {
      const violationType = this._getViolationType(metrics);

      this._logger.warn(
        'PerformanceMonitor',
        'threshold-violation',
        `Performance threshold violation detected: ${violationType}`,
        {
          operationName: metrics.operationName,
          component: metrics.component,
          duration: metrics.duration,
          memoryDelta: metrics.memoryDelta,
          threshold: this._getThresholdValue(metrics),
          violationType,
        }
      );
    }
  }

  /**
   * Get violation type for threshold violations
   */
  private _getViolationType(metrics: PerformanceMetrics): string {
    if (metrics.operationName.includes('budget') || metrics.operationName.includes('token')) {
      if (metrics.duration > this._thresholds.budgetTrackingOverhead) {
        return 'budget-tracking-overhead';
      }
    }

    if (metrics.operationName.includes('checkpoint')) {
      if (metrics.duration > this._thresholds.checkpointCreation) {
        return 'checkpoint-creation';
      }
    }

    if (metrics.operationName.includes('summary')) {
      if (metrics.duration > this._thresholds.summaryGeneration) {
        return 'summary-generation';
      }
    }

    if (metrics.operationName.includes('continuation')) {
      if (metrics.duration > this._thresholds.continuationSetup) {
        return 'continuation-setup';
      }
    }

    if (Math.abs(metrics.memoryDelta) > this._thresholds.memoryUsage) {
      return 'memory-usage';
    }

    return 'unknown';
  }

  /**
   * Get threshold value for specific metrics
   */
  private _getThresholdValue(metrics: PerformanceMetrics): number {
    if (metrics.operationName.includes('budget') || metrics.operationName.includes('token')) {
      return this._thresholds.budgetTrackingOverhead;
    }

    if (metrics.operationName.includes('checkpoint')) {
      return this._thresholds.checkpointCreation;
    }

    if (metrics.operationName.includes('summary')) {
      return this._thresholds.summaryGeneration;
    }

    if (metrics.operationName.includes('continuation')) {
      return this._thresholds.continuationSetup;
    }

    return this._thresholds.memoryUsage;
  }
}

/**
 * Get default performance monitor instance
 * NOTE: Use PerformanceMonitor.getInstance() directly instead of this export
 * to avoid module initialization order issues during bundling.
 */
// export const performanceMonitor = PerformanceMonitor.getInstance();
