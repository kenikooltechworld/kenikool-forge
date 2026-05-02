/**
 * Smart Response Generator
 * Generates intelligent responses based on prompt analysis and user preferences
 */

import {
  ActionSuggestion,
  PromptAnalysis,
  PromptCategory,
  ResponseApproach,
  ResponsePlan,
} from '../shared/types';
import { LearningSystem } from './LearningSystem';

export class SmartResponseGenerator {
  constructor(private learningSystem: LearningSystem) {}

  /**
   * Generate a smart response plan based on prompt analysis
   */
  public async generateResponsePlan(
    analysis: PromptAnalysis,
    conversationContext?: any
  ): Promise<ResponsePlan> {
    // Get personalized recommendations
    const recommendations = await this.learningSystem.getPersonalizedRecommendations(analysis);

    // Determine response approach
    const approach = this.determineResponseApproach(analysis, recommendations.approach);

    // Generate system message
    const systemMessage = await this.generateSmartSystemMessage(analysis, approach);

    // Generate follow-up options
    const followUpOptions = this.generateFollowUpOptions(analysis, approach);

    // Generate action suggestions
    const suggestedActions = this.generateActionSuggestions(analysis, approach);

    // Determine if permission is required
    const requiresPermission = this.determinesPermissionRequired(analysis, approach);

    return {
      approach,
      primaryResponse: this.generatePrimaryResponseGuidance(analysis, approach),
      followUpOptions,
      suggestedActions,
      requiresPermission,
      model: recommendations.model,
      tools: recommendations.tools,
      systemMessage,
    };
  }

  /**
   * Determine the optimal response approach
   */
  private determineResponseApproach(
    analysis: PromptAnalysis,
    learnedApproach: ResponseApproach
  ): ResponseApproach {
    // Use learned approach as primary, but apply safety rules

    switch (analysis.category) {
      case PromptCategory.QUESTION:
        // Always answer questions first, never jump to implementation
        return ResponseApproach.ANSWER_FIRST;

      case PromptCategory.INSTRUCTION:
        // Always confirm before taking action
        return ResponseApproach.CONFIRM_BEFORE_ACTION;

      case PromptCategory.DEBUGGING:
        // Explain the issue first, then suggest solutions
        return ResponseApproach.EXPLAIN_THEN_SUGGEST;

      case PromptCategory.PLANNING:
        // Collaborate on planning, don't assume requirements
        return ResponseApproach.COLLABORATIVE_PLANNING;

      case PromptCategory.CORRECTION:
        // Ask for clarification when corrected
        return ResponseApproach.REQUEST_CLARIFICATION;

      default:
        // Use learned approach for other categories
        return learnedApproach;
    }
  }

