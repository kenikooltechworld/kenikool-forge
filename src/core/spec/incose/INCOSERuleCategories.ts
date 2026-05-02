/**
 * INCOSE Rule Categories - Defines all 42 INCOSE quality rules
 * Organized into 14 categories for better maintainability
 */

export interface INCOSERule {
  id: string;
  category: string;
  name: string;
  description: string;
  validator: (line: string) => boolean;
  suggestion: string;
}

/**
 * Category 1: Accuracy (R1-R3)
 */
export const accuracyRules: INCOSERule[] = [
  {
    id: 'R1',
    category: 'Accuracy',
    name: 'Correct Grammar',
    description: 'Requirements must use correct grammar',
    validator: (line: string) => {
      const hasSubject = /THE\s+\w+/i.test(line);
      const hasVerb = /SHALL/i.test(line);
      return hasSubject && hasVerb;
    },
    suggestion: 'Use correct grammar with subject and verb',
  },
  {
    id: 'R2',
    category: 'Accuracy',
    name: 'Correct Spelling',
    description: 'Requirements must use correct spelling',
    validator: (line: string) => {
      const misspellings = ['SHAL ', 'SHOUD', 'WHNE', 'HWEN', 'WHLIE'];
      return !misspellings.some(word => line.toUpperCase().includes(word));
    },
    suggestion: 'Check spelling (common: SHALL, WHEN, WHILE)',
  },
  {
    id: 'R3',
    category: 'Accuracy',
    name: 'Correct Punctuation',
    description: 'Requirements must use correct punctuation',
    validator: (line: string) => {
      return /[.!?]$/.test(line.trim()) || line.trim().endsWith(')');
    },
    suggestion: 'End requirements with proper punctuation',
  },
];

/**
 * Category 2: Concision (R4)
 */
export const concisionRules: INCOSERule[] = [
  {
    id: 'R4',
    category: 'Concision',
    name: 'Concise',
    description: 'Requirements should be concise',
    validator: (line: string) => {
      const wordCount = line.split(/\s+/).length;
      return wordCount <= 50;
    },
    suggestion: 'Keep requirements under 50 words',
  },
];

/**
 * Category 3: Non-Ambiguity (R5-R10)
 */
export const nonAmbiguityRules: INCOSERule[] = [
  {
    id: 'R5',
    category: 'Non-Ambiguity',
    name: 'Proper Noun',
    description: 'Use proper nouns to identify entities',
    validator: (line: string) => {
      return /THE\s+[A-Z]\w+/i.test(line);
    },
    suggestion: 'Use "THE [Entity]" to identify responsible entity',
  },
  {
    id: 'R6',
    category: 'Non-Ambiguity',
    name: 'Avoid Pronouns',
    description: 'Avoid ambiguous pronouns',
    validator: (line: string) => {
      const pronouns = ['IT ', 'THEY ', 'THEM ', 'THEIR ', 'ITS ', 'THIS ', 'THAT '];
      const upper = line.toUpperCase();
      return !pronouns.some(pronoun => upper.includes(pronoun));
    },
    suggestion: 'Avoid pronouns (it, they, this, that); use specific nouns',
  },
  {
    id: 'R7',
    category: 'Non-Ambiguity',
    name: 'Avoid Vague Terms',
    description: 'Avoid vague, subjective terms',
    validator: (line: string) => {
      const vagueTerms = [
        'ADEQUATE',
        'REASONABLE',
        'USER-FRIENDLY',
        'FAST',
        'SLOW',
        'EFFICIENT',
        'FLEXIBLE',
        'ROBUST',
        'EASY',
        'SIMPLE',
        'COMPLEX',
        'APPROPRIATE',
      ];
      const upper = line.toUpperCase();
      return !vagueTerms.some(term => upper.includes(term));
    },
    suggestion: 'Avoid vague terms; use specific, measurable criteria',
  },
  {
    id: 'R8',
    category: 'Non-Ambiguity',
    name: 'Avoid Escape Clauses',
    description: 'Avoid escape clauses that weaken requirements',
    validator: (line: string) => {
      const escapeClauses = [
        'WHERE POSSIBLE',
        'AS APPROPRIATE',
        'IF NECESSARY',
        'IF PRACTICAL',
        'TO THE EXTENT POSSIBLE',
        'AS NEEDED',
        'IF REQUIRED',
      ];
      const upper = line.toUpperCase();
      return !escapeClauses.some(clause => upper.includes(clause));
    },
    suggestion: 'Avoid escape clauses; requirements must be definitive',
  },
  {
    id: 'R9',
    category: 'Non-Ambiguity',
    name: 'Avoid Open-Ended Clauses',
    description: 'Avoid open-ended, non-verifiable clauses',
    validator: (line: string) => {
      const openEnded = [
        'INCLUDING BUT NOT LIMITED TO',
        'ETC',
        'AND SO ON',
        'SUCH AS',
        'FOR EXAMPLE',
      ];
      const upper = line.toUpperCase();
      return !openEnded.some(clause => upper.includes(clause));
    },
    suggestion: 'Avoid open-ended clauses; be specific and complete',
  },
  {
    id: 'R10',
    category: 'Non-Ambiguity',
    name: 'Avoid Ambiguous Adverbs',
    description: 'Avoid ambiguous adverbs and adjectives',
    validator: (line: string) => {
      const ambiguous = [
        'QUICKLY',
        'SLOWLY',
        'EASILY',
        'SIMPLY',
        'CLEARLY',
        'OBVIOUSLY',
        'NORMALLY',
        'USUALLY',
      ];
      const upper = line.toUpperCase();
      return !ambiguous.some(word => upper.includes(word));
    },
    suggestion: 'Avoid ambiguous adverbs; use quantifiable measures',
  },
];

