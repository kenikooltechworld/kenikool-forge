/**
 * State Recovery Manager - Maintains execution state across restarts
 * Implements NFR2 AC3 & AC4: Prevent data corruption and maintain state across restarts
 */

import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';
import { ExecutionState } from './types';

/**
 * Recovery checkpoint
 */
export interface RecoveryCheckpoint {
  id: string;
  timestamp: Date;
  executionState: ExecutionState;
  taskResults: Record<string, unknown>;
  metadata: Record<string, unknown>;
  checksum: string;
}

/**
 * Recovery options
 */
export interface RecoveryOptions {
  checkpointIntervalMs?: number;
  maxCheckpoints?: number;
  enableAutoRecovery?: boolean;
  recoveryDir?: string;
}

/**
 * State Recovery Manager
 */
export class StateRecoveryManager extends EventEmitter {
  private _checkpoints: RecoveryCheckpoint[] = [];
  private _currentCheckpoint: RecoveryCheckpoint | null = null;
  private _checkpointInterval: NodeJS.Timeout | null = null;
  private _recoveryDir: string;
  private _options: Required<RecoveryOptions>;
  private _lastCheckpointTime: number = 0;

  constructor(recoveryDir: string, options: RecoveryOptions = {}) {
    super();

    this._recoveryDir = recoveryDir;
    this._options = {
      checkpointIntervalMs: 30000, // 30 seconds
      maxCheckpoints: 10,
      enableAutoRecovery: true,
      recoveryDir,
      ...options,
    };

    this._initializeRecoveryDir();
  }

  /**
   * Initialize recovery directory
   */
  private async _initializeRecoveryDir(): Promise<void> {
    try {
      await fs.mkdir(this._recoveryDir, { recursive: true });

      this.emit('recovery-dir-initialized', {
        path: this._recoveryDir,
        timestamp: new Date(),
      });
    } catch (error) {
      this.emit('recovery-dir-init-failed', {
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });
    }
  }

  /**
   * Start automatic checkpointing
   */
  public startAutoCheckpointing(): void {
    if (this._checkpointInterval) {
      return; // Already running
    }

    this._checkpointInterval = setInterval(() => {
      this._performAutoCheckpoint();
    }, this._options.checkpointIntervalMs);

    this.emit('auto-checkpointing-started', {
      intervalMs: this._options.checkpointIntervalMs,
      timestamp: new Date(),
    });
  }

  /**
   * Stop automatic checkpointing
   */
  public stopAutoCheckpointing(): void {
    if (this._checkpointInterval) {
      clearInterval(this._checkpointInterval);
      this._checkpointInterval = null;
    }

    this.emit('auto-checkpointing-stopped', {
      timestamp: new Date(),
    });
  }

  /**
   * Perform automatic checkpoint
   */
  private async _performAutoCheckpoint(): Promise<void> {
    if (!this._currentCheckpoint) {
      return;
    }

    try {
      await this._saveCheckpoint(this._currentCheckpoint);
    } catch (error) {
      this.emit('checkpoint-save-failed', {
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });
    }
  }

