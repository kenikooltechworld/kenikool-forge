/**
 * Requirements-First Workflow
 * Implements the requirements → design → tasks workflow pattern
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { DesignGenerator } from '../../spec/DesignGenerator';
import { EARSValidator } from '../../spec/EARSValidator';
import { TasksGenerator } from '../../spec/TasksGenerator';
import { BaseWorkflow } from '../BaseWorkflow';
import { TaskExecutionError } from '../errors';
import { PhaseType, SpecInstance, WorkflowResult, WorkflowType } from '../types';

/**
 * Requirements-First Workflow Implementation
 * Follows the sequence: requirements.md → design.md → tasks.md
 */
export class RequirementsFirstWorkflow extends BaseWorkflow {
  private _earsValidator: EARSValidator;
  private _designGenerator: DesignGenerator;
  private _tasksGenerator: TasksGenerator;

  constructor(specInstance: SpecInstance, specPath: string, workspaceRoot: string) {
    super(specInstance, specPath, workspaceRoot);

    // Initialize validators and generators
    this._earsValidator = new EARSValidator();
    this._designGenerator = new DesignGenerator();
    this._tasksGenerator = new TasksGenerator();

    // Set up phase validation rules for requirements-first workflow
    this._phaseValidationRules.set(PhaseType.REQUIREMENTS, []);
    this._phaseValidationRules.set(PhaseType.DESIGN, [PhaseType.REQUIREMENTS]);
    this._phaseValidationRules.set(PhaseType.TASKS, [PhaseType.REQUIREMENTS, PhaseType.DESIGN]);
  }

  /**
   * Get workflow type
   */
  public getWorkflowType(): WorkflowType {
    return WorkflowType.REQUIREMENTS_FIRST;
  }

  /**
   * Get phase sequence for this workflow
   */
  protected getPhaseSequence(): PhaseType[] {
    return [PhaseType.REQUIREMENTS, PhaseType.DESIGN, PhaseType.TASKS];
  }

  /**
   * Execute the requirements-first workflow
   */
  public async execute(): Promise<WorkflowResult> {
    const startTime = Date.now();
    const errors: any[] = [];

    try {
      // Load existing state if available
      await this._loadSpecState();

      // Phase 1: Create/Refine Requirements
      try {
        await this.transitionToPhase(PhaseType.REQUIREMENTS);
        await this._createRequirements();
        await this.completePhase(PhaseType.REQUIREMENTS);
      } catch (error) {
        errors.push({
          phase: PhaseType.REQUIREMENTS,
          error: error instanceof Error ? error.message : String(error),
        });
        await this.failPhase(PhaseType.REQUIREMENTS, error as Error);
        throw error;
      }

      // Phase 2: Create Design from Requirements
      try {
        await this.transitionToPhase(PhaseType.DESIGN);
        await this._createDesign();
        await this.completePhase(PhaseType.DESIGN);
      } catch (error) {
        errors.push({
          phase: PhaseType.DESIGN,
          error: error instanceof Error ? error.message : String(error),
        });
        await this.failPhase(PhaseType.DESIGN, error as Error);
        throw error;
      }

      // Phase 3: Create Tasks from Design
      try {
        await this.transitionToPhase(PhaseType.TASKS);
        await this._createTasks();
        await this.completePhase(PhaseType.TASKS);
      } catch (error) {
        errors.push({
          phase: PhaseType.TASKS,
          error: error instanceof Error ? error.message : String(error),
        });
        await this.failPhase(PhaseType.TASKS, error as Error);
        throw error;
      }

      // All phases completed successfully
      return {
        success: true,
        specId: this._specInstance.id,
        phases: this.getPhaseSequence(),
        completedPhases: this.getCompletedPhases(),
        failedPhases: this.getFailedPhases(),
        errors: [],
        duration: Date.now() - startTime,
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        success: false,
        specId: this._specInstance.id,
        phases: this.getPhaseSequence(),
        completedPhases: this.getCompletedPhases(),
        failedPhases: this.getFailedPhases(),
        errors: errors.map(e => ({
          phase: e.phase,
          code: 'WORKFLOW_PHASE_FAILED',
          message: e.error,
        })),
        duration: Date.now() - startTime,
        timestamp: new Date(),
      };
    }
  }

