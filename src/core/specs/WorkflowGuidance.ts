/**
 * Workflow Guidance - Provides clear workflow guidance and help
 * Implements NFR3 AC1: Provide clear workflow guidance
 */

import { EventEmitter } from 'events';
import { WorkflowType } from './types';

/**
 * Guidance step
 */
export interface GuidanceStep {
  id: string;
  title: string;
  description: string;
  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  nextSteps: string[];
  estimatedTime: string;
  documentation?: string;
}

/**
 * Workflow guide
 */
export interface WorkflowGuide {
  workflowType: WorkflowType;
  title: string;
  description: string;
  phases: GuidanceStep[];
  overview: string;
  bestPractices: string[];
  troubleshooting: Record<string, string>;
}

/**
 * Workflow Guidance
 */
export class WorkflowGuidance extends EventEmitter {
  private static readonly WORKFLOW_GUIDES: Record<WorkflowType, WorkflowGuide> = {
    'requirements-first': {
      workflowType: 'requirements-first',
      title: 'Requirements-First Workflow',
      description:
        'Start with clear business requirements, then design the solution, then implement tasks.',
      overview:
        'This workflow is ideal when you have clear business needs but are unsure about the technical approach. It ensures that requirements drive the design.',
      phases: [
        {
          id: 'phase-1-requirements',
          title: 'Phase 1: Create Requirements',
          description: 'Define what the system should do from a business perspective.',
          instructions: [
            'Write clear user stories describing what users need',
            'Define acceptance criteria for each requirement',
            'Use EARS patterns for structured requirements',
            'Get stakeholder approval before proceeding',
          ],
          tips: [
            'Focus on "what" not "how"',
            'Make requirements testable and measurable',
            'Involve stakeholders in the process',
            'Document assumptions and constraints',
          ],
          commonMistakes: [
            'Writing vague or ambiguous requirements',
            'Including implementation details in requirements',
            'Forgetting to define acceptance criteria',
            'Not getting stakeholder buy-in',
          ],
          nextSteps: ['Review requirements with team', 'Get approval', 'Proceed to design phase'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/requirements-first',
        },
        {
          id: 'phase-2-design',
          title: 'Phase 2: Create Design',
          description: 'Design the technical solution based on the requirements.',
          instructions: [
            'Create system architecture diagrams',
            'Define data models and APIs',
            'Specify algorithms and design patterns',
            'Document design decisions and rationale',
          ],
          tips: [
            'Keep design simple and maintainable',
            'Consider scalability and performance',
            'Document trade-offs and alternatives',
            'Get technical review from team',
          ],
          commonMistakes: [
            'Over-engineering the solution',
            'Ignoring non-functional requirements',
            'Not considering edge cases',
            'Insufficient documentation',
          ],
          nextSteps: ['Review design with team', 'Get approval', 'Proceed to tasks phase'],
          estimatedTime: '4-8 hours',
          documentation: 'https://docs.kenikoolforge.com/design',
        },
        {
          id: 'phase-3-tasks',
          title: 'Phase 3: Create Tasks',
          description: 'Break down the design into actionable implementation tasks.',
          instructions: [
            'Create task hierarchy with dependencies',
            'Define acceptance criteria for each task',
            'Estimate effort for each task',
            'Assign tasks to team members',
          ],
          tips: [
            'Keep tasks small and focused',
            'Clearly define dependencies',
            'Include testing in each task',
            'Plan for code review',
          ],
          commonMistakes: [
            'Creating tasks that are too large',
            'Missing dependencies between tasks',
            'Forgetting about testing',
            'Unrealistic time estimates',
          ],
          nextSteps: ['Execute tasks', 'Monitor progress', 'Adjust as needed'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/tasks',
        },
      ],
      bestPractices: [
        'Involve stakeholders throughout the process',
        'Document decisions and rationale',
        'Review each phase before proceeding',
        'Keep requirements and design in sync',
        'Use version control for all documents',
      ],
      troubleshooting: {
        'Requirements are too vague': 'Work with stakeholders to clarify and add more detail',
        'Design does not match requirements': 'Review both documents and identify gaps',
        'Tasks are too large': 'Break tasks into smaller, more focused subtasks',
        'Team is blocked on dependencies': 'Reorder tasks to minimize blocking',
      },
    },

    'design-first': {
      workflowType: 'design-first',
      title: 'Design-First Workflow',
      description:
        'Start with a clear technical design, then derive requirements, then implement tasks.',
      overview:
        'This workflow is ideal when you have a clear technical vision but need to formalize requirements. It ensures technical consistency.',
      phases: [
        {
          id: 'phase-1-design',
          title: 'Phase 1: Create Design',
          description: 'Define the technical solution architecture.',
          instructions: [
            'Create system architecture diagrams',
            'Define data models and APIs',
            'Specify algorithms and design patterns',
            'Document design decisions',
          ],
          tips: [
            'Start with high-level architecture',
            'Add low-level details incrementally',
            'Consider scalability and performance',
            'Document trade-offs',
          ],
          commonMistakes: [
            'Jumping to implementation details too early',
            'Not considering all stakeholder needs',
            'Insufficient documentation',
            'Not getting team feedback',
          ],
          nextSteps: ['Review design with team', 'Get approval', 'Proceed to requirements phase'],
          estimatedTime: '4-8 hours',
          documentation: 'https://docs.kenikoolforge.com/design-first',
        },
        {
          id: 'phase-2-requirements',
          title: 'Phase 2: Derive Requirements',
          description: 'Extract requirements from the design.',
          instructions: [
            'Identify functional requirements from design',
            'Define acceptance criteria',
            'Document non-functional requirements',
            'Get stakeholder validation',
          ],
          tips: [
            'Ensure requirements match design',
            'Make requirements testable',
            'Document assumptions',
            'Get stakeholder buy-in',
          ],
          commonMistakes: [
            'Requirements that do not match design',
            'Missing non-functional requirements',
            'Vague acceptance criteria',
            'Not validating with stakeholders',
          ],
          nextSteps: ['Review requirements with stakeholders', 'Get approval', 'Proceed to tasks'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/design-first-requirements',
        },
        {
          id: 'phase-3-tasks',
          title: 'Phase 3: Create Tasks',
          description: 'Break down the design into implementation tasks.',
          instructions: [
            'Create task hierarchy following design',
            'Define acceptance criteria',
            'Estimate effort',
            'Plan dependencies',
          ],
          tips: [
            'Follow design structure in tasks',
            'Keep tasks focused',
            'Include testing',
            'Plan for code review',
          ],
          commonMistakes: [
            'Tasks that deviate from design',
            'Missing dependencies',
            'Forgetting about testing',
            'Unrealistic estimates',
          ],
          nextSteps: ['Execute tasks', 'Monitor progress', 'Adjust as needed'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/design-first-tasks',
        },
      ],
      bestPractices: [
        'Keep design and requirements in sync',
        'Document design decisions',
        'Get team feedback on design',
        'Review each phase before proceeding',
        'Use version control',
      ],
      troubleshooting: {
        'Design is too complex': 'Simplify by focusing on core functionality',
        'Requirements do not match design': 'Adjust requirements to match design',
        'Team does not understand design': 'Add more documentation and diagrams',
        'Design needs to change': 'Update design and cascade changes to requirements and tasks',
      },
    },

    bugfix: {
      workflowType: 'bugfix',
      title: 'Bugfix Workflow',
      description: 'Fix a bug by identifying the root cause, designing a fix, and implementing it.',
      overview:
        'This workflow is ideal for fixing bugs. It uses bug condition methodology to ensure the fix is correct and does not introduce regressions.',
      phases: [
        {
          id: 'phase-1-bugfix',
          title: 'Phase 1: Define Bug Condition',
          description: 'Clearly define the bug and its root cause.',
          instructions: [
            'Describe the bug and its symptoms',
            'Define the bug condition C(X)',
            'Identify the root cause',
            'Create exploration tests',
          ],
          tips: [
            'Be specific about when the bug occurs',
            'Include reproduction steps',
            'Document the expected vs actual behavior',
            'Create tests that fail with the bug',
          ],
          commonMistakes: [
            'Vague bug descriptions',
            'Treating symptoms instead of root cause',
            'Not creating exploration tests',
            'Fixing the wrong issue',
          ],
          nextSteps: ['Verify bug exists', 'Get approval', 'Proceed to design phase'],
          estimatedTime: '1-2 hours',
          documentation: 'https://docs.kenikoolforge.com/bugfix-workflow',
        },
        {
          id: 'phase-2-design',
          title: 'Phase 2: Design Fix',
          description: 'Design the fix for the bug.',
          instructions: [
            'Analyze root cause',
            'Design the fix',
            'Consider edge cases',
            'Plan for regression testing',
          ],
          tips: [
            'Keep fix minimal and focused',
            'Consider side effects',
            'Plan comprehensive testing',
            'Document fix rationale',
          ],
          commonMistakes: [
            'Over-engineering the fix',
            'Not considering side effects',
            'Insufficient testing plan',
            'Not documenting the fix',
          ],
          nextSteps: ['Review fix design', 'Get approval', 'Proceed to tasks'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/bugfix-design',
        },
        {
          id: 'phase-3-tasks',
          title: 'Phase 3: Implement Fix',
          description: 'Implement and test the fix.',
          instructions: [
            'Implement the fix',
            'Run exploration tests (should pass)',
            'Run regression tests',
            'Verify fix is complete',
          ],
          tips: [
            'Implement fix carefully',
            'Run all tests',
            'Check for side effects',
            'Document changes',
          ],
          commonMistakes: [
            'Incomplete fix',
            'Introducing new bugs',
            'Not running all tests',
            'Not documenting changes',
          ],
          nextSteps: ['Verify fix', 'Deploy', 'Monitor for issues'],
          estimatedTime: '2-4 hours',
          documentation: 'https://docs.kenikoolforge.com/bugfix-tasks',
        },
      ],
      bestPractices: [
        'Always create exploration tests first',
        'Keep fixes minimal and focused',
        'Run comprehensive regression tests',
        'Document the bug and fix',
        'Monitor for similar bugs',
      ],
      troubleshooting: {
        'Bug is hard to reproduce': 'Create detailed reproduction steps and tests',
        'Fix introduces new bugs': 'Review fix design and add more tests',
        'Bug still occurs after fix': 'Verify root cause was correctly identified',
        'Fix is too complex': 'Simplify by focusing on root cause',
      },
    },
  };

  /**
   * Get workflow guide
   */
  public static getWorkflowGuide(workflowType: WorkflowType): WorkflowGuide {
    return this.WORKFLOW_GUIDES[workflowType];
  }

  /**
   * Get phase guidance
   */
  public static getPhaseGuidance(workflowType: WorkflowType, phaseId: string): GuidanceStep | null {
    const guide = this.WORKFLOW_GUIDES[workflowType];
    return guide.phases.find(p => p.id === phaseId) || null;
  }

  /**
   * Get next phase guidance
   */
  public static getNextPhaseGuidance(
    workflowType: WorkflowType,
    currentPhaseId: string
  ): GuidanceStep | null {
    const guide = this.WORKFLOW_GUIDES[workflowType];
    const currentIndex = guide.phases.findIndex(p => p.id === currentPhaseId);

    if (currentIndex === -1 || currentIndex === guide.phases.length - 1) {
      return null;
    }

    return guide.phases[currentIndex + 1];
  }

  /**
   * Get workflow overview
   */
  public static getWorkflowOverview(workflowType: WorkflowType): string {
    return this.WORKFLOW_GUIDES[workflowType].overview;
  }

  /**
   * Get best practices
   */
  public static getBestPractices(workflowType: WorkflowType): string[] {
    return this.WORKFLOW_GUIDES[workflowType].bestPractices;
  }

  /**
   * Get troubleshooting help
   */
  public static getTroubleshootingHelp(workflowType: WorkflowType, issue: string): string | null {
    const guide = this.WORKFLOW_GUIDES[workflowType];
    return guide.troubleshooting[issue] || null;
  }

  /**
   * Get all troubleshooting topics
   */
  public static getTroubleshootingTopics(workflowType: WorkflowType): string[] {
    const guide = this.WORKFLOW_GUIDES[workflowType];
    return Object.keys(guide.troubleshooting);
  }

  /**
   * Format guidance for display
   */
  public static formatGuidanceForDisplay(guidance: GuidanceStep): string {
    let formatted = `# ${guidance.title}\n\n`;
    formatted += `${guidance.description}\n\n`;

    formatted += '## Instructions\n';
    guidance.instructions.forEach((instruction, i) => {
      formatted += `${i + 1}. ${instruction}\n`;
    });

    formatted += '\n## Tips\n';
    guidance.tips.forEach(tip => {
      formatted += `- ${tip}\n`;
    });

    formatted += '\n## Common Mistakes to Avoid\n';
    guidance.commonMistakes.forEach(mistake => {
      formatted += `- ${mistake}\n`;
    });

    formatted += '\n## Next Steps\n';
    guidance.nextSteps.forEach(step => {
      formatted += `- ${step}\n`;
    });

    formatted += `\n**Estimated Time:** ${guidance.estimatedTime}\n`;

    if (guidance.documentation) {
      formatted += `\n[Learn More](${guidance.documentation})`;
    }

    return formatted;
  }
}
