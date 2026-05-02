/**
 * RequirementsGenerator - Generates requirements.md with EARS patterns
 */

export interface RequirementsGeneratorInput {
  featureName: string;
  userStories: string[];
  acceptanceCriteria: string[];
  description?: string;
  background?: string;
}

export class RequirementsGenerator {
  /**
   * Generate requirements.md content
   */
  public async generate(input: RequirementsGeneratorInput): Promise<string> {
    const { featureName, userStories, acceptanceCriteria, description, background } = input;

    const sections: string[] = [];

    // Header
    sections.push(`# Requirements: ${this._formatFeatureName(featureName)}\n`);
    sections.push(`**Status:** Draft`);
    sections.push(`**Created:** ${new Date().toISOString().split('T')[0]}`);
    sections.push(`**Last Updated:** ${new Date().toISOString().split('T')[0]}\n`);

    // Overview
    sections.push(`## Overview\n`);
    if (description) {
      sections.push(`${description}\n`);
    } else {
      sections.push(
        `This document specifies the requirements for the ${this._formatFeatureName(featureName)} feature.\n`
      );
    }

    // Background (optional)
    if (background) {
      sections.push(`## Background\n`);
      sections.push(`${background}\n`);
    }

    // User Stories
    sections.push(`## User Stories\n`);
    if (userStories.length > 0) {
      userStories.forEach((story, index) => {
        sections.push(`### US${index + 1}: ${story}\n`);
      });
    } else {
      sections.push(`*User stories to be defined*\n`);
    }

    // Functional Requirements
    sections.push(`## Functional Requirements\n`);
    sections.push(
      `The following requirements use EARS (Easy Approach to Requirements Syntax) patterns:\n`
    );
    sections.push(`- **Ubiquitous:** THE [entity] SHALL [action]`);
    sections.push(`- **Event-Driven:** WHEN [trigger], THE [entity] SHALL [action]`);
    sections.push(`- **State-Driven:** WHILE [state], THE [entity] SHALL [action]`);
    sections.push(`- **Unwanted:** IF [unwanted event], THEN THE [entity] SHALL [action]`);
    sections.push(`- **Optional:** WHERE [feature], THE [entity] SHALL [action]\n`);

    // Acceptance Criteria as EARS requirements
    if (acceptanceCriteria.length > 0) {
      acceptanceCriteria.forEach((criteria, index) => {
        const reqId = `FR${index + 1}`;
        const earsFormatted = this._formatAsEARS(criteria);
        sections.push(`### ${reqId}: ${earsFormatted}\n`);
      });
    } else {
      sections.push(`*Functional requirements to be defined*\n`);
    }

    // Non-Functional Requirements
    sections.push(`## Non-Functional Requirements\n`);
    sections.push(`### Performance\n`);
    sections.push(
      `1. THE System SHALL respond to user actions within 200 milliseconds under normal load.`
    );
    sections.push(
      `2. THE System SHALL support at least 100 concurrent operations without performance degradation.\n`
    );

    sections.push(`### Reliability\n`);
    sections.push(`1. THE System SHALL maintain 99.9% uptime during operation.`);
    sections.push(
      `2. WHEN an error occurs, THE System SHALL log the error details and recover gracefully.\n`
    );

    sections.push(`### Usability\n`);
    sections.push(`1. THE User_Interface SHALL be accessible via keyboard navigation.`);
    sections.push(
      `2. THE User_Interface SHALL provide clear feedback for all user actions within 100 milliseconds.\n`
    );

    sections.push(`### Security\n`);
    sections.push(`1. THE System SHALL validate all user inputs before processing.`);
    sections.push(
      `2. THE System SHALL implement proper error handling without exposing sensitive information.\n`
    );

    // Property-Based Testing Specifications
    sections.push(`## Property-Based Testing Specifications\n`);
    sections.push(
      `The following properties must hold true for all valid inputs and system states:\n`
    );
    sections.push(`### Correctness Properties\n`);
    sections.push(
      `1. **Idempotency:** Performing the same operation multiple times SHALL produce the same result as performing it once.`
    );
    sections.push(
      `2. **Consistency:** THE System SHALL maintain data consistency across all operations.`
    );
    sections.push(
      `3. **Reversibility:** WHERE applicable, operations SHALL be reversible without data loss.\n`
    );

    sections.push(`### Invariants\n`);
    sections.push(`1. THE System SHALL maintain valid state at all times.`);
    sections.push(`2. THE System SHALL enforce all business rules consistently.\n`);

    // Constraints
    sections.push(`## Constraints\n`);
    sections.push(`### Technical Constraints\n`);
    sections.push(`1. THE System SHALL be compatible with VS Code 1.74.0 or higher.`);
    sections.push(`2. THE System SHALL use TypeScript 7 with strict mode enabled.\n`);

    sections.push(`### Business Constraints\n`);
    sections.push(`1. THE Implementation SHALL follow Kenikool Forge development standards.`);
    sections.push(
      `2. THE Implementation SHALL maintain backward compatibility with existing features.\n`
    );

    // Dependencies
    sections.push(`## Dependencies\n`);
    sections.push(`### Internal Dependencies\n`);
    sections.push(`*List internal system dependencies*\n`);

    sections.push(`### External Dependencies\n`);
    sections.push(`*List external library or service dependencies*\n`);

    // Assumptions
    sections.push(`## Assumptions\n`);
    sections.push(`1. Users have VS Code installed and configured.`);
    sections.push(`2. Users have basic familiarity with VS Code extensions.\n`);

    // Acceptance Criteria Summary
    sections.push(`## Acceptance Criteria Summary\n`);
    sections.push(`The feature is considered complete when:\n`);
    if (acceptanceCriteria.length > 0) {
      acceptanceCriteria.forEach((criteria, index) => {
        sections.push(`${index + 1}. ${criteria}`);
      });
    } else {
      sections.push(`*Acceptance criteria to be defined*`);
    }
    sections.push(``);

    // Validation
    sections.push(`## Validation\n`);
    sections.push(`### EARS Compliance\n`);
    sections.push(`- All functional requirements follow EARS patterns`);
    sections.push(`- Requirements are clear, testable, and unambiguous\n`);

    sections.push(`### INCOSE Quality Rules\n`);
    sections.push(`- Requirements meet INCOSE quality standards`);
    sections.push(`- Requirements are accurate, concise, and complete\n`);

    // Traceability
    sections.push(`## Traceability Matrix\n`);
    sections.push(`| Requirement ID | User Story | Design Component | Test Case |`);
    sections.push(`|----------------|------------|------------------|-----------|`);
    if (acceptanceCriteria.length > 0) {
      acceptanceCriteria.forEach((_, index) => {
        const reqId = `FR${index + 1}`;
        const usId = `US${Math.min(index + 1, userStories.length)}`;
        sections.push(`| ${reqId} | ${usId} | TBD | TBD |`);
      });
    } else {
      sections.push(`| *TBD* | *TBD* | *TBD* | *TBD* |`);
    }
    sections.push(``);

    // Approval
    sections.push(`## Approval\n`);
    sections.push(`| Role | Name | Signature | Date |`);
    sections.push(`|------|------|-----------|------|`);
    sections.push(`| Product Owner | | | |`);
    sections.push(`| Technical Lead | | | |`);
    sections.push(`| QA Lead | | | |\n`);

    return sections.join('\n');
  }