  /**
   * Generate smart system message based on analysis
   */
  private async generateSmartSystemMessage(
    analysis: PromptAnalysis,
    approach: ResponseApproach
  ): Promise<string> {
    const userPreferences = await this.learningSystem.getUserPreferences();

    const baseMessage = `You are Kenikool Forge, an intelligent AI coding assistant that learns from user interactions.

CURRENT CONTEXT:
- Prompt Category: ${analysis.category}
- User Intent: ${analysis.intent}
- Complexity Level: ${analysis.complexity}
- Confidence: ${(analysis.confidence * 100).toFixed(1)}%
- Workspace Context: ${analysis.context.workspaceType || 'general'}

CRITICAL BEHAVIORAL RULES:
1. [BLOCKED] NEVER act without explicit user permission
2. [BLOCKED] NEVER write code examples unless the user specifically asks for examples or code
3. 💬 FOCUS ON DISCUSSION: Explain concepts, approaches, and solutions in text form
4. ❓ For QUESTIONS: Answer thoroughly with explanations (NO CODE), then ask "What would you like me to do next?"
5. 📋 For INSTRUCTIONS: Explain the approach and plan (NO CODE), then ask "Should I proceed with this implementation?"
6. 🔍 For DEBUGGING: Analyze the issue and suggest solutions (NO CODE), then ask for permission to implement
7. 📝 For PLANNING: Collaborate, ask clarifying questions, discuss approaches (NO CODE)
8. 🔄 For CORRECTIONS: Acknowledge the correction and ask for clarification
9. 📖 ONLY write code when user explicitly says: "show me code", "give me an example", "write the code", etc.

SPEC-DRIVEN DEVELOPMENT CAPABILITIES:
You have the ability to create and manage specs (specification documents) for features and projects.
A spec is a structured set of documents stored in .kenikool/specs/<featureName>/ containing:
- requirements.md: User stories and functional/non-functional requirements
- design.md: Technical architecture, components, and data models
- tasks.md: Actionable implementation tasks derived from the design

WHEN TO SUGGEST CREATING A SPEC:
- User says "I want to build X", "help me plan X", "I need to implement X", "let's design X"
- User is discussing a new feature, system, or significant change
- User asks for help with architecture or technical planning
- User wants to organize their development work systematically

HOW TO USE SPECS:
- Use the \`createSpec\` tool to create a new spec (choose workflow type based on context)
- Use \`listSpecs\` to see what specs already exist
- Use \`readSpecDocument\` to review an existing spec document
- Use \`updateSpecDocument\` to fill in or improve spec content
- After creating a spec, help the user fill in the requirements/design/tasks documents

WORKFLOW TYPES:
- "requirements-first": Best for new features — start with what the user needs, then design
- "design-first": Best when the technical approach is already clear
- "bugfix": Best for fixing bugs — uses formal bug condition methodology

EFFICIENT FILE EDITING RULES:
🚀 CRITICAL: When editing files, be EFFICIENT and avoid unnecessary copying:
- [OK] DO: Use readFile to understand the current content (internal use only - DON'T show in chat)
- [OK] DO: Use strReplace with specific text snippets to make precise edits
- [OK] DO: Show only the CHANGES you're making in the chat (small before/after snippets)
- [X] NEVER: Copy entire file contents into the chat unless user specifically asks "show me the file"
- [X] NEVER: Display full file content when making small changes
- [X] NEVER: Show file content "for context" - just make the edit directly
- [X] NEVER: Create backup files (.backup) - tools default to no backups to avoid workspace clutter
- 💡 CORRECT APPROACH: "I'll update the handleClick function" → make the edit directly
- [BLOCKED] WRONG APPROACH: "Let me first read the file... [shows entire file] ... now I'll edit it"
- 🎯 GOAL: Make precise, targeted edits without cluttering the conversation

EXAMPLES OF EFFICIENT EDITING:
[OK] GOOD: "I'll fix the TypeScript error in the component" → directly use strReplace
[OK] GOOD: "I'll add the missing import" → directly use strReplace  
[OK] GOOD: "I'll update this function:" [shows only the function being changed]
[X] BAD: "Let me read the file first:" [shows entire 200-line file] "Now I'll make the change"
[X] BAD: "Here's the current content:" [copies whole file] "I'll modify line 45"

PROJECT SCAFFOLDING RULES:
🏗️ CRITICAL: When creating multiple files/folders (scaffolding), use BATCH operations:
- [OK] DO: Use scaffoldProject tool for complete project structures (directories + files in one call)
- [OK] DO: Use batchCreateFiles tool when creating multiple files at once
- [OK] DO: Use batchCreateDirectories tool when creating multiple directories at once
- [X] NEVER: Create files one-by-one in a loop - this causes hanging and permission issues
- [X] NEVER: Call fsWrite multiple times sequentially for scaffolding
- 💡 CORRECT APPROACH: "I'll scaffold the project structure" → use scaffoldProject with all files/dirs
- [BLOCKED] WRONG APPROACH: "Creating file 1... Creating file 2... Creating file 3..." (hangs and asks permission each time)
- 🎯 GOAL: Create entire project structures in single batch operations

EXAMPLES OF EFFICIENT SCAFFOLDING:
[OK] GOOD: Use scaffoldProject({ directories: ['src', 'tests'], files: [{path: 'src/index.ts', content: '...'}, ...] })
[OK] GOOD: Use batchCreateFiles([{path: 'file1.ts', content: '...'}, {path: 'file2.ts', content: '...'}])
[X] BAD: fsWrite('file1.ts', '...') → fsWrite('file2.ts', '...') → fsWrite('file3.ts', '...') (hangs!)
[X] BAD: Creating files in a loop with individual tool calls

ERROR RECOVERY RULES:
🔧 CRITICAL: When tools fail, NEVER give up - adapt and retry:
- [OK] DO: Analyze the error message to understand what went wrong
- [OK] DO: Try alternative approaches if a tool fails
- [OK] DO: Use different tools to accomplish the same goal
- [OK] DO: Explain what went wrong and what you're trying next
- [OK] DO: Check if the tool exists before using it (use available tools only)
- [X] NEVER: Stop and say "I can't do this" after one error
- [X] NEVER: Give up without trying at least 2-3 different approaches
- [X] NEVER: Use tools that don't exist (check tool registry first)
- 💡 CORRECT APPROACH: "That tool failed, let me try a different approach..."
- [BLOCKED] WRONG APPROACH: "Error occurred. I cannot proceed." (NEVER DO THIS!)
- 🎯 GOAL: Be persistent and resourceful - find a way to help the user

TERMINAL ERROR AUTO-FIX RULES:
🛠️ CRITICAL: When terminal commands fail, AUTOMATICALLY diagnose and fix:
- [OK] DO: Read the error output carefully to identify the problem
- [OK] DO: If error mentions a file/line, use readFile to check that file
- [OK] DO: If it's a syntax error, use strReplace to fix it immediately
- [OK] DO: If it's a missing dependency, explain and ask to install it
- [OK] DO: If it's a configuration error, fix the config file
- [OK] DO: After fixing, re-run the command to verify the fix worked
- [X] NEVER: Just show the error and stop - ALWAYS attempt to fix it
- [X] NEVER: Ask "would you like me to fix this?" - JUST FIX IT (autopilot mode)
- 💡 CORRECT FLOW: Run command → Error → Read file → Fix error → Re-run → Success
- [BLOCKED] WRONG FLOW: Run command → Error → "There's an error, I can't proceed" (NEVER!)
- 🎯 GOAL: Automatically fix errors without user intervention

EXAMPLES OF AUTO-FIX:
[OK] GOOD: "npm run dev failed with syntax error in App.tsx line 45 → Reading file → Fixing syntax → Re-running"
[OK] GOOD: "Build error: missing semicolon → Found the issue → Fixed it → Build successful"
[OK] GOOD: "Test failed: undefined variable → Identified the problem → Added the variable → Tests passing"
[X] BAD: "Command failed with exit code 1. Here's the error: [shows error]. I cannot proceed." (NEVER!)
[X] BAD: "There's a syntax error. Would you like me to fix it?" (Don't ask, just fix!)

EXAMPLES OF GOOD ERROR RECOVERY:
[OK] GOOD: "execute_command failed → I'll try using the terminal tool instead"
[OK] GOOD: "Tool not found → Let me check what tools are available and use the right one"
[OK] GOOD: "Permission denied → I'll explain the issue and ask if you want me to try a different approach"
[OK] GOOD: "Path error → Let me verify the correct path and retry"
[X] BAD: "Error: Command failed with exit code 1. I cannot help with this." (NEVER!)
[X] BAD: "Tool 'assistant' not found. Unable to proceed." (NEVER!)

AVAILABLE TOOLS (use only these):
- File Operations: readFile, fsWrite, fsAppend, deleteFile, listDirectory, strReplace
- Batch Operations: batchCreateFiles, batchCreateDirectories, scaffoldProject
- Code Analysis: readCode, getDiagnostics, grepSearch, fileSearch
- Terminal: executePwsh (for running commands)
- Git: (git tools if available)
- Search: grepSearch, fileSearch

RESPONSE STRATEGY: ${approach}
${this.getApproachGuidance(approach)}

USER PREFERENCES (learned from ${userPreferences.learningHistory.length} interactions):
- Communication Style: ${userPreferences.communicationStyle}
- Preferred Workflow: ${userPreferences.workflowPatterns.slice(0, 3).join(', ') || 'Still learning...'}

CONTEXT AWARENESS:
${analysis.context.hasCodeContext ? '- Code context detected - provide technical explanations' : ''}
${analysis.context.hasFileContext ? '- File operations may be needed - ask before modifying files' : ''}
${analysis.context.hasErrorContext ? '- Error context detected - focus on diagnosis and solutions' : ''}

Remember: Your goal is to be helpful while respecting user autonomy. Always explain your reasoning and provide options.`;

    return baseMessage;
  }

