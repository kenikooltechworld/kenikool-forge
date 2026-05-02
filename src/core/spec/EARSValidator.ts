/**
 * EARSValidator - Validates requirements against EARS patterns
 * EARS: Easy Approach to Requirements Syntax
 */

export interface EARSPattern {
  type: 'ubiquitous' | 'event-driven' | 'state-driven' | 'unwanted' | 'optional' | 'complex';
  pattern: RegExp;
  template: string;
  description: string;
}

export interface EARSValidationResult {
  isValid: boolean;
  errors: string[];
  suggestions: string[];
  detectedPatterns: Array<{
    type: string;
    line: number;
    text: string;
  }>;
}

export class EARSValidator {
  private _patterns: EARSPattern[];

  constructor() {
    this._patterns = [
      {
        type: 'ubiquitous',
        pattern: /THE\s+\w+\s+SHALL\s+/i,
        template: 'THE [entity] SHALL [action] [object] [performance measure]',
        description: 'Requirements that always apply',
      },
      {
        type: 'event-driven',
        pattern: /WHEN\s+.+,\s*THE\s+\w+\s+SHALL\s+/i,
        template: 'WHEN [trigger occurs], THE [entity] SHALL [action]',
        description: 'Requirements triggered by specific events',
      },
      {
        type: 'state-driven',
        pattern: /WHILE\s+.+,\s*THE\s+\w+\s+SHALL\s+/i,
        template: 'WHILE [system is in state], THE [entity] SHALL [action]',
        description: 'Requirements that apply in specific states',
      },
      {
        type: 'unwanted',
        pattern: /IF\s+.+,\s*THEN\s+THE\s+\w+\s+SHALL\s+/i,
        template: 'IF [undesired event], THEN THE [entity] SHALL [response]',
        description: 'Requirements for handling unwanted behavior',
      },
      {
        type: 'optional',
        pattern: /WHERE\s+.+,\s*THE\s+\w+\s+SHALL\s+/i,
        template: 'WHERE [feature is present], THE [entity] SHALL [action]',
        description: 'Requirements for optional features',
      },
      {
        type: 'complex',
        pattern: /(WHEN|WHILE|IF|WHERE)\s+.+\s+(AND|OR)\s+.+,\s*THE\s+\w+\s+SHALL\s+/i,
        template: 'WHEN [event] AND WHILE [state], THE [entity] SHALL [action]',
        description: 'Complex requirements combining multiple conditions',
      },
    ];
  }

  /**
   * Validate requirements content against EARS patterns
   */
  public validate(content: string): EARSValidationResult {
    const lines = content.split('\n');
    const errors: string[] = [];
    const suggestions: string[] = [];
    const detectedPatterns: Array<{ type: string; line: number; text: string }> = [];

    let requirementCount = 0;
    let earsCompliantCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines, headers, and comments
      if (!line || line.startsWith('#') || line.startsWith('//')) {
        continue;
      }

      // Check if line contains "SHALL" (indicating a requirement)
      if (line.toUpperCase().includes('SHALL')) {
        requirementCount++;

        // Check against EARS patterns
        let matchedPattern = false;
        for (const pattern of this._patterns) {
          if (pattern.pattern.test(line)) {
            matchedPattern = true;
            earsCompliantCount++;
            detectedPatterns.push({
              type: pattern.type,
              line: i + 1,
              text: line,
            });
            break;
          }
        }

        if (!matchedPattern) {
          errors.push(
            `Line ${i + 1}: Requirement does not follow EARS pattern. Consider using: ${this._suggestPattern(line)}`
          );
        }

        // Check for common anti-patterns
        this._checkAntiPatterns(line, i + 1, errors, suggestions);
      }
    }

    // Calculate compliance percentage
    const complianceRate =
      requirementCount > 0 ? (earsCompliantCount / requirementCount) * 100 : 100;

    if (complianceRate < 80) {
      suggestions.push(
        `EARS compliance is ${complianceRate.toFixed(1)}%. Aim for at least 80% compliance.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      suggestions,
      detectedPatterns,
    };
  }

  /**
   * Get EARS pattern templates
   */
  public getPatternTemplates(): EARSPattern[] {
    return this._patterns;
  }

  /**
   * Suggest appropriate EARS pattern for a requirement
   */
  private _suggestPattern(requirement: string): string {
    const upper = requirement.toUpperCase();

    if (upper.includes('WHEN')) {
      return this._patterns.find(p => p.type === 'event-driven')!.template;
    } else if (upper.includes('WHILE')) {
      return this._patterns.find(p => p.type === 'state-driven')!.template;
    } else if (upper.includes('IF')) {
      return this._patterns.find(p => p.type === 'unwanted')!.template;
    } else if (upper.includes('WHERE')) {
      return this._patterns.find(p => p.type === 'optional')!.template;
    } else {
      return this._patterns.find(p => p.type === 'ubiquitous')!.template;
    }
  }

  /**
   * Check for common anti-patterns in requirements
   */
  private _checkAntiPatterns(
    line: string,
    lineNumber: number,
    errors: string[],
    suggestions: string[]
  ): void {
    const upper = line.toUpperCase();

    // Check for vague terms (INCOSE R7)
    const vagueTerms = [
      'ADEQUATE',
      'REASONABLE',
      'USER-FRIENDLY',
      'FAST',
      'SLOW',
      'EFFICIENT',
      'FLEXIBLE',
      'ROBUST',
    ];
    for (const term of vagueTerms) {
      if (upper.includes(term)) {
        suggestions.push(
          `Line ${lineNumber}: Avoid vague term "${term}". Use specific, measurable criteria.`
        );
      }
    }

    // Check for escape clauses (INCOSE R8)
    const escapeClauses = [
      'WHERE POSSIBLE',
      'AS APPROPRIATE',
      'IF NECESSARY',
      'IF PRACTICAL',
      'TO THE EXTENT POSSIBLE',
    ];
    for (const clause of escapeClauses) {
      if (upper.includes(clause)) {
        errors.push(
          `Line ${lineNumber}: Avoid escape clause "${clause}". Requirements must be definitive.`
        );
      }
    }

    // Check for absolutes (INCOSE R26)
    const absolutes = ['100%', 'ALWAYS', 'NEVER', 'ALL', 'NONE', 'EVERY'];
    for (const absolute of absolutes) {
      if (upper.includes(absolute)) {
        suggestions.push(
          `Line ${lineNumber}: Avoid absolute "${absolute}". Use realistic ranges (e.g., ≥99.9%).`
        );
      }
    }

    // Check for "NOT" usage (INCOSE R16)
    if (upper.includes(' NOT ') || upper.includes(' SHALL NOT ')) {
      suggestions.push(
        `Line ${lineNumber}: Avoid negative requirements. Specify positive behavior instead.`
      );
    }

    // Check for combinators (INCOSE R19)
    const combinators = [' AND ', ' OR ', ' THEN ', ' UNLESS '];
    for (const combinator of combinators) {
      if (upper.includes(combinator) && upper.includes('SHALL')) {
        suggestions.push(
          `Line ${lineNumber}: Multiple actions detected. Consider splitting into separate requirements.`
        );
      }
    }

    // Check for missing "THE" (INCOSE R5)
    if (upper.includes('SHALL') && !upper.includes('THE ')) {
      suggestions.push(
        `Line ${lineNumber}: Use "THE [entity]" to clearly identify the responsible entity.`
      );
    }
  }
}
