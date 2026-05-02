/**
 * Bugfix Workflow
 * Implements the bugfix → design → tasks workflow pattern with bug condition methodology
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { BaseWorkflow } from '../BaseWorkflow';
import { PropertyTestGenerator } from '../PropertyTestGenerator';
import { TaskExecutionError } from '../errors';
import { PhaseType, SpecInstance, WorkflowResult, WorkflowType } from '../types';

/**
 * Bugfix Workflow Implementation
 * Follows the sequence: bugfix.md → design.md → tasks.md
 * Uses bug condition methodology for systematic bug fixing
 */
export class BugfixWorkflow extends BaseWorkflow {
  private _propertyTestGenerator: PropertyTestGenerator;

  constructor(specInstance: SpecInstance, specPath: string, workspaceRoot: string) {
    super(specInstance, specPath, workspaceRoot);

    // Initialize property test generator
    this._propertyTestGenerator = new PropertyTestGenerator();

    // Set up phase validation rules for bugfix workflow
    this._phaseValidationRules.set(PhaseType.BUGFIX, []);
    this._phaseValidationRules.set(PhaseType.DESIGN, [PhaseType.BUGFIX]);
    this._phaseValidationRules.set(PhaseType.TASKS, [PhaseType.BUGFIX, PhaseType.DESIGN]);
  }

  /**
   * Get workflow type
   */
  public getWorkflowType(): WorkflowType {
    return WorkflowType.BUGFIX;
  }

  /**
   * Get phase sequence for this workflow
   */
  protected getPhaseSequence(): PhaseType[] {
    return [PhaseType.BUGFIX, PhaseType.DESIGN, PhaseType.TASKS];
  }