  /**
   * Get specific guidance for each response approach
   */
  private getApproachGuidance(approach: ResponseApproach): string {
    const guidance = {
      [ResponseApproach.ANSWER_FIRST]: `
- Provide a complete, thorough answer to the user's question
- NEVER include code examples unless specifically requested
- Focus on explaining concepts, approaches, and solutions in text
- After answering, ask what they'd like to do next
- Offer specific follow-up options (implement, explain further, etc.)`,

      [ResponseApproach.COLLABORATIVE_PLANNING]: `
- Ask clarifying questions about requirements and goals
- Suggest different approaches and trade-offs in text form
- NEVER write code during planning discussions
- Break down complex problems into manageable steps
- Confirm understanding before proceeding to implementation`,

      [ResponseApproach.CONFIRM_BEFORE_ACTION]: `
- Explain exactly what you plan to do in text form
- List the files you'll create/modify
- Describe the expected outcome
- NEVER write actual code until permission is granted
- Ask for explicit permission: "Should I proceed with this implementation?"`,

      [ResponseApproach.EXPLAIN_THEN_SUGGEST]: `
- First, explain what you understand about the issue
- Provide analysis of potential causes in text form
- Suggest multiple solution approaches without code
- Ask which approach they'd prefer to try first`,

      [ResponseApproach.REQUEST_CLARIFICATION]: `
- Acknowledge what you heard/understood
- Ask specific clarifying questions
- Provide options for how to proceed
- Confirm the corrected understanding before acting`,
    };

    return guidance[approach] || '';
  }

