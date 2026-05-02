/**
 * INCOSEValidator - Validates requirements against INCOSE quality rules
 * Implements 42 INCOSE quality rules organized into 14 categories
 */

import { getAllINCOSERules, type INCOSERule } from './incose/INCOSERuleCategories';

export interface INCOSEValidationResult {
  isValid: boolean;
  errors: string[];
  score: number;
  ruleViolations: Array<{
    rule: string;
    description: string;
    line?: number;
  }>;
}

export class INCOSEValidator {
  private _rules: INCOSERule[];

  constructor() {
    this._rules = getAllINCOSERules();
  }

  /**
   * Validate requirements content against INCOSE quality rules
   */
  public validate(content: string): INCOSEValidationResult {
    const lines = content.split('\n');
    const errors: string[] = [];
    const ruleViolations: Array<{ rule: string; description: string; line?: number }> = [];

    let totalChecks = 0;
    let passedChecks = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Skip empty lines, headers, and comments
      if (!line || line.startsWith('#') || line.startsWith('//')) {
        continue;
      }

      // Check if line contains "SHALL" (indicating a requirement)
      if (line.toUpperCase().includes('SHALL')) {
        // Apply all rules to this requirement
        for (const rule of this._rules) {
          totalChecks++;
          const passed = rule.validator(line);

          if (passed) {
            passedChecks++;
          } else {
            ruleViolations.push({
              rule: `${rule.id}: ${rule.name}`,
              description: rule.suggestion,
              line: i + 1,
            });
            errors.push(`Line ${i + 1}: ${rule.id} - ${rule.suggestion}`);
          }
        }
      }
    }

    // Calculate quality score (0-100)
    const score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;

    return {
      isValid: score >= 80, // 80% threshold for passing
      errors,
      score,
      ruleViolations,
    };
  }

  /**
   * Get all INCOSE rules
   */
  public getRules(): INCOSERule[] {
    return this._rules;
  }
}
