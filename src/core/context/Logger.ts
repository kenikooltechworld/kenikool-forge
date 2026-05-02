/**
 * Structured Logger for Context-Aware Agent System
 *
 * Provides structured logging with appropriate log levels and context information.
 * Integrates with all context management components for comprehensive monitoring.
 *
 * Requirements: 13.6
 */

export type LogLevel = 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'TRACE';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  component: string;
  operation: string;
  message: string;
  context?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  performance?: {
    duration?: number;
    memoryUsage?: number;
    tokenCount?: number;
  };
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  maxEntries: number;
}

/**
 * Structured Logger Class
 *
 * Provides centralized logging for all context management operations.
 */
export class Logger {
  private static instance: Logger | null = null;
  private _config: LoggerConfig;
  private _entries: LogEntry[] = [];
  private _levelPriority: Record<LogLevel, number> = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3,
    TRACE: 4,
  };

  /**
   * Constructor (private for singleton)
   */
  private constructor(config: LoggerConfig) {
    this._config = config;
  }

  /**
   * Get logger instance (singleton)
   */
  public static getInstance(config?: LoggerConfig): Logger {
    if (!Logger.instance) {
      const defaultConfig: LoggerConfig = {
        level: 'INFO',
        enableConsole: true,
        enableFile: false,
        maxEntries: 1000,
      };
      Logger.instance = new Logger(config || defaultConfig);
    }
    return Logger.instance;
  }

  /**
   * Log error message
   */
  public error(
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>,
    error?: Error
  ): void {
    this._log('ERROR', component, operation, message, context, error);
  }

  /**
   * Log warning message
   */
  public warn(
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>
  ): void {
    this._log('WARN', component, operation, message, context);
  }

  /**
   * Log info message
   */
  public info(
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>
  ): void {
    this._log('INFO', component, operation, message, context);
  }

  /**
   * Log debug message
   */
  public debug(
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>
  ): void {
    this._log('DEBUG', component, operation, message, context);
  }

  /**
   * Log trace message
   */
  public trace(
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>
  ): void {
    this._log('TRACE', component, operation, message, context);
  }

  /**
   * Log budget operation
   */
  public logBudgetOperation(
    operation: string,
    message: string,
    context: {
      modelId?: string;
      currentTokens?: number;
      workBudget?: number;
      percentageUsed?: number;
      thresholdReached?: string;
      duration?: number;
    }
  ): void {
    this._log('INFO', 'ContextBudgetManager', operation, message, context, undefined, {
      duration: context.duration,
      tokenCount: context.currentTokens,
    });
  }

  /**
   * Log checkpoint operation
   */
  public logCheckpointOperation(
    operation: string,
    message: string,
    context: {
      checkpointId?: string;
      conversationId?: string;
      tokenUsage?: number;
      estimatedCompletion?: number;
      duration?: number;
      memoryUsage?: number;
    }
  ): void {
    this._log('INFO', 'CheckpointManager', operation, message, context, undefined, {
      duration: context.duration,
      memoryUsage: context.memoryUsage,
      tokenCount: context.tokenUsage,
    });
  }

  /**
   * Log summary operation
   */
  public logSummaryOperation(
    operation: string,
    message: string,
    context: {
      checkpointId?: string;
      summaryTokens?: number;
      availableTokens?: number;
      budgetUsed?: number;
      duration?: number;
    }
  ): void {
    this._log('INFO', 'SummaryGenerator', operation, message, context, undefined, {
      duration: context.duration,
      tokenCount: context.summaryTokens,
    });
  }

  /**
   * Log continuation operation
   */
  public logContinuationOperation(
    operation: string,
    message: string,
    context: {
      originalConversationId?: string;
      newConversationId?: string;
      checkpointId?: string;
      continuationCount?: number;
      mode?: string;
      duration?: number;
    }
  ): void {
    this._log('INFO', 'ContinuationManager', operation, message, context, undefined, {
      duration: context.duration,
    });
  }

  /**
   * Log threshold event
   */
  public logThresholdEvent(
    thresholdType: string,
    message: string,
    context: {
      currentTokens: number;
      threshold: number;
      percentageUsed: number;
      modelId: string;
      conversationId?: string;
    }
  ): void {
    this._log('WARN', 'ContextBudgetManager', `threshold-${thresholdType}`, message, context);
  }

  /**
   * Log performance metrics
   */
  public logPerformance(
    component: string,
    operation: string,
    duration: number,
    context?: Record<string, any>
  ): void {
    this._log(
      'DEBUG',
      component,
      `${operation}-performance`,
      `Operation completed in ${duration}ms`,
      context,
      undefined,
      {
        duration,
      }
    );
  }

  /**
   * Get recent log entries
   */
  public getRecentEntries(count: number = 100): LogEntry[] {
    return this._entries.slice(-count);
  }

  /**
   * Get entries by level
   */
  public getEntriesByLevel(level: LogLevel): LogEntry[] {
    return this._entries.filter(entry => entry.level === level);
  }

  /**
   * Get entries by component
   */
  public getEntriesByComponent(component: string): LogEntry[] {
    return this._entries.filter(entry => entry.component === component);
  }

  /**
   * Clear log entries
   */
  public clearEntries(): void {
    this._entries = [];
  }

  /**
   * Update logger configuration
   */
  public updateConfig(config: Partial<LoggerConfig>): void {
    this._config = { ...this._config, ...config };
  }

  /**
   * Export logs as JSON
   */
  public exportLogs(): string {
    return JSON.stringify(this._entries, null, 2);
  }

  /**
   * Get log statistics
   */
  public getStatistics(): {
    totalEntries: number;
    entriesByLevel: Record<LogLevel, number>;
    entriesByComponent: Record<string, number>;
    recentErrors: LogEntry[];
  } {
    const entriesByLevel: Record<LogLevel, number> = {
      ERROR: 0,
      WARN: 0,
      INFO: 0,
      DEBUG: 0,
      TRACE: 0,
    };

    const entriesByComponent: Record<string, number> = {};

    for (const entry of this._entries) {
      entriesByLevel[entry.level]++;
      entriesByComponent[entry.component] = (entriesByComponent[entry.component] || 0) + 1;
    }

    const recentErrors = this._entries.filter(entry => entry.level === 'ERROR').slice(-10);

    return {
      totalEntries: this._entries.length,
      entriesByLevel,
      entriesByComponent,
      recentErrors,
    };
  }

  /**
   * Core logging method
   */
  private _log(
    level: LogLevel,
    component: string,
    operation: string,
    message: string,
    context?: Record<string, any>,
    error?: Error,
    performance?: { duration?: number; memoryUsage?: number; tokenCount?: number }
  ): void {
    // Check if log level is enabled
    if (this._levelPriority[level] > this._levelPriority[this._config.level]) {
      return;
    }

    // Create log entry
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      component,
      operation,
      message,
      context,
      performance,
    };

    // Add error information if provided
    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    // Add to entries array
    this._entries.push(entry);

    // Maintain max entries limit
    if (this._entries.length > this._config.maxEntries) {
      this._entries = this._entries.slice(-this._config.maxEntries);
    }

    // Output to console if enabled
    if (this._config.enableConsole) {
      this._outputToConsole(entry);
    }
  }

  /**
   * Output log entry to console
   */
  private _outputToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp;
    const prefix = `[${timestamp}] [${entry.level}] [${entry.component}:${entry.operation}]`;
    const message = entry.message;

    // Choose console method based on level
    switch (entry.level) {
      case 'ERROR':
        console.error(prefix, message, entry.context || '', entry.error || '');
        break;
      case 'WARN':
        console.warn(prefix, message, entry.context || '');
        break;
      case 'INFO':
        console.info(prefix, message, entry.context || '');
        break;
      case 'DEBUG':
        console.debug(prefix, message, entry.context || '');
        break;
      case 'TRACE':
        console.trace(prefix, message, entry.context || '');
        break;
    }

    // Log performance metrics if available
    if (entry.performance) {
      const perfInfo = [];
      if (entry.performance.duration !== undefined) {
        perfInfo.push(`${entry.performance.duration}ms`);
      }
      if (entry.performance.memoryUsage !== undefined) {
        perfInfo.push(`${Math.round(entry.performance.memoryUsage / 1024 / 1024)}MB`);
      }
      if (entry.performance.tokenCount !== undefined) {
        perfInfo.push(`${entry.performance.tokenCount} tokens`);
      }

      if (perfInfo.length > 0) {
        console.debug(`${prefix} Performance: ${perfInfo.join(', ')}`);
      }
    }
  }
}

/**
 * Get default logger instance
 * Use Logger.getInstance() directly instead of this export.
 */
// export const logger = Logger.getInstance();