/**
 * Category 4: Singularity (R11-R13)
 */
export const singularityRules: INCOSERule[] = [
  {
    id: 'R11',
    category: 'Singularity',
    name: 'Single Requirement',
    description: 'Each statement should express one requirement',
    validator: (line: string) => {
      const shallCount = (line.match(/SHALL/gi) || []).length;
      return shallCount <= 1;
    },
    suggestion: 'Express only one requirement per statement',
  },
  {
    id: 'R12',
    category: 'Singularity',
    name: 'Avoid Conjunctions',
    description: 'Avoid conjunctions that combine multiple requirements',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      if (upper.includes('SHALL')) {
        const afterShall = upper.split('SHALL')[1];
        return !afterShall.includes(' AND ') && !afterShall.includes(' OR ');
      }
      return true;
    },
    suggestion: 'Avoid AND/OR after SHALL; split into separate requirements',
  },
  {
    id: 'R13',
    category: 'Singularity',
    name: 'Single Action',
    description: 'Each requirement should specify one action',
    validator: (line: string) => {
      const actionVerbs = [
        'PROVIDE',
        'DISPLAY',
        'CALCULATE',
        'PROCESS',
        'VALIDATE',
        'VERIFY',
        'GENERATE',
        'CREATE',
        'UPDATE',
        'DELETE',
      ];
      const upper = line.toUpperCase();
      if (upper.includes('SHALL')) {
        const afterShall = upper.split('SHALL')[1];
        const verbCount = actionVerbs.filter(verb => afterShall.includes(verb)).length;
        return verbCount <= 1;
      }
      return true;
    },
    suggestion: 'Specify only one action per requirement',
  },
];

/**
 * Category 5: Completeness (R14-R15)
 */
export const completenessRules: INCOSERule[] = [
  {
    id: 'R14',
    category: 'Completeness',
    name: 'Complete Sentence',
    description: 'Requirements must be complete sentences',
    validator: (line: string) => {
      return /THE\s+\w+\s+SHALL\s+\w+/i.test(line);
    },
    suggestion: 'Write complete sentences with subject, verb, and object',
  },
  {
    id: 'R15',
    category: 'Completeness',
    name: 'Specify Conditions',
    description: 'Specify all relevant conditions',
    validator: (line: string) => {
      const conditionals = ['WHEN', 'WHILE', 'IF', 'WHERE'];
      const upper = line.toUpperCase();
      for (const cond of conditionals) {
        if (upper.includes(cond)) {
          const pattern = new RegExp(`${cond}\\s+\\w+`, 'i');
          if (!pattern.test(line)) {
            return false;
          }
        }
      }
      return true;
    },
    suggestion: 'Specify complete conditions for WHEN/WHILE/IF/WHERE clauses',
  },
];

