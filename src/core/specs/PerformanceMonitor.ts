/**
 * Performance Monitor - Tracks and reports performance metrics
 * Monitors memory usage, CPU, execution time, and other performance indicators
 * Implements NFR1: Performance monitoring and optimization
 */

import { EventEmitter } from 'events';

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  timestamp: Date;
  memoryUsage: MemoryMetrics;
  executionMetrics: ExecutionMetrics;
  taskMetrics: TaskMetrics;
  systemMetrics: SystemMetrics;
}

/**
 * Memory metrics
 */
export interface MemoryMetrics {
  heapUsed: number; // bytes
  heapTotal: number; // bytes
  heapLimit: number; // bytes
  external: number; // bytes
  rss: number; // bytes (resident set size)
  percentageUsed: number; // 0-100
}

/**
 * Execution metrics
 */
export interface ExecutionMetrics {
  totalExecutionTime: number; // ms
  averageTaskDuration: number; // ms
  minTaskDuration: number; // ms
  maxTaskDuration: number; // ms
  tasksPerSecond: number;
}

/**
 * Task metrics
 */
export interface TaskMetrics {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  successRate: number; // 0-100
  averageRetries: number;
}

/**
 * System metrics
 */
export interface SystemMetrics {
  uptime: number; // ms
  cpuUsage: number; // 0-100 (estimated)
  eventLoopLag: number; // ms
  gcCount: number;
  gcDuration: number; // ms
}

/**
 * Performance threshold
 */
export interface PerformanceThreshold {
  name: string;
  metric: keyof PerformanceMetrics;
  threshold: number;
  operator: '>' | '<' | '==' | '!=' | '>=' | '<=';
  severity: 'warning' | 'error' | 'critical';
}

/**
 * Performance alert
 */
export interface PerformanceAlert {
  timestamp: Date;
  threshold: PerformanceThreshold;
  currentValue: number;
  message: string;
}

/**
 * Performance Monitor
 */
export class PerformanceMonitor extends EventEmitter {
  private _metrics: PerformanceMetrics[] = [];
  private _taskDurations: number[] = [];
  private _taskRetries: number[] = [];
  private _startTime: number = Date.now();
  private _completedTasks: number = 0;
  private _failedTasks: number = 0;
  private _totalTasks: number = 0;
  private _thresholds: PerformanceThreshold[] = [];
  private _monitoringInterval: NodeJS.Timeout | null = null;
  private _lastEventLoopCheck: number = Date.now();
  private _eventLoopLag: number = 0;
  private _gcCount: number = 0;
  private _gcDuration: number = 0;

  constructor() {
    super();
    this._setupDefaultThresholds();
    this._setupGCTracking();
  }

  /**
   * Start monitoring
   */
  public startMonitoring(intervalMs: number = 1000): void {
    if (this._monitoringInterval) {
      return; // Already monitoring
    }

    this._monitoringInterval = setInterval(() => {
      this._collectMetrics();
    }, intervalMs);

    this.emit('monitoring-started', {
      intervalMs,
      timestamp: new Date(),
    });
  }

  /**
   * Stop monitoring
   */
  public stopMonitoring(): void {
    if (this._monitoringInterval) {
      clearInterval(this._monitoringInterval);
      this._monitoringInterval = null;
    }

    this.emit('monitoring-stopped', {
      timestamp: new Date(),
    });
  }

  /**
   * Collect metrics
   */
  private _collectMetrics(): void {
    const metrics: PerformanceMetrics = {
      timestamp: new Date(),
      memoryUsage: this._getMemoryMetrics(),
      executionMetrics: this._getExecutionMetrics(),
      taskMetrics: this._getTaskMetrics(),
      systemMetrics: this._getSystemMetrics(),
    };

    this._metrics.push(metrics);

    // Keep only last 1000 metrics
    if (this._metrics.length > 1000) {
      this._metrics.shift();
    }

    // Check thresholds
    this._checkThresholds(metrics);

    this.emit('metrics-collected', metrics);
  }

  /**
   * Get memory metrics
   */
  private _getMemoryMetrics(): MemoryMetrics {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      const usage = process.memoryUsage();
      const heapUsed = usage.heapUsed;
      const heapTotal = usage.heapTotal;
      const heapLimit = (usage as any).heapLimit || heapTotal * 2;

      return {
        heapUsed,
        heapTotal,
        heapLimit,
        external: usage.external,
        rss: usage.rss,
        percentageUsed: (heapUsed / heapLimit) * 100,
      };
    }