  /**
   * Create requirements phase
   */
  private async _createRequirements(): Promise<void> {
    const requirementsPath = path.join(this._specPath, 'requirements.md');

    // Check if requirements.md already exists
    let existingContent = '';
    try {
      existingContent = await fs.readFile(requirementsPath, 'utf8');
    } catch {
      // File doesn't exist yet, which is fine
    }

    // Generate requirements template if file doesn't exist
    if (!existingContent) {
      const template = this._generateRequirementsTemplate();
      await fs.writeFile(requirementsPath, template, 'utf8');
    }

    // Read the requirements content
    let content = await fs.readFile(requirementsPath, 'utf8');

    // Validate requirements using EARS patterns
    const earsValidation = this._earsValidator.validate(content);

    if (!earsValidation.isValid) {
      this.emit('validation-warning', {
        phase: PhaseType.REQUIREMENTS,
        issues: earsValidation.issues,
        detectedPatterns: earsValidation.detectedPatterns,
      });
    }

    // Wait for user approval
    const approved = await this.waitForApproval(
      PhaseType.REQUIREMENTS,
      content,
      300000 // 5 minutes
    );

    if (!approved) {
      throw new TaskExecutionError('requirements', 'Requirements phase was not approved by user');
    }

    this.emit('requirements-created', {
      path: requirementsPath,
      validation: earsValidation,
      timestamp: new Date(),
    });
  }

  /**
   * Create design phase from requirements
   */
  private async _createDesign(): Promise<void> {
    const designPath = path.join(this._specPath, 'design.md');
    const requirementsPath = path.join(this._specPath, 'requirements.md');

    // Read requirements for context
    let requirementsContent = '';
    try {
      requirementsContent = await fs.readFile(requirementsPath, 'utf8');
    } catch (error) {
      throw new TaskExecutionError(
        'design',
        'Failed to read requirements.md for design generation'
      );
    }

    // Check if design.md already exists
    let existingContent = '';
    try {
      existingContent = await fs.readFile(designPath, 'utf8');
    } catch {
      // File doesn't exist yet, which is fine
    }

    // Generate design template if file doesn't exist
    if (!existingContent) {
      try {
        const generatedDesign = await this._designGenerator.generate({
          featureName: this._specInstance.config.featureName,
          requirementsContent,
          architectureDetails: {
            patterns: [],
            components: [],
            integrations: [],
          },
        });
        await fs.writeFile(designPath, generatedDesign, 'utf8');
      } catch (error) {
        // Fall back to template if generation fails
        const template = this._generateDesignTemplate(requirementsContent);
        await fs.writeFile(designPath, template, 'utf8');
      }
    }

    // Read the design content for approval
    const content = await fs.readFile(designPath, 'utf8');

    // Wait for user approval
    const approved = await this.waitForApproval(
      PhaseType.DESIGN,
      content,
      300000 // 5 minutes
    );

    if (!approved) {
      throw new TaskExecutionError('design', 'Design phase was not approved by user');
    }

    this.emit('design-created', {
      path: designPath,
      timestamp: new Date(),
    });
  }

  /**
   * Create tasks phase from design
   */
  private async _createTasks(): Promise<void> {
    const tasksPath = path.join(this._specPath, 'tasks.md');
    const designPath = path.join(this._specPath, 'design.md');
    const requirementsPath = path.join(this._specPath, 'requirements.md');

    // Read design and requirements for context
    let designContent = '';
    let requirementsContent = '';

    try {
      designContent = await fs.readFile(designPath, 'utf8');
      requirementsContent = await fs.readFile(requirementsPath, 'utf8');
    } catch (error) {
      throw new TaskExecutionError(
        'tasks',
        'Failed to read design.md or requirements.md for task generation'
      );
    }

    // Check if tasks.md already exists
    let existingContent = '';
    try {
      existingContent = await fs.readFile(tasksPath, 'utf8');
    } catch {
      // File doesn't exist yet, which is fine
    }

    // Generate tasks template if file doesn't exist
    if (!existingContent) {
      try {
        const generatedTasks = await this._tasksGenerator.generate({
          featureName: this._specInstance.config.featureName,
          requirementsContent,
          designContent,
        });
        await fs.writeFile(tasksPath, generatedTasks, 'utf8');
      } catch (error) {
        // Fall back to template if generation fails
        const template = this._generateTasksTemplate(requirementsContent, designContent);
        await fs.writeFile(tasksPath, template, 'utf8');
      }
    }

    // Read the tasks content for approval
    const content = await fs.readFile(tasksPath, 'utf8');

    // Wait for user approval
    const approved = await this.waitForApproval(
      PhaseType.TASKS,
      content,
      300000 // 5 minutes
    );

    if (!approved) {
      throw new TaskExecutionError('tasks', 'Tasks phase was not approved by user');
    }

    this.emit('tasks-created', {
      path: tasksPath,
      timestamp: new Date(),
    });
  }