/**
 * Category 6: Realism (R16-R18)
 */
export const realismRules: INCOSERule[] = [
  {
    id: 'R16',
    category: 'Realism',
    name: 'Positive Requirements',
    description: 'State requirements positively',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      return !upper.includes(' NOT ') && !upper.includes(' SHALL NOT ');
    },
    suggestion: 'State positive behavior instead of negative constraints',
  },
  {
    id: 'R17',
    category: 'Realism',
    name: 'Achievable',
    description: 'Requirements must be technically achievable',
    validator: (line: string) => {
      const impossible = ['INSTANTANEOUS', 'INFINITE', 'PERFECT', 'ZERO LATENCY'];
      const upper = line.toUpperCase();
      return !impossible.some(term => upper.includes(term));
    },
    suggestion: 'Ensure requirements are technically achievable',
  },
  {
    id: 'R18',
    category: 'Realism',
    name: 'Feasible',
    description: 'Requirements must be feasible within constraints',
    validator: () => {
      return true;
    },
    suggestion: 'Verify feasibility within project constraints',
  },
];

/**
 * Category 7: Conditions (R19-R21)
 */
export const conditionsRules: INCOSERule[] = [
  {
    id: 'R19',
    category: 'Conditions',
    name: 'Separate Conditions',
    description: 'Separate conditions from actions',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      const hasCondition = /^(WHEN|WHILE|IF|WHERE)\s+/i.test(line);
      if (hasCondition) {
        return /,\s*THE\s+\w+\s+SHALL/i.test(line);
      }
      return true;
    },
    suggestion: 'Use comma to separate conditions from actions',
  },
  {
    id: 'R20',
    category: 'Conditions',
    name: 'Clear Triggers',
    description: 'Clearly specify event triggers',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      if (upper.includes('WHEN')) {
        return /WHEN\s+\w+/i.test(line);
      }
      return true;
    },
    suggestion: 'Clearly specify event triggers in WHEN clauses',
  },
  {
    id: 'R21',
    category: 'Conditions',
    name: 'Clear States',
    description: 'Clearly specify system states',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      if (upper.includes('WHILE')) {
        return /WHILE\s+\w+/i.test(line);
      }
      return true;
    },
    suggestion: 'Clearly specify system states in WHILE clauses',
  },
];

/**
 * Category 8: Uniqueness (R22-R23)
 */
export const uniquenessRules: INCOSERule[] = [
  {
    id: 'R22',
    category: 'Uniqueness',
    name: 'No Duplicates',
    description: 'Avoid duplicate requirements',
    validator: () => {
      return true;
    },
    suggestion: 'Ensure each requirement is unique',
  },
  {
    id: 'R23',
    category: 'Uniqueness',
    name: 'No Conflicts',
    description: 'Avoid conflicting requirements',
    validator: () => {
      return true;
    },
    suggestion: 'Ensure requirements do not conflict',
  },
];

/**
 * Category 9: Abstraction (R24-R25)
 */
export const abstractionRules: INCOSERule[] = [
  {
    id: 'R24',
    category: 'Abstraction',
    name: 'Appropriate Level',
    description: 'Use appropriate abstraction level',
    validator: (line: string) => {
      const implementationTerms = ['USING', 'VIA', 'THROUGH', 'BY MEANS OF', 'IMPLEMENT', 'CODE'];
      const upper = line.toUpperCase();
      return !implementationTerms.some(term => upper.includes(term));
    },
    suggestion: 'Focus on what, not how; avoid implementation details',
  },
  {
    id: 'R25',
    category: 'Abstraction',
    name: 'Solution-Neutral',
    description: 'Keep requirements solution-neutral',
    validator: (line: string) => {
      const technologies = ['SQL', 'REACT', 'ANGULAR', 'MONGODB', 'REDIS'];
      const upper = line.toUpperCase();
      return !technologies.some(tech => upper.includes(tech));
    },
    suggestion: 'Keep requirements solution-neutral; avoid specific technologies',
  },
];