    // Browser environment
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      const memory = (performance as any).memory;
      return {
        heapUsed: memory.usedJSHeapSize,
        heapTotal: memory.totalJSHeapSize,
        heapLimit: memory.jsHeapSizeLimit,
        external: 0,
        rss: memory.totalJSHeapSize,
        percentageUsed: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100,
      };
    }

    // Fallback
    return {
      heapUsed: 0,
      heapTotal: 0,
      heapLimit: 0,
      external: 0,
      rss: 0,
      percentageUsed: 0,
    };
  }

  /**
   * Get execution metrics
   */
  private _getExecutionMetrics(): ExecutionMetrics {
    const totalExecutionTime = Date.now() - this._startTime;
    const averageTaskDuration =
      this._taskDurations.length > 0
        ? this._taskDurations.reduce((a, b) => a + b, 0) / this._taskDurations.length
        : 0;
    const minTaskDuration = this._taskDurations.length > 0 ? Math.min(...this._taskDurations) : 0;
    const maxTaskDuration = this._taskDurations.length > 0 ? Math.max(...this._taskDurations) : 0;
    const tasksPerSecond =
      totalExecutionTime > 0 ? (this._completedTasks / totalExecutionTime) * 1000 : 0;

    return {
      totalExecutionTime,
      averageTaskDuration,
      minTaskDuration,
      maxTaskDuration,
      tasksPerSecond,
    };
  }

  /**
   * Get task metrics
   */
  private _getTaskMetrics(): TaskMetrics {
    const successRate = this._totalTasks > 0 ? (this._completedTasks / this._totalTasks) * 100 : 0;
    const averageRetries =
      this._taskRetries.length > 0
        ? this._taskRetries.reduce((a, b) => a + b, 0) / this._taskRetries.length
        : 0;

    return {
      totalTasks: this._totalTasks,
      completedTasks: this._completedTasks,
      failedTasks: this._failedTasks,
      successRate,
      averageRetries,
    };
  }

  /**
   * Get system metrics
   */
  private _getSystemMetrics(): SystemMetrics {
    const uptime = Date.now() - this._startTime;
    const eventLoopLag = this._measureEventLoopLag();

    return {
      uptime,
      cpuUsage: this._estimateCpuUsage(),
      eventLoopLag,
      gcCount: this._gcCount,
      gcDuration: this._gcDuration,
    };
  }

  /**
   * Measure event loop lag
   */
  private _measureEventLoopLag(): number {
    const now = Date.now();
    const lag = now - this._lastEventLoopCheck - 1000; // Assuming 1s interval
    this._lastEventLoopCheck = now;
    this._eventLoopLag = Math.max(0, lag);
    return this._eventLoopLag;
  }

  /**
   * Estimate CPU usage
   */
  private _estimateCpuUsage(): number {
    // Rough estimation based on event loop lag
    // In production, would use more sophisticated methods
    return Math.min(100, this._eventLoopLag / 10);
  }

  /**
   * Setup GC tracking
   */
  private _setupGCTracking(): void {
    if (typeof process !== 'undefined' && process.on) {
      try {
        process.on('beforeExit', () => {
          // GC tracking would be set up here with proper instrumentation
        });
      } catch {
        // GC tracking not available
      }
    }
  }

  /**
   * Record task duration
   */
  public recordTaskDuration(duration: number): void {
    this._taskDurations.push(duration);
    this._completedTasks++;
    this._totalTasks++;

    this.emit('task-duration-recorded', {
      duration,
      averageDuration: this._taskDurations.reduce((a, b) => a + b, 0) / this._taskDurations.length,
      timestamp: new Date(),
    });
  }

  /**
   * Record task failure
   */
  public recordTaskFailure(): void {
    this._failedTasks++;
    this._totalTasks++;

    this.emit('task-failure-recorded', {
      failedTasks: this._failedTasks,
      totalTasks: this._totalTasks,
      timestamp: new Date(),
    });
  }

  /**
   * Record task retry
   */
  public recordTaskRetry(retryCount: number): void {
    this._taskRetries.push(retryCount);

    this.emit('task-retry-recorded', {
      retryCount,
      averageRetries: this._taskRetries.reduce((a, b) => a + b, 0) / this._taskRetries.length,
      timestamp: new Date(),
    });
  }

  /**
   * Add performance threshold
   */
  public addThreshold(threshold: PerformanceThreshold): void {
    this._thresholds.push(threshold);
  }

  /**
   * Remove performance threshold
   */
  public removeThreshold(name: string): void {
    this._thresholds = this._thresholds.filter(t => t.name !== name);
  }

  /**
   * Check thresholds
   */
  private _checkThresholds(metrics: PerformanceMetrics): void {
    this._thresholds.forEach(threshold => {
      let currentValue: number = 0;

      // Extract value based on metric path
      const parts = threshold.metric.split('.');
      let obj: any = metrics;
      for (const part of parts) {
        obj = obj[part];
      }
      currentValue = obj;

      // Check threshold
      let exceeded = false;
      switch (threshold.operator) {
        case '>':
          exceeded = currentValue > threshold.threshold;
          break;
        case '<':
          exceeded = currentValue < threshold.threshold;
          break;
        case '==':
          exceeded = currentValue === threshold.threshold;
          break;
        case '!=':
          exceeded = currentValue !== threshold.threshold;
          break;
        case '>=':
          exceeded = currentValue >= threshold.threshold;
          break;
        case '<=':
          exceeded = currentValue <= threshold.threshold;
          break;
      }

      if (exceeded) {
        const alert: PerformanceAlert = {
          timestamp: new Date(),
          threshold,
          currentValue,
          message: `Performance alert: ${threshold.name} (${currentValue} ${threshold.operator} ${threshold.threshold})`,
        };

        this.emit('threshold-exceeded', alert);

        if (threshold.severity === 'critical') {
          this.emit('critical-alert', alert);
        }
      }
    });
  }

  /**
   * Setup default thresholds
   */
  private _setupDefaultThresholds(): void {
    this.addThreshold({
      name: 'High Memory Usage',
      metric: 'memoryUsage.percentageUsed' as any,
      threshold: 80,
      operator: '>',
      severity: 'warning',
    });

    this.addThreshold({
      name: 'Critical Memory Usage',
      metric: 'memoryUsage.percentageUsed' as any,
      threshold: 95,
      operator: '>',
      severity: 'critical',
    });

    this.addThreshold({
      name: 'High Event Loop Lag',
      metric: 'systemMetrics.eventLoopLag' as any,
      threshold: 100,
      operator: '>',
      severity: 'warning',
    });

    this.addThreshold({
      name: 'Low Success Rate',
      metric: 'taskMetrics.successRate' as any,
      threshold: 50,
      operator: '<',
      severity: 'error',
    });
  }

  /**
   * Get current metrics
   */
  public getCurrentMetrics(): PerformanceMetrics | null {
    return this._metrics.length > 0 ? this._metrics[this._metrics.length - 1] : null;
  }

  /**
   * Get metrics history
   */
  public getMetricsHistory(limit: number = 100): PerformanceMetrics[] {
    return this._metrics.slice(-limit);
  }

  /**
   * Get average metrics
   */
  public getAverageMetrics(): Partial<PerformanceMetrics> | null {
    if (this._metrics.length === 0) {
      return null;
    }

    const avgMemory: MemoryMetrics = {
      heapUsed:
        this._metrics.reduce((sum, m) => sum + m.memoryUsage.heapUsed, 0) / this._metrics.length,
      heapTotal:
        this._metrics.reduce((sum, m) => sum + m.memoryUsage.heapTotal, 0) / this._metrics.length,
      heapLimit:
        this._metrics.reduce((sum, m) => sum + m.memoryUsage.heapLimit, 0) / this._metrics.length,
      external:
        this._metrics.reduce((sum, m) => sum + m.memoryUsage.external, 0) / this._metrics.length,
      rss: this._metrics.reduce((sum, m) => sum + m.memoryUsage.rss, 0) / this._metrics.length,
      percentageUsed:
        this._metrics.reduce((sum, m) => sum + m.memoryUsage.percentageUsed, 0) /
        this._metrics.length,
    };

    return {
      memoryUsage: avgMemory,
    };
  }

  /**
   * Reset metrics
   */
  public reset(): void {
    this._metrics = [];
    this._taskDurations = [];
    this._taskRetries = [];
    this._startTime = Date.now();
    this._completedTasks = 0;
    this._failedTasks = 0;
    this._totalTasks = 0;
    this._eventLoopLag = 0;
    this._gcCount = 0;
    this._gcDuration = 0;

    this.emit('metrics-reset', {
      timestamp: new Date(),
    });
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    this.stopMonitoring();
    this.reset();
  }
}
