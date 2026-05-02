/**
 * Refinement Engine - Enables iterative improvement of spec documents
 * Handles refinement workflows and document improvement
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ImpactAnalyzer } from './ImpactAnalyzer';
import { VersionManager } from './VersionManager';
import { FileOperationError } from './errors';
import { RefinementResult } from './types';

/**
 * Interface for AI Client (to be implemented by actual OllamaClient)
 */
export interface IAIClient {
  refineContent(content: string, prompt: string): Promise<string>;
}

/**
 * Refinement Engine for iterative spec improvement
 */
export class RefinementEngine extends EventEmitter {
  private _versionManager: VersionManager;
  private _impactAnalyzer: ImpactAnalyzer;
  private _aiClient: IAIClient;
  private _specPath: string;

  constructor(
    specPath: string,
    versionManager: VersionManager,
    impactAnalyzer: ImpactAnalyzer,
    aiClient: IAIClient
  ) {
    super();
    this._specPath = specPath;
    this._versionManager = versionManager;
    this._impactAnalyzer = impactAnalyzer;
    this._aiClient = aiClient;
  }

  /**
   * Refine requirements document
   *
   * Requirements: FR3.2
   *
   * Implements complete refinement workflow:
   * 1. Read current content
   * 2. Create version snapshot
   * 3. Use AI to refine content
   * 4. Preserve existing content structure
   * 5. Write refined content
   * 6. Analyze impact on dependent documents
   * 7. Suggest updates to dependent documents
   */
  public async refineRequirements(refinementPrompt: string): Promise<RefinementResult> {
    const requirementsPath = path.join(this._specPath, 'requirements.md');

    try {
      // Read current requirements
      const originalContent = await fs.readFile(requirementsPath, 'utf8');

      // Create version BEFORE refinement (FR3.1)
      const version = await this._versionManager.createVersion(
        requirementsPath,
        `Refinement: ${refinementPrompt.substring(0, 50)}...`,
        'user'
      );

      this.emit('refinement-started', {
        document: 'requirements.md',
        versionId: version.id,
        timestamp: new Date(),
      });

      // Use AI to refine content while preserving structure (FR3.2)
      const refinedContent = await this._refineContentWithPreservation(
        originalContent,
        refinementPrompt,
        'requirements'
      );

      // Write refined content
      await fs.writeFile(requirementsPath, refinedContent, 'utf8');

      // Analyze impact on dependent documents (FR3.3)
      const impact = await this._impactAnalyzer.analyzeRequirementChanges(
        originalContent,
        refinedContent
      );

      // Generate update suggestions for dependent documents (FR3.3)
      const updateSuggestions = await this._impactAnalyzer.suggestUpdates(impact);

      // Generate change summary with highlights (FR3.2)
      const changes_list = this._generateChangeList(originalContent, refinedContent);
      const highlights = this._highlightChanges(originalContent, refinedContent);

      const result: RefinementResult = {
        success: true,
        originalContent,
        refinedContent,
        changes: changes_list,
        highlights,
        versionId: version.id,
        impact,
        updateSuggestions,
        timestamp: new Date(),
      };

      this.emit('requirements-refined', {
        versionId: version.id,
        changeCount: changes_list.length,
        impactSeverity: impact.severity,
        affectedDocuments: impact.affectedDocuments,
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      this.emit('refinement-failed', {
        document: 'requirements.md',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      throw new FileOperationError(
        requirementsPath,
        'refine-requirements',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Refine design document
   *
   * Requirements: FR3.2
   *
   * Implements complete refinement workflow with impact analysis
   */
  public async refineDesign(refinementPrompt: string): Promise<RefinementResult> {
    const designPath = path.join(this._specPath, 'design.md');

    try {
      // Read current design
      const originalContent = await fs.readFile(designPath, 'utf8');

      // Create version BEFORE refinement
      const version = await this._versionManager.createVersion(
        designPath,
        `Refinement: ${refinementPrompt.substring(0, 50)}...`,
        'user'
      );

      this.emit('refinement-started', {
        document: 'design.md',
        versionId: version.id,
        timestamp: new Date(),
      });

      // Use AI to refine content while preserving structure
      const refinedContent = await this._refineContentWithPreservation(
        originalContent,
        refinementPrompt,
        'design'
      );

      // Write refined content
      await fs.writeFile(designPath, refinedContent, 'utf8');

      // Analyze impact on dependent documents
      const impact = await this._impactAnalyzer.analyzeDesignChanges(
        originalContent,
        refinedContent
      );

      // Generate update suggestions
      const updateSuggestions = await this._impactAnalyzer.suggestUpdates(impact);

      // Generate change summary with highlights
      const changes_list = this._generateChangeList(originalContent, refinedContent);
      const highlights = this._highlightChanges(originalContent, refinedContent);

      const result: RefinementResult = {
        success: true,
        originalContent,
        refinedContent,
        changes: changes_list,
        highlights,
        versionId: version.id,
        impact,
        updateSuggestions,
        timestamp: new Date(),
      };

      this.emit('design-refined', {
        versionId: version.id,
        changeCount: changes_list.length,
        impactSeverity: impact.severity,
        affectedDocuments: impact.affectedDocuments,
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      this.emit('refinement-failed', {
        document: 'design.md',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      throw new FileOperationError(
        designPath,
        'refine-design',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Refine tasks document
   *
   * Requirements: FR3.2
   *
   * Implements complete refinement workflow
   */
  public async refineTasks(refinementPrompt: string): Promise<RefinementResult> {
    const tasksPath = path.join(this._specPath, 'tasks.md');

    try {
      // Read current tasks
      const originalContent = await fs.readFile(tasksPath, 'utf8');

      // Create version BEFORE refinement
      const version = await this._versionManager.createVersion(
        tasksPath,
        `Refinement: ${refinementPrompt.substring(0, 50)}...`,
        'user'
      );

      this.emit('refinement-started', {
        document: 'tasks.md',
        versionId: version.id,
        timestamp: new Date(),
      });

      // Use AI to refine content while preserving structure
      const refinedContent = await this._refineContentWithPreservation(
        originalContent,
        refinementPrompt,
        'tasks'
      );

      // Write refined content
      await fs.writeFile(tasksPath, refinedContent, 'utf8');

      // Generate change summary with highlights
      const changes_list = this._generateChangeList(originalContent, refinedContent);
      const highlights = this._highlightChanges(originalContent, refinedContent);

      const result: RefinementResult = {
        success: true,
        originalContent,
        refinedContent,
        changes: changes_list,
        highlights,
        versionId: version.id,
        timestamp: new Date(),
      };

      this.emit('tasks-refined', {
        versionId: version.id,
        changeCount: changes_list.length,
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      this.emit('refinement-failed', {
        document: 'tasks.md',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      throw new FileOperationError(
        tasksPath,
        'refine-tasks',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Generate list of changes between two versions
   */
  private _generateChangeList(oldContent: string, newContent: string): string[] {
    const changes: string[] = [];
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    // Detect line count changes
    if (oldLines.length !== newLines.length) {
      changes.push(`Line count changed from ${oldLines.length} to ${newLines.length}`);
    }

    // Find added lines
    for (let i = 0; i < newLines.length; i++) {
      if (i >= oldLines.length || !oldLines.includes(newLines[i])) {
        if (newLines[i].trim().length > 0) {
          changes.push(`Added line ${i + 1}: ${newLines[i].substring(0, 60)}...`);
        }
      }
    }

    // Find removed lines
    for (let i = 0; i < oldLines.length; i++) {
      if (!newLines.includes(oldLines[i]) && oldLines[i].trim().length > 0) {
        changes.push(`Removed line ${i + 1}: ${oldLines[i].substring(0, 60)}...`);
      }
    }

    // Find modified lines
    for (let i = 0; i < Math.min(oldLines.length, newLines.length); i++) {
      if (oldLines[i] !== newLines[i] && oldLines[i].trim().length > 0) {
        changes.push(`Modified line ${i + 1}`);
      }
    }

    return changes;
  }

  /**
   * Refine content while preserving existing structure
   *
   * Requirements: FR3.2 - Preserve existing content during refinement
   *
   * @param originalContent - Original document content
   * @param refinementPrompt - User's refinement instructions
   * @param documentType - Type of document being refined
   * @returns Refined content with preserved structure
   */
  private async _refineContentWithPreservation(
    originalContent: string,
    refinementPrompt: string,
    documentType: 'requirements' | 'design' | 'tasks'
  ): Promise<string> {
    // Create enhanced prompt that emphasizes preservation
    const enhancedPrompt = `
${refinementPrompt}

IMPORTANT INSTRUCTIONS:
- Preserve the existing document structure and formatting
- Keep all section headers and organization intact
- Maintain markdown formatting conventions
- Only modify content as requested in the refinement prompt
- Do not remove existing content unless explicitly requested
- Preserve all requirement IDs, design component names, and task IDs
- Keep all traceability references intact
`;

    // Use AI client to refine with preservation instructions
    const refinedContent = await this._aiClient.refineContent(originalContent, enhancedPrompt);

    return refinedContent;
  }

  /**
   * Highlight changes between two versions
   *
   * Requirements: FR3.2 - Highlight changes made during refinement
   *
   * @param oldContent - Original content
   * @param newContent - Refined content
   * @returns Array of highlighted changes with line numbers and context
   */
  private _highlightChanges(
    oldContent: string,
    newContent: string
  ): Array<{
    type: 'added' | 'removed' | 'modified';
    lineNumber: number;
    oldText?: string;
    newText?: string;
    context: string;
  }> {
    const highlights: Array<{
      type: 'added' | 'removed' | 'modified';
      lineNumber: number;
      oldText?: string;
      newText?: string;
      context: string;
    }> = [];

    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    // Track added lines
    for (let i = 0; i < newLines.length; i++) {
      if (i >= oldLines.length || !oldLines.includes(newLines[i])) {
        if (newLines[i].trim().length > 0) {
          highlights.push({
            type: 'added',
            lineNumber: i + 1,
            newText: newLines[i],
            context: this._getContext(newLines, i),
          });
        }
      }
    }

    // Track removed lines
    for (let i = 0; i < oldLines.length; i++) {
      if (!newLines.includes(oldLines[i]) && oldLines[i].trim().length > 0) {
        highlights.push({
          type: 'removed',
          lineNumber: i + 1,
          oldText: oldLines[i],
          context: this._getContext(oldLines, i),
        });
      }
    }

    // Track modified lines
    for (let i = 0; i < Math.min(oldLines.length, newLines.length); i++) {
      if (oldLines[i] !== newLines[i] && oldLines[i].trim().length > 0) {
        highlights.push({
          type: 'modified',
          lineNumber: i + 1,
          oldText: oldLines[i],
          newText: newLines[i],
          context: this._getContext(newLines, i),
        });
      }
    }

    return highlights;
  }

  /**
   * Get context around a line (previous and next lines)
   */
  private _getContext(lines: string[], lineIndex: number): string {
    const contextLines: string[] = [];

    // Add previous line if exists
    if (lineIndex > 0) {
      contextLines.push(lines[lineIndex - 1]);
    }

    // Add current line
    contextLines.push(lines[lineIndex]);

    // Add next line if exists
    if (lineIndex < lines.length - 1) {
      contextLines.push(lines[lineIndex + 1]);
    }

    return contextLines.join('\n');
  }
}