  /**
   * Format feature name for display
   */
  private _formatFeatureName(featureName: string): string {
    return featureName
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Format acceptance criteria as EARS pattern
   */
  private _formatAsEARS(criteria: string): string {
    const upper = criteria.toUpperCase();

    // Already in EARS format
    if (
      upper.includes('THE ') &&
      upper.includes('SHALL') &&
      (upper.startsWith('WHEN ') ||
        upper.startsWith('WHILE ') ||
        upper.startsWith('IF ') ||
        upper.startsWith('WHERE ') ||
        upper.startsWith('THE '))
    ) {
      return criteria;
    }

    // Try to detect pattern and format accordingly
    if (upper.includes('WHEN ') || criteria.toLowerCase().includes('when ')) {
      // Event-driven pattern
      if (!upper.includes('SHALL')) {
        return `WHEN ${criteria}, THE System SHALL perform the required action.`;
      }
      return criteria;
    } else if (upper.includes('WHILE ') || criteria.toLowerCase().includes('while ')) {
      // State-driven pattern
      if (!upper.includes('SHALL')) {
        return `WHILE ${criteria}, THE System SHALL maintain the required behavior.`;
      }
      return criteria;
    } else if (upper.includes('IF ') || criteria.toLowerCase().includes('if ')) {
      // Unwanted behavior pattern
      if (!upper.includes('SHALL')) {
        return `IF ${criteria}, THEN THE System SHALL handle the situation appropriately.`;
      }
      return criteria;
    } else {
      // Default to ubiquitous pattern
      if (!upper.includes('SHALL')) {
        return `THE System SHALL ${criteria}.`;
      }
      return criteria;
    }
  }
}
