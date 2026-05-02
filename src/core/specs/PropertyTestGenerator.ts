/**
 * Property Test Generator - Generates property-based tests from requirements
 * Extracts correctness properties and generates fast-check tests
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import { FileOperationError } from './errors';
import { CorrectnessProperty, PropertyTest } from './types';

/**
 * Property Test Generator for creating property-based tests
 */
export class PropertyTestGenerator extends EventEmitter {
  private _specPath: string;

  constructor(specPath: string) {
    super();
    this._specPath = specPath;
  }

  /**
   * Extract correctness properties from requirements
   */
  public async extractProperties(requirementsPath: string): Promise<CorrectnessProperty[]> {
    try {
      const content = await fs.readFile(requirementsPath, 'utf8');
      const properties: CorrectnessProperty[] = [];

      // Parse EARS patterns to extract properties
      const earsPatterns = this._parseEARSPatterns(content);

      for (const pattern of earsPatterns) {
        const property = this._convertToProperty(pattern);
        properties.push(property);
      }

      this.emit('properties-extracted', {
        count: properties.length,
        timestamp: new Date(),
      });

      return properties;
    } catch (error) {
      throw new FileOperationError(
        requirementsPath,
        'extract-properties',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Generate property-based tests
   */
  public async generatePropertyTests(properties: CorrectnessProperty[]): Promise<PropertyTest[]> {
    const tests: PropertyTest[] = [];

    for (const property of properties) {
      const test = this._generatePropertyTest(property);
      tests.push(test);
    }

    this.emit('property-tests-generated', {
      count: tests.length,
      timestamp: new Date(),
    });

    return tests;
  }

  /**
   * Generate test file
   */
  public async generateTestFile(
    properties: CorrectnessProperty[],
    framework: 'jest' | 'vitest' = 'vitest'
  ): Promise<string> {
    const tests = await this.generatePropertyTests(properties);

    const testCode = this._generateTestFileContent(tests, framework);

    return testCode;
  }

  /**
   * Parse EARS patterns from requirements
   */
  private _parseEARSPatterns(
    content: string
  ): Array<{ type: string; condition: string; action: string }> {
    const patterns: Array<{ type: string; condition: string; action: string }> = [];

    // EARS pattern: "The [system] SHALL [action]"
    const shallPattern = /THE\s+(.+?)\s+SHALL\s+(.+?)(?:\.|$)/gi;
    let match;

    while ((match = shallPattern.exec(content)) !== null) {
      patterns.push({
        type: 'SHALL',
        condition: match[1],
        action: match[2],
      });
    }

    // EARS pattern: "IF [condition] THEN [action]"
    const ifThenPattern = /IF\s+(.+?)\s+THEN\s+(.+?)(?:\.|$)/gi;

    while ((match = ifThenPattern.exec(content)) !== null) {
      patterns.push({
        type: 'IF_THEN',
        condition: match[1],
        action: match[2],
      });
    }

    // EARS pattern: "WHEN [event] [action]"
    const whenPattern = /WHEN\s+(.+?)\s+(.+?)(?:\.|$)/gi;

    while ((match = whenPattern.exec(content)) !== null) {
      patterns.push({
        type: 'WHEN',
        condition: match[1],
        action: match[2],
      });
    }

    return patterns;
  }

  /**
   * Convert EARS pattern to correctness property
   */
  private _convertToProperty(pattern: {
    type: string;
    condition: string;
    action: string;
  }): CorrectnessProperty {
    const id = `prop-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    return {
      id,
      name: `Property: ${pattern.type}`,
      description: `${pattern.condition} → ${pattern.action}`,
      specification: `FOR ALL inputs, IF ${pattern.condition} THEN ${pattern.action}`,
      testCode: this._generatePropertyTestCode(pattern),
      expectedBehavior: pattern.action,
    };
  }

  /**
   * Generate property test code
   */
  private _generatePropertyTestCode(pattern: {
    type: string;
    condition: string;
    action: string;
  }): string {
    return `
// Property test for: ${pattern.condition} → ${pattern.action}
fc.assert(
  fc.property(fc.anything(), (input) => {
    // Check condition
    if (${this._convertConditionToCode(pattern.condition)}) {
      // Verify action
      return ${this._convertActionToCode(pattern.action)};
    }
    return true;
  })
);
    `.trim();
  }

  /**
   * Convert condition to code
   */
  private _convertConditionToCode(condition: string): string {
    // Simple conversion - in production, this would be more sophisticated
    return `(${condition.toLowerCase().replace(/\s+/g, ' ')})`;
  }

  /**
   * Convert action to code
   */
  private _convertActionToCode(action: string): string {
    // Simple conversion - in production, this would be more sophisticated
    return `(${action.toLowerCase().replace(/\s+/g, ' ')})`;
  }

  /**
   * Generate property test
   */
  private _generatePropertyTest(property: CorrectnessProperty): PropertyTest {
    return {
      id: property.id,
      property,
      testCode: property.testCode,
      arbitraries: ['fc.anything()', 'fc.string()', 'fc.integer()'],
      predicate: property.expectedBehavior,
    };
  }

  /**
   * Generate test file content
   */
  private _generateTestFileContent(tests: PropertyTest[], framework: 'jest' | 'vitest'): string {
    const imports =
      framework === 'vitest'
        ? `import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';`
        : `import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';`;

    const testCases = tests
      .map(
        test => `
  it('${test.property.name}', () => {
    ${test.testCode}
  });
    `
      )
      .join('\n');

    return `${imports}

describe('Property-Based Tests', () => {
${testCases}
});
    `.trim();
  }
}
