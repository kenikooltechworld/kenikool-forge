/**
 * DesignGenerator - Generates design.md with architecture details
 */

export interface DesignGeneratorInput {
  featureName: string;
  requirementsContent: string;
  architectureDetails: {
    components: string[];
    dataModels: string[];
    interfaces: string[];
    patterns: string[];
  };
}

export class DesignGenerator {
  /**
   * Generate design.md content
   */
  public async generate(input: DesignGeneratorInput): Promise<string> {
    const { featureName, requirementsContent, architectureDetails } = input;

    const sections: string[] = [];

    // Header
    sections.push(`# Design: ${this._formatFeatureName(featureName)}\n`);
    sections.push(`**Status:** Draft`);
    sections.push(`**Created:** ${new Date().toISOString().split('T')[0]}`);
    sections.push(`**Last Updated:** ${new Date().toISOString().split('T')[0]}\n`);

    // Overview
    sections.push(`## Overview\n`);
    sections.push(
      `This document describes the technical design for the ${this._formatFeatureName(featureName)} feature.`
    );
    sections.push(
      `It translates the requirements into a concrete architecture and implementation plan.\n`
    );

    // Architecture Overview
    sections.push(`## Architecture Overview\n`);
    sections.push(`### High-Level Architecture\n`);
    sections.push(`The feature follows a three-layer architecture:\n`);
    sections.push(`1. **Extension Layer:** VS Code integration and command handling`);
    sections.push(`2. **Core Layer:** Business logic and data processing`);
    sections.push(`3. **Webview Layer:** User interface and visualization\n`);

    sections.push(`### Architecture Diagram\n`);
    sections.push('```');
    sections.push(`┌─────────────────────────────────────────┐`);
    sections.push(`│         Extension Layer                 │`);
    sections.push(`│  (VS Code Integration)                  │`);
    sections.push(`└─────────────────┬───────────────────────┘`);
    sections.push(`                  │ IPC Messages`);
    sections.push(`┌─────────────────▼───────────────────────┐`);
    sections.push(`│         Core Layer                      │`);
    sections.push(`│  (Business Logic)                       │`);
    sections.push(`└─────────────────┬───────────────────────┘`);
    sections.push(`                  │ State Updates`);
    sections.push(`┌─────────────────▼───────────────────────┐`);
    sections.push(`│         Webview Layer                   │`);
    sections.push(`│  (React UI)                             │`);
    sections.push(`└─────────────────────────────────────────┘`);
    sections.push('```\n');

    // Components
    sections.push(`## Components\n`);
    if (architectureDetails.components.length > 0) {
      architectureDetails.components.forEach((component, index) => {
        sections.push(`### ${index + 1}. ${component}\n`);
        sections.push(`**Responsibility:** *Define component responsibility*\n`);
        sections.push(`**Key Methods:**`);
        sections.push(`- \`method1()\`: *Description*`);
        sections.push(`- \`method2()\`: *Description*\n`);
        sections.push(`**Dependencies:** *List component dependencies*\n`);
      });
    } else {
      sections.push(`*Components to be defined based on requirements*\n`);
    }

    // Data Models
    sections.push(`## Data Models\n`);
    if (architectureDetails.dataModels.length > 0) {
      architectureDetails.dataModels.forEach((model, index) => {
        sections.push(`### ${index + 1}. ${model}\n`);
        sections.push('```typescript');
        sections.push(`interface ${model} {`);
        sections.push(`  // Define properties`);
        sections.push(`  id: string;`);
        sections.push(`  createdAt: Date;`);
        sections.push(`  updatedAt: Date;`);
        sections.push(`}`);
        sections.push('```\n');
      });
    } else {
      sections.push(`*Data models to be defined based on requirements*\n`);
    }

    // Interfaces
    sections.push(`## Interfaces\n`);
    if (architectureDetails.interfaces.length > 0) {
      architectureDetails.interfaces.forEach((iface, index) => {
        sections.push(`### ${index + 1}. ${iface}\n`);
        sections.push('```typescript');
        sections.push(`interface ${iface} {`);
        sections.push(`  // Define interface methods`);
        sections.push(`}`);
        sections.push('```\n');
      });
    } else {
      sections.push(`*Interfaces to be defined based on component interactions*\n`);
    }

    // Design Patterns
    sections.push(`## Design Patterns\n`);
    if (architectureDetails.patterns.length > 0) {
      architectureDetails.patterns.forEach((pattern, index) => {
        sections.push(`### ${index + 1}. ${pattern}\n`);
        sections.push(`**Purpose:** *Explain why this pattern is used*\n`);
        sections.push(`**Implementation:** *Describe how the pattern is implemented*\n`);
      });
    } else {
      sections.push(`### Singleton Pattern\n`);
      sections.push(`Used for core services that should have only one instance.\n`);
      sections.push(`### Observer Pattern\n`);
      sections.push(`Used for event-driven communication between components.\n`);
      sections.push(`### Factory Pattern\n`);
      sections.push(`Used for creating instances of different types based on configuration.\n`);
    }

    // Class Diagrams
    sections.push(`## Class Diagrams\n`);
    sections.push('```');
    sections.push(`┌─────────────────────┐`);
    sections.push(`│   MainComponent     │`);
    sections.push(`├─────────────────────┤`);
    sections.push(`│ - property: type    │`);
    sections.push(`├─────────────────────┤`);
    sections.push(`│ + method(): void    │`);
    sections.push(`└─────────────────────┘`);
    sections.push('```\n');

    // Sequence Diagrams
    sections.push(`## Sequence Diagrams\n`);
    sections.push(`### Main Workflow\n`);
    sections.push('```');
    sections.push(`User -> Extension: Trigger Action`);
    sections.push(`Extension -> Core: Process Request`);
    sections.push(`Core -> Core: Execute Logic`);
    sections.push(`Core -> Extension: Return Result`);
    sections.push(`Extension -> Webview: Update UI`);
    sections.push(`Webview -> User: Display Result`);
    sections.push('```\n');

    // State Management
    sections.push(`## State Management\n`);
    sections.push(`### State Structure\n`);
    sections.push('```typescript');
    sections.push(`interface FeatureState {`);
    sections.push(`  // Define state properties`);
    sections.push(`  isLoading: boolean;`);
    sections.push(`  data: any[];`);
    sections.push(`  error: string | null;`);
    sections.push(`}`);
    sections.push('```\n');

    sections.push(`### State Transitions\n`);
    sections.push(`1. **Initial State:** System starts in idle state`);
    sections.push(`2. **Loading State:** User triggers action, system processes`);
    sections.push(`3. **Success State:** Operation completes successfully`);
    sections.push(`4. **Error State:** Operation fails, error is displayed\n`);

    // API Design
    sections.push(`## API Design\n`);
    sections.push(`### Public Methods\n`);
    sections.push('```typescript');
    sections.push(`class FeatureAPI {`);
    sections.push(`  /**`);
    sections.push(`   * Initialize the feature`);
    sections.push(`   */`);
    sections.push(`  public async initialize(): Promise<void> {}`);
    sections.push(``);
    sections.push(`  /**`);
    sections.push(`   * Execute main operation`);
    sections.push(`   */`);
    sections.push(`  public async execute(params: any): Promise<any> {}`);
    sections.push(``);
    sections.push(`  /**`);
    sections.push(`   * Clean up resources`);
    sections.push(`   */`);
    sections.push(`  public dispose(): void {}`);
    sections.push(`}`);
    sections.push('```\n');

    // Error Handling
    sections.push(`## Error Handling\n`);
    sections.push(`### Error Types\n`);
    sections.push('```typescript');
    sections.push(`enum ErrorType {`);
    sections.push(`  VALIDATION_ERROR = 'validation_error',`);
    sections.push(`  PROCESSING_ERROR = 'processing_error',`);
    sections.push(`  NETWORK_ERROR = 'network_error',`);
    sections.push(`  SYSTEM_ERROR = 'system_error'`);
    sections.push(`}`);
    sections.push('```\n');

    sections.push(`### Error Recovery Strategies\n`);
    sections.push(`1. **Validation Errors:** Display user-friendly message, allow correction`);
    sections.push(`2. **Processing Errors:** Log error, attempt retry with exponential backoff`);
    sections.push(`3. **Network Errors:** Retry with timeout, fallback to cached data`);
    sections.push(`4. **System Errors:** Log error, graceful degradation, notify user\n`);

    // Performance Considerations
    sections.push(`## Performance Considerations\n`);
    sections.push(`### Optimization Strategies\n`);
    sections.push(`1. **Lazy Loading:** Load components on demand`);
    sections.push(`2. **Caching:** Cache frequently accessed data`);
    sections.push(`3. **Debouncing:** Debounce user input and file changes`);
    sections.push(`4. **Virtual Scrolling:** Use virtual scrolling for large lists`);
    sections.push(`5. **Code Splitting:** Split bundles for optimal loading\n`);

    sections.push(`### Performance Targets\n`);
    sections.push(`- Initial Load: < 1 second`);
    sections.push(`- User Interaction Response: < 100ms`);
    sections.push(`- Data Processing: < 2 seconds`);
    sections.push(`- Memory Usage: < 100MB\n`);

    // Security Considerations
    sections.push(`## Security Considerations\n`);
    sections.push(`### Input Validation\n`);
    sections.push(`- Validate all user inputs before processing`);
    sections.push(`- Sanitize file paths and command arguments`);
    sections.push(`- Implement rate limiting for API calls\n`);

    sections.push(`### Data Protection\n`);
    sections.push(`- Never log sensitive information`);
    sections.push(`- Use secure storage for credentials`);
    sections.push(`- Implement proper error handling without exposing internals\n`);

    // Testing Strategy
    sections.push(`## Testing Strategy\n`);
    sections.push(`### Unit Tests\n`);
    sections.push(`- Test all public methods and edge cases`);
    sections.push(`- Use dependency injection for easy mocking`);
    sections.push(`- Maintain high test coverage for critical paths\n`);

    sections.push(`### Integration Tests\n`);
    sections.push(`- Test complete workflows from UI to backend`);
    sections.push(`- Test VS Code integration and API usage`);
    sections.push(`- Validate performance requirements under load\n`);

    sections.push(`### Property-Based Tests\n`);
    sections.push(`- Use fast-check for property-based testing`);
    sections.push(`- Test correctness properties with minimum 100 iterations`);
    sections.push(`- Validate invariants across all inputs\n`);

    // Deployment
    sections.push(`## Deployment\n`);
    sections.push(`### Build Process\n`);
    sections.push(`1. Run TypeScript compiler`);
    sections.push(`2. Bundle webview with Vite`);
    sections.push(`3. Run all tests`);
    sections.push(`4. Package extension as VSIX\n`);

    sections.push(`### Rollout Strategy\n`);
    sections.push(`1. Deploy to development environment`);
    sections.push(`2. Internal testing and validation`);
    sections.push(`3. Beta release to selected users`);
    sections.push(`4. Production release to all users\n`);

    // Maintenance
    sections.push(`## Maintenance\n`);
    sections.push(`### Monitoring\n`);
    sections.push(`- Log all errors and warnings`);
    sections.push(`- Track performance metrics`);
    sections.push(`- Monitor user feedback and issues\n`);

    sections.push(`### Updates\n`);
    sections.push(`- Regular dependency updates`);
    sections.push(`- Security patches as needed`);
    sections.push(`- Feature enhancements based on feedback\n`);

    // Traceability
    sections.push(`## Requirements Traceability\n`);
    sections.push(`| Requirement ID | Design Component | Implementation File |`);
    sections.push(`|----------------|------------------|---------------------|`);
    sections.push(`| *TBD* | *TBD* | *TBD* |\n`);

    // Approval
    sections.push(`## Approval\n`);
    sections.push(`| Role | Name | Signature | Date |`);
    sections.push(`|------|------|-----------|------|`);
    sections.push(`| Technical Lead | | | |`);
    sections.push(`| Architect | | | |`);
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
}