  /**
   * Create checkpoint
   */
  public async createCheckpoint(
    executionState: ExecutionState,
    taskResults: Record<string, unknown>,
    metadata: Record<string, unknown> = {}
  ): Promise<RecoveryCheckpoint> {
    const checkpoint: RecoveryCheckpoint = {
      id: `checkpoint-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      executionState,
      taskResults,
      metadata,
      checksum: '', // Will be calculated
    };

    // Calculate checksum
    checkpoint.checksum = this._calculateChecksum(checkpoint);

    // Store checkpoint
    this._checkpoints.push(checkpoint);
    this._currentCheckpoint = checkpoint;
    this._lastCheckpointTime = Date.now();

    // Maintain max checkpoints
    if (this._checkpoints.length > this._options.maxCheckpoints) {
      const removed = this._checkpoints.shift();
      if (removed) {
        await this._deleteCheckpointFile(removed.id);
      }
    }

    // Save checkpoint to disk
    await this._saveCheckpoint(checkpoint);

    this.emit('checkpoint-created', {
      checkpointId: checkpoint.id,
      timestamp: new Date(),
    });

    return checkpoint;
  }

  /**
   * Save checkpoint to disk
   */
  private async _saveCheckpoint(checkpoint: RecoveryCheckpoint): Promise<void> {
    try {
      const filePath = path.join(this._recoveryDir, `${checkpoint.id}.json`);

      const data = {
        ...checkpoint,
        timestamp: checkpoint.timestamp.toISOString(),
      };

      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');

      this.emit('checkpoint-saved', {
        checkpointId: checkpoint.id,
        filePath,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new Error(
        `Failed to save checkpoint: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Load checkpoint from disk
   */
  private async _loadCheckpoint(checkpointId: string): Promise<RecoveryCheckpoint | null> {
    try {
      const filePath = path.join(this._recoveryDir, `${checkpointId}.json`);

      const content = await fs.readFile(filePath, 'utf8');
      const data = JSON.parse(content);

      // Verify checksum
      const checkpoint: RecoveryCheckpoint = {
        ...data,
        timestamp: new Date(data.timestamp),
      };

      const calculatedChecksum = this._calculateChecksum(checkpoint);
      if (calculatedChecksum !== checkpoint.checksum) {
        throw new Error('Checkpoint checksum mismatch - data may be corrupted');
      }

      return checkpoint;
    } catch (error) {
      this.emit('checkpoint-load-failed', {
        checkpointId,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      return null;
    }
  }

  /**
   * Delete checkpoint file
   */
  private async _deleteCheckpointFile(checkpointId: string): Promise<void> {
    try {
      const filePath = path.join(this._recoveryDir, `${checkpointId}.json`);
      await fs.unlink(filePath);
    } catch (error) {
      // Ignore errors when deleting old checkpoints
    }
  }

  /**
   * Get latest checkpoint
   */
  public getLatestCheckpoint(): RecoveryCheckpoint | null {
    return this._currentCheckpoint;
  }

  /**
   * Get all checkpoints
   */
  public getCheckpoints(): RecoveryCheckpoint[] {
    return [...this._checkpoints];
  }

  /**
   * Recover from checkpoint
   */
  public async recoverFromCheckpoint(checkpointId: string): Promise<RecoveryCheckpoint | null> {
    const checkpoint = await this._loadCheckpoint(checkpointId);

    if (checkpoint) {
      this._currentCheckpoint = checkpoint;

      this.emit('recovery-completed', {
        checkpointId,
        timestamp: new Date(),
      });
    }

    return checkpoint;
  }

  /**
   * Recover from latest checkpoint
   */
  public async recoverFromLatest(): Promise<RecoveryCheckpoint | null> {
    if (this._checkpoints.length === 0) {
      return null;
    }

    const latestCheckpoint = this._checkpoints[this._checkpoints.length - 1];
    return this.recoverFromCheckpoint(latestCheckpoint.id);
  }

  /**
   * List available checkpoints
   */
  public async listAvailableCheckpoints(): Promise<RecoveryCheckpoint[]> {
    try {
      const files = await fs.readdir(this._recoveryDir);
      const checkpointFiles = files.filter(f => f.endsWith('.json'));

      const checkpoints: RecoveryCheckpoint[] = [];

      for (const file of checkpointFiles) {
        const checkpointId = file.replace('.json', '');
        const checkpoint = await this._loadCheckpoint(checkpointId);

        if (checkpoint) {
          checkpoints.push(checkpoint);
        }
      }

      // Sort by timestamp descending
      checkpoints.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      return checkpoints;
    } catch (error) {
      this.emit('list-checkpoints-failed', {
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      return [];
    }
  }

  /**
   * Calculate checksum for data integrity verification
   */
  private _calculateChecksum(checkpoint: RecoveryCheckpoint): string {
    // Simple checksum calculation (in production, use crypto.createHash)
    const data = JSON.stringify({
      executionState: checkpoint.executionState,
      taskResults: checkpoint.taskResults,
      metadata: checkpoint.metadata,
    });

    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }

    return Math.abs(hash).toString(16);
  }

  /**
   * Verify checkpoint integrity
   */
  public async verifyCheckpointIntegrity(checkpointId: string): Promise<boolean> {
    try {
      const checkpoint = await this._loadCheckpoint(checkpointId);
      return checkpoint !== null;
    } catch {
      return false;
    }
  }

  /**
   * Clean up old checkpoints
   */
  public async cleanupOldCheckpoints(maxAgeMs: number = 86400000): Promise<number> {
    // Default: 24 hours
    try {
      const files = await fs.readdir(this._recoveryDir);
      const checkpointFiles = files.filter(f => f.endsWith('.json'));

      let deletedCount = 0;
      const now = Date.now();

      for (const file of checkpointFiles) {
        const filePath = path.join(this._recoveryDir, file);
        const stats = await fs.stat(filePath);

        if (now - stats.mtimeMs > maxAgeMs) {
          await fs.unlink(filePath);
          deletedCount++;
        }
      }

      this.emit('cleanup-completed', {
        deletedCount,
        timestamp: new Date(),
      });

      return deletedCount;
    } catch (error) {
      this.emit('cleanup-failed', {
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      return 0;
    }
  }

  /**
   * Get recovery stats
   */
  public getRecoveryStats() {
    return {
      checkpointCount: this._checkpoints.length,
      currentCheckpointId: this._currentCheckpoint?.id || null,
      lastCheckpointTime: this._lastCheckpointTime,
      autoCheckpointingEnabled: this._checkpointInterval !== null,
    };
  }

  /**
   * Cleanup
   */
  public async cleanup(): Promise<void> {
    this.stopAutoCheckpointing();

    this.emit('manager-cleaned-up', {
      timestamp: new Date(),
    });
  }
}
