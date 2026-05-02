/**
 * TasksGenerator - Generates tasks.md with implementation steps
 */

export interface TasksGeneratorInput {
  featureName: string;
  requirementsContent: string;
  designContent: string;
}

export class TasksGenerator {
  /**
   * Generate tasks.md content
   */
  public async generate(input: TasksGeneratorInput): Promise<string> {
    const { featureName, requirementsContent, designContent } = input;

    const sections: string[] = [];

    // Header
    sections.push(`# Implementation Tasks: ${this._formatFeatureName(featureName)}\n`);
    sections.push(`**Status:** Not Started`);
    sections.push(`**Created:** ${new Date().toISOString().split('T')[0]}`);
    sections.push(`**Last Updated:** ${new Date().toISOString().split('T')[0]}\n`);

    // Overview
    sections.push(`## Overview\n`);
    sections.push(
      `This document breaks down the implementation of ${this._formatFeatureName(featureName)} into actionable development tasks.`
    );
    sections.push(
      `Tasks are organized by phase and include dependencies, effort estimates, and acceptance criteria.\n`
    );

    // Task Status Legend
    sections.push(`## Task Status\n`);
    sections.push(`- [ ] Not Started`);
    sections.push(`- [~] Queued`);
    sections.push(`- [-] In Progress`);
    sections.push(`- [x] Completed\n`);

    // Extract requirements count
    const requirementCount = this._countRequirements(requirementsContent);

    // Extract components from design
    const components = this._extractComponents(designContent);

    // Phase 1: Setup and Infrastructure
    sections.push(`## Phase 1: Setup and Infrastructure\n`);
    sections.push(`### Task 1.1: Project Structure Setup`);
    sections.push(`- [ ] Create directory structure for feature`);
    sections.push(`- [ ] Set up TypeScript configuration`);
    sections.push(`- [ ] Configure build and bundling`);
    sections.push(`- [ ] Set up testing framework\n`);
    sections.push(`**Effort:** 2 hours`);
    sections.push(`**Dependencies:** None`);
    sections.push(`**Acceptance:** Project structure is created and builds successfully\n`);

    sections.push(`### Task 1.2: Core Interfaces and Types`);
    sections.push(`- [ ] Define core interfaces`);
    sections.push(`- [ ] Define data models`);
    sections.push(`- [ ] Define error types`);
    sections.push(`- [ ] Define configuration types\n`);
    sections.push(`**Effort:** 3 hours`);
    sections.push(`**Dependencies:** Task 1.1`);
    sections.push(
      `**Acceptance:** All interfaces and types are defined with proper documentation\n`
    );

    // Phase 2: Core Implementation
    sections.push(`## Phase 2: Core Implementation\n`);

    if (components.length > 0) {
      components.forEach((component, index) => {
        const taskNum = index + 1;
        sections.push(`### Task 2.${taskNum}: Implement ${component}`);
        sections.push(`- [ ] Create ${component} class`);
        sections.push(`- [ ] Implement core methods`);
        sections.push(`- [ ] Add error handling`);
        sections.push(`- [ ] Add logging and diagnostics\n`);
        sections.push(`**Effort:** 4-6 hours`);
        sections.push(`**Dependencies:** Task 1.2`);
        sections.push(
          `**Acceptance:** ${component} is fully implemented with all required methods\n`
        );
      });
    } else {
      sections.push(`### Task 2.1: Implement Core Logic`);
      sections.push(`- [ ] Create main component classes`);
      sections.push(`- [ ] Implement business logic`);
      sections.push(`- [ ] Add error handling`);
      sections.push(`- [ ] Add logging and diagnostics\n`);
      sections.push(`**Effort:** 8-12 hours`);
      sections.push(`**Dependencies:** Task 1.2`);
      sections.push(`**Acceptance:** Core logic is fully implemented\n`);
    }

    // Phase 3: Integration
    sections.push(`## Phase 3: Integration\n`);

    sections.push(`### Task 3.1: Extension Layer Integration`);
    sections.push(`- [ ] Register VS Code commands`);
    sections.push(`- [ ] Implement command handlers`);
    sections.push(`- [ ] Set up IPC communication`);
    sections.push(`- [ ] Add configuration management\n`);
    sections.push(`**Effort:** 4 hours`);
    sections.push(`**Dependencies:** Phase 2 complete`);
    sections.push(`**Acceptance:** Feature is accessible via VS Code commands\n`);

    sections.push(`### Task 3.2: Webview UI Integration`);
    sections.push(`- [ ] Create React components`);
    sections.push(`- [ ] Implement state management`);
    sections.push(`- [ ] Add event handlers`);
    sections.push(`- [ ] Style with TailwindCSS v4\n`);
    sections.push(`**Effort:** 6-8 hours`);
    sections.push(`**Dependencies:** Task 3.1`);
    sections.push(`**Acceptance:** UI is functional and styled correctly\n`);

    sections.push(`### Task 3.3: Data Flow Integration`);
    sections.push(`- [ ] Connect UI to core logic`);
    sections.push(`- [ ] Implement state synchronization`);
    sections.push(`- [ ] Add loading and error states`);
    sections.push(`- [ ] Implement optimistic updates\n`);
    sections.push(`**Effort:** 4 hours`);
    sections.push(`**Dependencies:** Task 3.2`);
    sections.push(`**Acceptance:** Data flows correctly between all layers\n`);

    // Phase 4: Testing
    sections.push(`## Phase 4: Testing\n`);

    sections.push(`### Task 4.1: Unit Tests`);
    sections.push(`- [ ] Write unit tests for core classes`);
    sections.push(`- [ ] Write unit tests for utility functions`);
    sections.push(`- [ ] Achieve 80%+ code coverage`);
    sections.push(`- [ ] Fix any failing tests\n`);
    sections.push(`**Effort:** 6-8 hours`);
    sections.push(`**Dependencies:** Phase 3 complete`);
    sections.push(`**Acceptance:** All unit tests pass with adequate coverage\n`);

    sections.push(`### Task 4.2: Integration Tests`);
    sections.push(`- [ ] Write end-to-end workflow tests`);
    sections.push(`- [ ] Test VS Code integration`);
    sections.push(`- [ ] Test error scenarios`);
    sections.push(`- [ ] Test edge cases\n`);
    sections.push(`**Effort:** 4-6 hours`);
    sections.push(`**Dependencies:** Task 4.1`);
    sections.push(`**Acceptance:** All integration tests pass\n`);

    sections.push(`### Task 4.3: Property-Based Tests`);
    sections.push(`- [ ] Install fast-check dependency`);
    sections.push(`- [ ] Define correctness properties`);
    sections.push(`- [ ] Implement property tests (100+ iterations)`);
    sections.push(`- [ ] Validate invariants\n`);
    sections.push(`**Effort:** 4-6 hours`);
    sections.push(`**Dependencies:** Task 4.1`);
    sections.push(`**Acceptance:** All property tests pass, invariants hold\n`);

    // Phase 5: Polish and Documentation
    sections.push(`## Phase 5: Polish and Documentation\n`);

    sections.push(`### Task 5.1: Error Handling and Edge Cases`);
    sections.push(`- [ ] Review and improve error messages`);
    sections.push(`- [ ] Add recovery mechanisms`);
    sections.push(`- [ ] Handle edge cases`);
    sections.push(`- [ ] Add input validation\n`);
    sections.push(`**Effort:** 3-4 hours`);
    sections.push(`**Dependencies:** Phase 4 complete`);
    sections.push(`**Acceptance:** All error scenarios are handled gracefully\n`);

    sections.push(`### Task 5.2: Performance Optimization`);
    sections.push(`- [ ] Profile performance bottlenecks`);
    sections.push(`- [ ] Optimize critical paths`);
    sections.push(`- [ ] Add caching where appropriate`);
    sections.push(`- [ ] Verify performance targets\n`);
    sections.push(`**Effort:** 3-4 hours`);
    sections.push(`**Dependencies:** Task 5.1`);
    sections.push(`**Acceptance:** Performance targets are met\n`);

    sections.push(`### Task 5.3: Accessibility`);
    sections.push(`- [ ] Add ARIA labels`);
    sections.push(`- [ ] Implement keyboard navigation`);
    sections.push(`- [ ] Test with screen readers`);
    sections.push(`- [ ] Verify color contrast\n`);
    sections.push(`**Effort:** 2-3 hours`);
    sections.push(`**Dependencies:** Task 5.1`);
    sections.push(`**Acceptance:** Feature meets WCAG AA standards\n`);

    sections.push(`### Task 5.4: Code Documentation`);
    sections.push(`- [ ] Add JSDoc comments to all public methods`);
    sections.push(`- [ ] Document complex algorithms`);
    sections.push(`- [ ] Add inline comments for clarity`);
    sections.push(`- [ ] Update type definitions\n`);
    sections.push(`**Effort:** 2-3 hours`);
    sections.push(`**Dependencies:** Task 5.3`);
    sections.push(`**Acceptance:** All code is properly documented\n`);

    // Phase 6: Validation and Release
    sections.push(`## Phase 6: Validation and Release\n`);

    sections.push(`### Task 6.1: Requirements Validation`);
    sections.push(`- [ ] Verify all ${requirementCount} requirements are met`);
    sections.push(`- [ ] Test all acceptance criteria`);
    sections.push(`- [ ] Validate EARS compliance`);
    sections.push(`- [ ] Validate INCOSE quality rules\n`);
    sections.push(`**Effort:** 2-3 hours`);
    sections.push(`**Dependencies:** Phase 5 complete`);
    sections.push(`**Acceptance:** All requirements are verified and documented\n`);

    sections.push(`### Task 6.2: User Acceptance Testing`);
    sections.push(`- [ ] Conduct internal testing`);
    sections.push(`- [ ] Gather feedback from beta users`);
    sections.push(`- [ ] Address critical issues`);
    sections.push(`- [ ] Verify user workflows\n`);
    sections.push(`**Effort:** 4-6 hours`);
    sections.push(`**Dependencies:** Task 6.1`);
    sections.push(`**Acceptance:** Feature is validated by users\n`);

    sections.push(`### Task 6.3: Final Review and Release`);
    sections.push(`- [ ] Code review by team`);
    sections.push(`- [ ] Security review`);
    sections.push(`- [ ] Performance review`);
    sections.push(`- [ ] Create release notes`);
    sections.push(`- [ ] Deploy to production\n`);
    sections.push(`**Effort:** 2-3 hours`);
    sections.push(`**Dependencies:** Task 6.2`);
    sections.push(`**Acceptance:** Feature is released to production\n`);

    // Summary
    sections.push(`## Summary\n`);
    sections.push(`### Total Effort Estimate\n`);
    sections.push(`- **Phase 1:** 5 hours`);
    sections.push(`- **Phase 2:** ${components.length > 0 ? components.length * 5 : 10} hours`);
    sections.push(`- **Phase 3:** 14-16 hours`);
    sections.push(`- **Phase 4:** 14-20 hours`);
    sections.push(`- **Phase 5:** 10-14 hours`);
    sections.push(`- **Phase 6:** 8-12 hours`);
    sections.push(
      `- **Total:** ${51 + (components.length > 0 ? components.length * 5 : 10)}-${67 + (components.length > 0 ? components.length * 5 : 10)} hours\n`
    );

    sections.push(`### Critical Path\n`);
    sections.push(`1. Phase 1: Setup (required for all other phases)`);
    sections.push(`2. Phase 2: Core Implementation (required for integration)`);
    sections.push(`3. Phase 3: Integration (required for testing)`);
    sections.push(`4. Phase 4: Testing (required for validation)`);
    sections.push(`5. Phase 5: Polish (required for release)`);
    sections.push(`6. Phase 6: Release (final phase)\n`);

    sections.push(`### Risk Mitigation\n`);
    sections.push(`- **Technical Risks:** Addressed through comprehensive testing`);
    sections.push(`- **Integration Risks:** Mitigated by incremental integration approach`);
    sections.push(`- **Performance Risks:** Addressed through profiling and optimization`);
    sections.push(`- **Quality Risks:** Mitigated by property-based testing and code review\n`);

    // Progress Tracking
    sections.push(`## Progress Tracking\n`);
    sections.push(`| Phase | Tasks | Completed | Progress |`);
    sections.push(`|-------|-------|-----------|----------|`);
    sections.push(`| Phase 1 | 2 | 0 | 0% |`);
    sections.push(`| Phase 2 | ${components.length || 1} | 0 | 0% |`);
    sections.push(`| Phase 3 | 3 | 0 | 0% |`);
    sections.push(`| Phase 4 | 3 | 0 | 0% |`);
    sections.push(`| Phase 5 | 4 | 0 | 0% |`);
    sections.push(`| Phase 6 | 3 | 0 | 0% |`);
    sections.push(`| **Total** | **${15 + (components.length || 1)}** | **0** | **0%** |\n`);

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
   * Count requirements in requirements content
   */
  private _countRequirements(content: string): number {
    const lines = content.split('\n');
    let count = 0;

    for (const line of lines) {
      if (line.toUpperCase().includes('SHALL')) {
        count++;
      }
    }

    return count || 10; // Default to 10 if none found
  }

  /**
   * Extract component names from design content
   */
  private _extractComponents(content: string): string[] {
    const components: string[] = [];
    const lines = content.split('\n');

    for (const line of lines) {
      // Look for component headings (e.g., "### 1. ComponentName")
      const match = line.match(/###\s+\d+\.\s+(.+)/);
      if (match) {
        components.push(match[1].trim());
      }
    }

    return components;
  }
}