  /**
   * Generate requirements template
   */
  private _generateRequirementsTemplate(): string {
    return `# Requirements: ${this._specInstance.config.featureName}

**Status:** Draft  
**Created:** ${new Date().toISOString().split('T')[0]}  
**Last Updated:** ${new Date().toISOString().split('T')[0]}

## Overview

[Provide a brief overview of the feature and its purpose]

## Background

[Explain the context and motivation for this feature]

## User Stories

### US1: [User Story Title]

As a [user role], I want to [action], so that [benefit].

**Acceptance Criteria:**
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Functional Requirements

### FR1: [Requirement Title]

[Requirement description using EARS patterns]

**Acceptance Criteria:**
- [ ] Criterion 1
- [ ] Criterion 2

## Non-Functional Requirements

### NFR1: Performance

[Performance requirements]

### NFR2: Reliability

[Reliability requirements]

## Constraints

- [Constraint 1]
- [Constraint 2]

## Dependencies

- [Dependency 1]
- [Dependency 2]

## Approval

- [ ] Product Owner: ________ Date: ________
- [ ] Technical Lead: ________ Date: ________
`;
  }

  /**
   * Generate design template
   */
  private _generateDesignTemplate(requirementsContent: string): string {
    return `# Design: ${this._specInstance.config.featureName}

**Status:** Draft  
**Created:** ${new Date().toISOString().split('T')[0]}  
**Last Updated:** ${new Date().toISOString().split('T')[0]}

## Overview

[Provide a high-level overview of the design approach]

## Architecture

### High-Level Architecture

[Describe the overall system architecture]

### Component Diagram

[Describe key components and their relationships]

## Core Components

### Component 1: [Name]

**Purpose**: [What this component does]

**Responsibilities**:
- [Responsibility 1]
- [Responsibility 2]

### Component 2: [Name]

**Purpose**: [What this component does]

**Responsibilities**:
- [Responsibility 1]
- [Responsibility 2]

## Data Models

### Model 1: [Name]

[Description of data model]

### Model 2: [Name]

[Description of data model]

## Integration Points

### Integration 1: [Name]

[Description of integration]

## Performance Considerations

[Performance optimization strategies]

## Security Considerations

[Security measures and considerations]

## Testing Strategy

[Testing approach and strategy]

## Requirements Traceability

| Requirement | Design Component | Implementation File |
| ----------- | ---------------- | ------------------- |
| FR1         | Component 1      | component1.ts       |
| FR2         | Component 2      | component2.ts       |

## Conclusion

[Summary of the design approach]
`;
  }

  /**
   * Generate tasks template
   */
  private _generateTasksTemplate(requirementsContent: string, designContent: string): string {
    return `# Implementation Plan: ${this._specInstance.config.featureName}

## Overview

[Provide an overview of the implementation plan]

## Tasks

- [ ] 1. [Task 1 Title]
  - [ ] 1.1 [Subtask 1]
  - [ ] 1.2 [Subtask 2]

- [ ] 2. [Task 2 Title]
  - [ ] 2.1 [Subtask 1]
  - [ ] 2.2 [Subtask 2]

- [ ] 3. [Task 3 Title]
  - [ ] 3.1 [Subtask 1]
  - [ ] 3.2 [Subtask 2]

## Implementation Strategy

### Phase 1: Foundation

[Description of foundation phase]

### Phase 2: Core Implementation

[Description of core implementation phase]

### Phase 3: Integration & Testing

[Description of integration and testing phase]

## Notes

- [Note 1]
- [Note 2]
`;
  }
}