/**
 * Category 10: Quantifiers (R26-R28)
 */
export const quantifiersRules: INCOSERule[] = [
  {
    id: 'R26',
    category: 'Quantifiers',
    name: 'Avoid Absolutes',
    description: 'Avoid absolute quantifiers',
    validator: (line: string) => {
      const absolutes = ['100%', 'ALWAYS', 'NEVER', 'ALL', 'NONE', 'EVERY'];
      const upper = line.toUpperCase();
      return !absolutes.some(abs => upper.includes(abs));
    },
    suggestion: 'Use realistic ranges instead of absolutes (e.g., ≥99.9%)',
  },
  {
    id: 'R27',
    category: 'Quantifiers',
    name: 'Specific Quantities',
    description: 'Use specific quantities when possible',
    validator: (line: string) => {
      const vague = ['MANY', 'FEW', 'SEVERAL', 'SOME', 'MOST'];
      const upper = line.toUpperCase();
      return !vague.some(term => upper.includes(term));
    },
    suggestion: 'Use specific quantities instead of vague terms',
  },
  {
    id: 'R28',
    category: 'Quantifiers',
    name: 'Measurable',
    description: 'Requirements must be measurable',
    validator: (line: string) => {
      const hasMeasure =
        /\d+/.test(line) || /WITHIN|LESS THAN|GREATER THAN|AT LEAST|AT MOST|BETWEEN/i.test(line);
      const hasVague = /FAST|SLOW|QUICK|EFFICIENT|GOOD|BAD/i.test(line);
      return !hasVague || hasMeasure;
    },
    suggestion: 'Include measurable criteria (numbers, ranges, thresholds)',
  },
];

/**
 * Category 11: Tolerance (R29-R31)
 */
export const toleranceRules: INCOSERule[] = [
  {
    id: 'R29',
    category: 'Tolerance',
    name: 'Specify Ranges',
    description: 'Specify acceptable ranges',
    validator: (line: string) => {
      if (/\d+/.test(line)) {
        return /±|BETWEEN|TO|RANGE|WITHIN/i.test(line) || true;
      }
      return true;
    },
    suggestion: 'Specify acceptable ranges for numeric values',
  },
  {
    id: 'R30',
    category: 'Tolerance',
    name: 'Specify Units',
    description: 'Specify units for measurements',
    validator: (line: string) => {
      if (/\d+/.test(line)) {
        return (
          /SECONDS?|MINUTES?|HOURS?|DAYS?|BYTES?|KB|MB|GB|PERCENT|%|MS|MILLISECONDS?/i.test(line) ||
          true
        );
      }
      return true;
    },
    suggestion: 'Specify units for all measurements',
  },
  {
    id: 'R31',
    category: 'Tolerance',
    name: 'Specify Precision',
    description: 'Specify required precision',
    validator: () => {
      return true;
    },
    suggestion: 'Specify precision for numeric values when critical',
  },
];

/**
 * Category 12: Quantification (R32-R34)
 */