  /**
   * Execute the bugfix workflow
   */
  public async execute(): Promise<WorkflowResult> {
    const startTime = Date.now();
    const errors: any[] = [];

    try {
      // Load existing state if available
      await this._loadSpecState();

      // Phase 1: Create Bug Condition Specification
      try {
        await this.transitionToPhase(PhaseType.BUGFIX);
        await this._createBugfixSpec();
        await this.completePhase(PhaseType.BUGFIX);
      } catch (error) {
        errors.push({
          phase: PhaseType.BUGFIX,
          error: error instanceof Error ? error.message : String(error),
        });
        await this.failPhase(PhaseType.BUGFIX, error as Error);
        throw error;
      }

      // Phase 2: Create Fix Design
      try {
        await this.transitionToPhase(PhaseType.DESIGN);
        await this._createFixDesign();
        await this.completePhase(PhaseType.DESIGN);
      } catch (error) {
        errors.push({
          phase: PhaseType.DESIGN,
          error: error instanceof Error ? error.message : String(error),
        });
        await this.failPhase(PhaseType.DESIGN, error as Error);
        throw error;
      }

      // Phase 3: Create Bugfix Tasks with Exploration and Verification Tests
      try {
        await this.transitionToPhase(PhaseType.TASKS);
        await this._createBugfixTasks();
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
   * Create bugfix specification with bug condition C(X)
   */
  private async _createBugfixSpec(): Promise<void> {
    const bugfixPath = path.join(this._specPath, 'bugfix.md');

    // Check if bugfix.md already exists
    let existingContent = '';
    try {
      existingContent = await fs.readFile(bugfixPath, 'utf8');
    } catch {
      // File doesn't exist yet, which is fine
    }

    // Generate bugfix template if file doesn't exist
    if (!existingContent) {
      const template = this._generateBugfixTemplate();
      await fs.writeFile(bugfixPath, template, 'utf8');
    }

    // Read the bugfix content
    let content = await fs.readFile(bugfixPath, 'utf8');

    // Validate bug condition specification
    const bugConditionValid = this._validateBugCondition(content);

    if (!bugConditionValid) {
      this.emit('validation-warning', {
        phase: PhaseType.BUGFIX,
        message:
          'Bug condition C(X) specification may be incomplete. Please ensure it includes formal specification, examples, and counterexamples.',
      });
    }

    // Wait for user approval
    const approved = await this.waitForApproval(
      PhaseType.BUGFIX,
      content,
      300000 // 5 minutes
    );

    if (!approved) {
      throw new TaskExecutionError('bugfix', 'Bugfix specification was not approved by user');
    }

    this.emit('bugfix-spec-created', {
      path: bugfixPath,
      bugConditionValid,
      timestamp: new Date(),
    });
  }

  /**
   * Create fix design
   */
  private async _createFixDesign(): Promise<void> {
    const designPath = path.join(this._specPath, 'design.md');
    const bugfixPath = path.join(this._specPath, 'bugfix.md');

    // Read bugfix spec for context
    let bugfixContent = '';
    try {
      bugfixContent = await fs.readFile(bugfixPath, 'utf8');
    } catch (error) {
      throw new TaskExecutionError('design', 'Failed to read bugfix.md for design generation');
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
      const template = this._generateFixDesignTemplate(bugfixContent);
      await fs.writeFile(designPath, template, 'utf8');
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
      throw new TaskExecutionError('design', 'Fix design was not approved by user');
    }

    this.emit('fix-design-created', {
      path: designPath,
      timestamp: new Date(),
    });
  }

  /**
   * Create bugfix tasks with exploration and verification tests
   */
  private async _createBugfixTasks(): Promise<void> {
    const tasksPath = path.join(this._specPath, 'tasks.md');
    const bugfixPath = path.join(this._specPath, 'bugfix.md');
    const designPath = path.join(this._specPath, 'design.md');

    // Read bugfix spec and design for context
    let bugfixContent = '';
    let designContent = '';

    try {
      bugfixContent = await fs.readFile(bugfixPath, 'utf8');
      designContent = await fs.readFile(designPath, 'utf8');
    } catch (error) {
      throw new TaskExecutionError(
        'tasks',
        'Failed to read bugfix.md or design.md for task generation'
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
      const template = this._generateBugfixTasksTemplate(bugfixContent, designContent);
      await fs.writeFile(tasksPath, template, 'utf8');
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
      throw new TaskExecutionError('tasks', 'Bugfix tasks were not approved by user');
    }

    this.emit('bugfix-tasks-created', {
      path: tasksPath,
      timestamp: new Date(),
    });
  }

  /**
   * Generate bugfix specification template
   */
  private _generateBugfixTemplate(): string {
    return `# Bugfix Specification: ${this._specInstance.config.featureName}

**Status:** Draft  
**Created:** ${new Date().toISOString().split('T')[0]}  
**Last Updated:** ${new Date().toISOString().split('T')[0]}

## Bug Description

### Summary

[Provide a concise summary of the bug]

### Symptoms

[Describe what the user observes when the bug occurs]

### Impact

[Describe the impact of the bug on users and the system]

### Reproduction Steps

1. [Step 1]
2. [Step 2]
3. [Step 3]

## Bug Condition C(X)

### Formal Specification

The bug condition C(X) is defined as:

\`\`\`
C(X) = [Formal condition that must be true for the bug to occur]
\`\`\`

### Examples

- **Example 1**: [Concrete example that triggers the bug]
- **Example 2**: [Another concrete example]

### Counterexamples

- **Counterexample 1**: [Example that should NOT trigger the bug]
- **Counterexample 2**: [Another example that should NOT trigger the bug]

## Root Cause Analysis

[Describe the suspected root cause of the bug]

## Exploration Tests

### Property 1: Bug Condition Detection

The exploration test should verify that the bug condition C(X) can be detected:

\`\`\`typescript
// Test that demonstrates the bug exists
\`\`\`

## Preservation Checking

### Invariants to Preserve

- [Invariant 1]
- [Invariant 2]
- [Invariant 3]

### Regression Prevention

[Describe how to prevent regressions when fixing this bug]

## Approval

- [ ] Product Owner: ________ Date: ________
- [ ] Technical Lead: ________ Date: ________
`;
  }

  /**
   * Generate fix design template
   */
  private _generateFixDesignTemplate(bugfixContent: string): string {
    return `# Fix Design: ${this._specInstance.config.featureName}

**Status:** Draft  
**Created:** ${new Date().toISOString().split('T')[0]}  
**Last Updated:** ${new Date().toISOString().split('T')[0]}

## Overview

[Provide an overview of the fix approach]

## Root Cause

[Explain the root cause of the bug]

## Fix Strategy

### Approach

[Describe the overall approach to fixing the bug]

### Changes Required

1. [Change 1]
2. [Change 2]
3. [Change 3]

## Components Affected

### Component 1: [Name]

[Description of changes to this component]

### Component 2: [Name]

[Description of changes to this component]

## Preservation Checking

### Invariants Preserved

- [Invariant 1]
- [Invariant 2]

### Regression Prevention

[Describe how the fix prevents regressions]

## Testing Strategy

### Exploration Tests

[Describe exploration tests to verify bug exists]

### Verification Tests

[Describe verification tests to confirm fix works]

### Regression Tests

[Describe regression tests to prevent regressions]

## Performance Impact

[Describe any performance implications of the fix]

## Security Considerations

[Describe any security implications of the fix]

## Conclusion

[Summary of the fix approach]
`;
  }

  /**
   * Generate bugfix tasks template
   */
  private _generateBugfixTasksTemplate(bugfixContent: string, designContent: string): string {
    return `# Bugfix Implementation Plan: ${this._specInstance.config.featureName}

## Overview

[Provide an overview of the bugfix implementation plan]

## Tasks

- [ ] 1. Write bug condition exploration property test
  - [ ] 1.1 Create exploration test file
  - [ ] 1.2 Implement property test for bug condition C(X)
  - [ ] 1.3 Verify test fails on unfixed code (confirms bug exists)

- [ ] 2. Implement the fix
  - [ ] 2.1 Implement fix in [Component 1]
  - [ ] 2.2 Implement fix in [Component 2]
  - [ ] 2.3 Verify fix logic

- [ ] 3. Write fix verification tests
  - [ ] 3.1 Create verification test file
  - [ ] 3.2 Implement property test to verify fix works
  - [ ] 3.3 Verify test passes on fixed code

- [ ] 4. Write regression prevention tests
  - [ ] 4.1 Create regression test file
  - [ ] 4.2 Implement tests for preserved invariants
  - [ ] 4.3 Verify no regressions introduced

- [ ] 5. Integration testing
  - [ ] 5.1 Run full test suite
  - [ ] 5.2 Verify all tests pass
  - [ ] 5.3 Check performance impact

## Implementation Strategy

### Phase 1: Exploration

[Description of exploration phase]

### Phase 2: Fix Implementation

[Description of fix implementation phase]

### Phase 3: Verification & Testing

[Description of verification and testing phase]

## Notes

- [Note 1]
- [Note 2]
`;
  }

  /**
   * Validate bug condition specification
   */
  private _validateBugCondition(content: string): boolean {
    // Check for required sections
    const hasBugCondition = content.includes('## Bug Condition C(X)');
    const hasFormalSpec = content.includes('Formal Specification') || content.includes('C(X) =');
    const hasExamples = content.includes('### Examples');
    const hasCounterexamples = content.includes('### Counterexamples');

    return hasBugCondition && hasFormalSpec && hasExamples && hasCounterexamples;
  }
}