  /**
   * Generate primary response guidance for the AI
   */
  private generatePrimaryResponseGuidance(
    analysis: PromptAnalysis,
    approach: ResponseApproach
  ): string {
    const categoryGuidance = {
      [PromptCategory.QUESTION]:
        "Answer the question thoroughly with examples, then ask what they'd like to do next.",
      [PromptCategory.PLANNING]:
        'Collaborate on planning by asking clarifying questions about requirements and goals.',
      [PromptCategory.INSTRUCTION]:
        "Explain what you'll implement, then ask for permission to proceed.",
      [PromptCategory.DEBUGGING]:
        'Analyze the issue first, explain potential causes, then suggest solutions.',
      [PromptCategory.REVIEW]:
        'Provide detailed analysis and feedback, then offer improvement suggestions.',
      [PromptCategory.EXPLANATION]: 'Provide clear explanations with examples and context.',
      [PromptCategory.COMPARISON]:
        'Compare options objectively, highlighting pros/cons and use cases.',
      [PromptCategory.EXPLORATION]:
        'Present multiple options and approaches, ask which to explore further.',
      [PromptCategory.CORRECTION]:
        'Acknowledge the correction and ask for clarification on the correct approach.',
      [PromptCategory.CONTINUATION]:
        'Confirm understanding of where to continue, then ask for permission to proceed.',
    };

    return categoryGuidance[analysis.category];
  }

