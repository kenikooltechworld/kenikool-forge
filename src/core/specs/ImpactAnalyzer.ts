/**
 * Impact Analyzer - Analyzes impact of changes on dependent documents
 * Handles change detection, impact analysis, and update suggestions
 */

import { EventEmitter } from 'events';
import {
  AffectedComponent,
  DocumentChanges,
  ImpactAnalysis,
  TraceabilityLink,
  TraceabilityMatrix,
  UpdateSuggestion,
} from './types';

/**
 * Impact Analyzer for analyzing document change impacts
 */
export class ImpactAnalyzer extends EventEmitter {
  private _traceabilityMatrix: TraceabilityMatrix;

  constructor(traceabilityMatrix?: TraceabilityMatrix) {
    super();
    this._traceabilityMatrix = traceabilityMatrix || {
      links: [],
      requirements: new Map(),
      designElements: new Map(),
      tasks: new Map(),
    };
  }

  /**
   * Analyze requirement changes
   */
  public async analyzeRequirementChanges(
    oldReqs: string,
    newReqs: string
  ): Promise<ImpactAnalysis> {
    const changes = this._detectChanges(oldReqs, newReqs);
    const affectedComponents = this._findAffectedComponents('requirement', changes);

    const severity = this._calculateSeverity(changes, affectedComponents);

    return {
      changedDocument: 'requirements.md',
      affectedDocuments: ['design.md', 'tasks.md'],
      affectedComponents,
      severity,
      summary: this._generateSummary(changes, affectedComponents),
    };
  }

  /**
   * Analyze design changes
   */
  public async analyzeDesignChanges(oldDesign: string, newDesign: string): Promise<ImpactAnalysis> {
    const changes = this._detectChanges(oldDesign, newDesign);
    const affectedComponents = this._findAffectedComponents('design-element', changes);

    const severity = this._calculateSeverity(changes, affectedComponents);

    return {
      changedDocument: 'design.md',
      affectedDocuments: ['tasks.md'],
      affectedComponents,
      severity,
      summary: this._generateSummary(changes, affectedComponents),
    };
  }

  /**
   * Get affected components
   */
  public getAffectedComponents(changes: DocumentChanges): AffectedComponent[] {
    const changeType = changes.changeType;
    const changes_list = this._detectChanges(changes.oldContent, changes.newContent);

    return this._findAffectedComponents(changeType, changes_list);
  }

  /**
   * Suggest updates for dependent documents
   */
  public async suggestUpdates(impact: ImpactAnalysis): Promise<UpdateSuggestion[]> {
    const suggestions: UpdateSuggestion[] = [];

    for (const component of impact.affectedComponents) {
      if (component.suggestedUpdate) {
        suggestions.push({
          document: impact.changedDocument,
          section: component.name,
          currentContent: '', // Would be populated from actual document
          suggestedContent: component.suggestedUpdate,
          rationale: component.reason,
          priority: impact.severity === 'high' ? 'high' : 'medium',
        });
      }
    }

    this.emit('update-suggestions-generated', {
      suggestionCount: suggestions.length,
      timestamp: new Date(),
    });

    return suggestions;
  }

  /**
   * Add traceability link
   */
  public addTraceabilityLink(link: TraceabilityLink): void {
    this._traceabilityMatrix.links.push(link);
  }

  /**
   * Get traceability links for a component
   */
  public getTraceabilityLinks(componentId: string): TraceabilityLink[] {
    return this._traceabilityMatrix.links.filter(
      link => link.sourceId === componentId || link.targetId === componentId
    );
  }

  /**
   * Detect changes between two versions
   */
  private _detectChanges(oldContent: string, newContent: string): string[] {
    const changes: string[] = [];
    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');

    // Detect added lines
    for (const line of newLines) {
      if (!oldLines.includes(line) && line.trim().length > 0) {
        changes.push(`Added: ${line.substring(0, 50)}`);
      }
    }

    // Detect removed lines
    for (const line of oldLines) {
      if (!newLines.includes(line) && line.trim().length > 0) {
        changes.push(`Removed: ${line.substring(0, 50)}`);
      }
    }

    // Detect modified lines
    for (let i = 0; i < Math.min(oldLines.length, newLines.length); i++) {
      if (oldLines[i] !== newLines[i] && oldLines[i].trim().length > 0) {
        changes.push(`Modified line ${i + 1}`);
      }
    }

    return changes;
  }

  /**
   * Find affected components
   */
  private _findAffectedComponents(changeType: string, changes: string[]): AffectedComponent[] {
    const components: AffectedComponent[] = [];

    // Map changes to affected components based on traceability
    for (const change of changes) {
      // Extract component references from change description
      const componentMatches = change.match(/FR\d+|NFR\d+|Component \d+/g) || [];

      for (const match of componentMatches) {
        const existingComponent = components.find(c => c.name === match);

        if (!existingComponent) {
          components.push({
            name: match,
            type: changeType as any,
            reason: change,
            suggestedUpdate: this._generateSuggestedUpdate(match, change),
          });
        }
      }
    }

    return components;
  }

  /**
   * Calculate severity of changes
   */
  private _calculateSeverity(
    changes: string[],
    affectedComponents: AffectedComponent[]
  ): 'low' | 'medium' | 'high' {
    const changeCount = changes.length;
    const componentCount = affectedComponents.length;

    if (changeCount > 10 || componentCount > 5) {
      return 'high';
    } else if (changeCount > 5 || componentCount > 2) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  /**
   * Generate summary of impact
   */
  private _generateSummary(changes: string[], affectedComponents: AffectedComponent[]): string {
    return `${changes.length} changes detected affecting ${affectedComponents.length} components`;
  }

  /**
   * Generate suggested update
   */
  private _generateSuggestedUpdate(componentName: string, change: string): string {
    return `Update ${componentName} to reflect: ${change.substring(0, 40)}...`;
  }
}