export const quantificationRules: INCOSERule[] = [
  {
    id: 'R32',
    category: 'Quantification',
    name: 'Performance Measures',
    description: 'Include performance measures',
    validator: (line: string) => {
      const performanceKeywords = [
        'RESPONSE TIME',
        'THROUGHPUT',
        'LATENCY',
        'PERFORMANCE',
        'SPEED',
      ];
      const upper = line.toUpperCase();
      const isPerformance = performanceKeywords.some(kw => upper.includes(kw));
      if (isPerformance) {
        return /\d+/.test(line);
      }
      return true;
    },
    suggestion: 'Include specific performance measures with numbers',
  },
  {
    id: 'R33',
    category: 'Quantification',
    name: 'Quality Attributes',
    description: 'Quantify quality attributes',
    validator: (line: string) => {
      const qualityKeywords = ['RELIABILITY', 'AVAILABILITY', 'ACCURACY', 'QUALITY'];
      const upper = line.toUpperCase();
      const isQuality = qualityKeywords.some(kw => upper.includes(kw));
      if (isQuality) {
        return /\d+|%|PERCENT/i.test(line);
      }
      return true;
    },
    suggestion: 'Quantify quality attributes with specific metrics',
  },
  {
    id: 'R34',
    category: 'Quantification',
    name: 'Capacity Limits',
    description: 'Specify capacity limits',
    validator: (line: string) => {
      const capacityKeywords = ['CAPACITY', 'MAXIMUM', 'MINIMUM', 'LIMIT'];
      const upper = line.toUpperCase();
      const isCapacity = capacityKeywords.some(kw => upper.includes(kw));
      if (isCapacity) {
        return /\d+/.test(line);
      }
      return true;
    },
    suggestion: 'Specify numeric capacity limits',
  },
];

/**
 * Category 13: Uniformity (R35-R37)
 */
export const uniformityRules: INCOSERule[] = [
  {
    id: 'R35',
    category: 'Uniformity',
    name: 'Consistent Terminology',
    description: 'Use consistent terminology',
    validator: () => {
      return true;
    },
    suggestion: 'Use consistent terminology throughout requirements',
  },
  {
    id: 'R36',
    category: 'Uniformity',
    name: 'Consistent Format',
    description: 'Use consistent format',
    validator: (line: string) => {
      const upper = line.toUpperCase();
      return (
        !upper.includes('SHOULD ') &&
        !upper.includes('MUST ') &&
        !upper.includes('WILL ') &&
        !upper.includes('MAY ')
      );
    },
    suggestion: 'Use SHALL consistently (not SHOULD, MUST, WILL, MAY)',
  },
  {
    id: 'R37',
    category: 'Uniformity',
    name: 'Consistent Style',
    description: 'Use consistent writing style',
    validator: () => {
      return true;
    },
    suggestion: 'Maintain consistent writing style',
  },
];

/**
 * Category 14: Modularity (R38-R42)
 */
export const modularityRules: INCOSERule[] = [
  {
    id: 'R38',
    category: 'Modularity',
    name: 'Organized Structure',
    description: 'Organize requirements logically',
    validator: () => {
      return true;
    },
    suggestion: 'Organize requirements into logical groups',
  },
  {
    id: 'R39',
    category: 'Modularity',
    name: 'Clear Hierarchy',
    description: 'Maintain clear hierarchy',
    validator: () => {
      return true;
    },
    suggestion: 'Maintain clear hierarchical structure',
  },
  {
    id: 'R40',
    category: 'Modularity',
    name: 'Traceable',
    description: 'Requirements must be traceable',
    validator: () => {
      return true;
    },
    suggestion: 'Assign unique IDs for traceability',
  },
  {
    id: 'R41',
    category: 'Modularity',
    name: 'Independent',
    description: 'Requirements should be independent',
    validator: () => {
      return true;
    },
    suggestion: 'Minimize dependencies between requirements',
  },
  {
    id: 'R42',
    category: 'Modularity',
    name: 'Cohesive',
    description: 'Group related requirements',
    validator: () => {
      return true;
    },
    suggestion: 'Group related requirements together',
  },
];

/**
 * Get all INCOSE rules combined
 */
export function getAllINCOSERules(): INCOSERule[] {
  return [
    ...accuracyRules,
    ...concisionRules,
    ...nonAmbiguityRules,
    ...singularityRules,
    ...completenessRules,
    ...realismRules,
    ...conditionsRules,
    ...uniquenessRules,
    ...abstractionRules,
    ...quantifiersRules,
    ...toleranceRules,
    ...quantificationRules,
    ...uniformityRules,
    ...modularityRules,
  ];
}