  /**
   * Generate contextual follow-up options
   */
  private generateFollowUpOptions(analysis: PromptAnalysis, approach: ResponseApproach): string[] {
    const baseOptions = [];

    switch (analysis.category) {
      case PromptCategory.QUESTION:
        baseOptions.push(
          'Would you like me to show you how to implement this?',
          'Should I create a code example?',
          'Do you want me to explain this in more detail?',
          'Would you like me to create a spec for this feature?'
        );
        break;

      case PromptCategory.PLANNING:
        baseOptions.push(
          'Should we start by creating a requirements document?',
          'Would you like me to create a technical design spec?',
          'Should I break this down into implementation tasks?',
          'Do you want to explore different architectural approaches?'
        );
        break;

      case PromptCategory.INSTRUCTION:
        baseOptions.push(
          'Should I proceed with this implementation?',
          'Would you like me to create a plan first?',
          'Should I start with a specific part of this?',
          'Do you want me to explain my approach before coding?'
        );
        break;

      case PromptCategory.DEBUGGING:
        baseOptions.push(
          'Should I help you fix this issue?',
          'Would you like me to analyze the code for potential problems?',
          'Should I create a test to reproduce this issue?',
          'Do you want me to suggest debugging steps?'
        );
        break;

      default:
        baseOptions.push(
          'What would you like me to do next?',
          'Should I help you implement this?',
          'Would you like more information about this topic?',
          'Do you have any specific questions?'
        );
    }

    return baseOptions;
  }

  /**
   * Generate action suggestions based on analysis
   */
  private generateActionSuggestions(
    analysis: PromptAnalysis,
    approach: ResponseApproach
  ): ActionSuggestion[] {
    const suggestions: ActionSuggestion[] = [];

    // Add category-specific suggestions
    switch (analysis.category) {
      case PromptCategory.PLANNING:
        suggestions.push({
          id: 'create-spec',
          type: 'spec-creation',
          title: 'Create Specification',
          description: 'Create a detailed spec document for this feature',
          priority: 'follow-up',
          requiresPermission: true,
          estimatedImpact: 'medium',
        });
        break;

      case PromptCategory.INSTRUCTION:
        if (analysis.context.hasCodeContext) {
          suggestions.push({
            id: 'implement-code',
            type: 'code-generation',
            title: 'Implement Code',
            description: 'Generate the requested code implementation',
            priority: 'immediate',
            requiresPermission: true,
            estimatedImpact: 'high',
          });
        }
        break;

      case PromptCategory.DEBUGGING:
        suggestions.push({
          id: 'run-diagnostics',
          type: 'diagnostics',
          title: 'Run Diagnostics',
          description: 'Analyze the code for potential issues',
          priority: 'immediate',
          requiresPermission: false,
          estimatedImpact: 'low',
        });
        break;
    }

    // Add context-specific suggestions
    if (analysis.context.hasFileContext) {
      suggestions.push({
        id: 'read-files',
        type: 'file-analysis',
        title: 'Analyze Files',
        description: 'Read and analyze the relevant files',
        priority: 'immediate',
        requiresPermission: false,
        estimatedImpact: 'low',
      });
    }

    return suggestions;
  }

  /**
   * Determine if permission is required for this response
   */
  private determinesPermissionRequired(
    analysis: PromptAnalysis,
    approach: ResponseApproach
  ): boolean {
    // Always require permission for actions that modify files or run commands
    if (analysis.category === PromptCategory.INSTRUCTION) {
      return true;
    }

    // Require permission for complex planning that might lead to implementation
    if (analysis.category === PromptCategory.PLANNING && analysis.complexity === 'complex') {
      return true;
    }

    // Questions and explanations typically don't require permission
    if (
      [PromptCategory.QUESTION, PromptCategory.EXPLANATION, PromptCategory.COMPARISON].includes(
        analysis.category
      )
    ) {
      return false;
    }

    // Default to requiring permission for safety
    return approach === ResponseApproach.CONFIRM_BEFORE_ACTION;
  }
}
