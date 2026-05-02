/**
 * Version Manager - Manages spec document versioning and change history
 * Handles version creation, comparison, retrieval, and rollback
 */

import * as crypto from 'crypto';
import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { FileOperationError, VersionConflictError } from './errors';
import { DiffLine, Version, VersionDiff } from './types';

/**
 * Version Manager for managing spec document versions
 */
export class VersionManager extends EventEmitter {
  private _versionsDir: string;
  private _versionHistory: Map<string, Version[]> = new Map();

  constructor(specPath: string) {
    super();
    this._versionsDir = path.join(specPath, '.versions');
  }

  /**
   * Initialize version manager
   */
  public async initialize(): Promise<void> {
    try {
      await fs.mkdir(this._versionsDir, { recursive: true });
      this.emit('initialized', { timestamp: new Date() });
    } catch (error) {
      throw new FileOperationError(
        this._versionsDir,
        'initialize',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Create a new version of a file
   */
  public async createVersion(
    filePath: string,
    changeDescription: string,
    author: string = 'system'
  ): Promise<Version> {
    try {
      // Read file content
      const content = await fs.readFile(filePath, 'utf8');

      // Generate version ID
      const versionId = this._generateVersionId();

      // Calculate hash
      const hash = this._calculateHash(content);

      // Create version object
      const version: Version = {
        id: versionId,
        filePath,
        timestamp: new Date(),
        changeDescription,
        content,
        author,
        hash,
      };

      // Create version directory if needed
      const fileName = path.basename(filePath, path.extname(filePath));
      const versionTypeDir = path.join(this._versionsDir, fileName);
      await fs.mkdir(versionTypeDir, { recursive: true });

      // Save version file
      const versionFileName = `${versionId}_${this._formatDate(version.timestamp)}_${this._slugify(changeDescription)}.md`;
      const versionFilePath = path.join(versionTypeDir, versionFileName);

      const versionMetadata = {
        id: version.id,
        timestamp: version.timestamp.toISOString(),
        changeDescription: version.changeDescription,
        author: version.author,
        hash: version.hash,
      };

      const versionContent = `${JSON.stringify(versionMetadata, null, 2)}\n\n---\n\n${content}`;
      await fs.writeFile(versionFilePath, versionContent, 'utf8');

      // Update version history
      if (!this._versionHistory.has(filePath)) {
        this._versionHistory.set(filePath, []);
      }
      this._versionHistory.get(filePath)!.push(version);

      this.emit('version-created', {
        versionId: version.id,
        filePath,
        timestamp: new Date(),
      });

      return version;
    } catch (error) {
      throw new FileOperationError(
        filePath,
        'create-version',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Get version history for a file
   */
  public async getVersionHistory(filePath: string): Promise<Version[]> {
    if (this._versionHistory.has(filePath)) {
      return this._versionHistory.get(filePath)!;
    }

    // Load from disk if not in memory
    try {
      const fileName = path.basename(filePath, path.extname(filePath));
      const versionTypeDir = path.join(this._versionsDir, fileName);

      const versions: Version[] = [];

      try {
        const files = await fs.readdir(versionTypeDir);

        for (const file of files) {
          const versionFilePath = path.join(versionTypeDir, file);
          const content = await fs.readFile(versionFilePath, 'utf8');

          // Parse version metadata
          const [metadataStr, ...contentParts] = content.split('\n\n---\n\n');
          const metadata = JSON.parse(metadataStr);

          versions.push({
            id: metadata.id,
            filePath,
            timestamp: new Date(metadata.timestamp),
            changeDescription: metadata.changeDescription,
            content: contentParts.join('\n\n---\n\n'),
            author: metadata.author,
            hash: metadata.hash,
          });
        }

        // Sort by timestamp
        versions.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

        this._versionHistory.set(filePath, versions);
        return versions;
      } catch {
        // Directory doesn't exist yet
        return [];
      }
    } catch (error) {
      throw new FileOperationError(
        filePath,
        'get-version-history',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Compare two versions
   */
  public async compareVersions(
    filePath: string,
    versionId1: string,
    versionId2: string
  ): Promise<VersionDiff> {
    try {
      const history = await this.getVersionHistory(filePath);

      const version1 = history.find(v => v.id === versionId1);
      const version2 = history.find(v => v.id === versionId2);

      if (!version1 || !version2) {
        throw new VersionConflictError(filePath, 'One or both versions not found');
      }

      const diff = this._generateDiff(version1.content, version2.content);

      return {
        versionId1,
        versionId2,
        additions: diff.additions,
        deletions: diff.deletions,
        modifications: diff.modifications,
        summary: this._generateDiffSummary(diff),
        changeCount: diff.additions.length + diff.deletions.length + diff.modifications.length,
      };
    } catch (error) {
      if (error instanceof VersionConflictError) {
        throw error;
      }

      throw new FileOperationError(
        filePath,
        'compare-versions',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Get a specific version
   */
  public async getVersion(filePath: string, versionId: string): Promise<string> {
    try {
      const history = await this.getVersionHistory(filePath);
      const version = history.find(v => v.id === versionId);

      if (!version) {
        throw new VersionConflictError(filePath, `Version '${versionId}' not found`);
      }

      return version.content;
    } catch (error) {
      if (error instanceof VersionConflictError) {
        throw error;
      }

      throw new FileOperationError(
        filePath,
        'get-version',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Rollback to a previous version
   */
  public async rollbackToVersion(
    filePath: string,
    versionId: string,
    changeDescription: string = 'Rollback'
  ): Promise<void> {
    try {
      // Get the version content
      const content = await this.getVersion(filePath, versionId);

      // Create a new version before rollback
      await this.createVersion(filePath, `${changeDescription} to version ${versionId}`, 'system');

      // Write the rolled-back content
      await fs.writeFile(filePath, content, 'utf8');

      this.emit('version-rolled-back', {
        filePath,
        versionId,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new FileOperationError(
        filePath,
        'rollback-to-version',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Delete old versions (keep only N recent versions)
   */
  public async cleanupOldVersions(filePath: string, keepCount: number = 10): Promise<void> {
    try {
      const history = await this.getVersionHistory(filePath);

      if (history.length <= keepCount) {
        return;
      }

      const toDelete = history.slice(0, history.length - keepCount);

      const fileName = path.basename(filePath, path.extname(filePath));
      const versionTypeDir = path.join(this._versionsDir, fileName);

      for (const version of toDelete) {
        // Find and delete the version file
        const files = await fs.readdir(versionTypeDir);
        const versionFile = files.find(f => f.startsWith(version.id));

        if (versionFile) {
          await fs.unlink(path.join(versionTypeDir, versionFile));
        }
      }

      // Update in-memory history
      this._versionHistory.set(filePath, history.slice(history.length - keepCount));

      this.emit('versions-cleaned-up', {
        filePath,
        deletedCount: toDelete.length,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new FileOperationError(
        filePath,
        'cleanup-old-versions',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Generate version ID
   */
  private _generateVersionId(): string {
    return `v${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculate content hash
   */
  private _calculateHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex').substr(0, 8);
  }

  /**
   * Format date for version filename
   */
  private _formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * Slugify string for filename
   */
  private _slugify(str: string): string {
    return str
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .substr(0, 30);
  }

  /**
   * Generate diff between two versions
   */
  private _generateDiff(
    oldContent: string,
    newContent: string
  ): { additions: DiffLine[]; deletions: DiffLine[]; modifications: DiffLine[] } {
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    const additions: DiffLine[] = [];
    const deletions: DiffLine[] = [];
    const modifications: DiffLine[] = [];

    // Simple diff algorithm (can be enhanced with more sophisticated algorithm)
    const maxLength = Math.max(oldLines.length, newLines.length);

    for (let i = 0; i < maxLength; i++) {
      const oldLine = oldLines[i];
      const newLine = newLines[i];

      if (oldLine === undefined) {
        additions.push({
          lineNumber: i + 1,
          content: newLine,
          type: 'addition',
        });
      } else if (newLine === undefined) {
        deletions.push({
          lineNumber: i + 1,
          content: oldLine,
          type: 'deletion',
        });
      } else if (oldLine !== newLine) {
        modifications.push({
          lineNumber: i + 1,
          content: `${oldLine} → ${newLine}`,
          type: 'modification',
        });
      }
    }

    return { additions, deletions, modifications };
  }

  /**
   * Generate diff summary
   */
  private _generateDiffSummary(diff: {
    additions: DiffLine[];
    deletions: DiffLine[];
    modifications: DiffLine[];
  }): string {
    const addCount = diff.additions.length;
    const delCount = diff.deletions.length;
    const modCount = diff.modifications.length;

    return `+${addCount} -${delCount} ~${modCount}`;
  }
}
