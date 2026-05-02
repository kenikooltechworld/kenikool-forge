/**
 * Intelligent Prompt Analysis System
 * Analyzes user prompts to understand intent, complexity, and optimal response strategy
 */

import { MODELS } from '../shared/constants';
import { ModelId, PromptAnalysis, PromptCategory, PromptComplexity } from '../shared/types';

export class PromptAnalyzer {
  private readonly questionPatterns = [
    /^(what|how|why|when|where|which|who)\s/i,
    /\?$/,
    /^(is|are|can|could|would|should|do|does|did)\s/i,
    /^(tell me|show me|explain)\s/i,
  ];

  private readonly planningPatterns = [
    /^(i want to|let's|we should|i need to)\s/i,
    /(plan|design|architect|structure)/i,
    /(build|create|develop|make)\s.*?(system|app|feature|project)/i,
    /(requirements|specifications|roadmap)/i,
  ];

  private readonly instructionPatterns = [
    /^(create|build|implement|write|generate|add|make)\s/i,
    /^(please|can you)\s.*(create|build|implement|write)/i,
    /(file|function|class|component|module)/i,
    /^(setup|configure|install)/i,
  ];

  private readonly debuggingPatterns = [
    /(error|bug|issue|problem|broken|not working|doesn't work)/i,
    /(fix|debug|solve|resolve)/i,
    /(crash|fail|exception|undefined|null)/i,
    /^(this|it)\s.*(doesn't|isn't|won't|can't)/i,
  ];

  private readonly reviewPatterns = [
    /(review|check|analyze|examine|look at)/i,
    /(feedback|opinion|thoughts|suggestions)/i,
    /(optimize|improve|refactor)/i,
    /^(is this|does this)\s/i,
  ];

  private readonly explanationPatterns = [
    /^(explain|describe|clarify|elaborate)/i,
    /(how does|how to|why does)/i,
    /(meaning|purpose|concept|idea)/i,
    /^(what's the difference|compare)/i,
  ];

  private readonly comparisonPatterns = [
    /(compare|vs|versus|difference|better|worse)/i,
    /(pros and cons|advantages|disadvantages)/i,
    /(which is|what's better|should i use)/i,
    /(alternative|option|choice)/i,
  ];

  private readonly explorationPatterns = [
    /(explore|investigate|research|discover)/i,
    /(options|possibilities|approaches|methods)/i,
    /(what if|suppose|imagine)/i,
    /(brainstorm|ideas|suggestions)/i,
  ];

  private readonly correctionPatterns = [
    /^(no|actually|that's wrong|incorrect)/i,
    /(mistake|error in|fix that|change)/i,
    /^(i meant|what i meant)/i,
    /(not what i|that's not)/i,
  ];

  private readonly continuationPatterns = [
    /^(continue|next|more|keep going)/i,
    /(then|after that|what's next)/i,
    /(step|phase|part)/i,
    /^(and|also|additionally)/i,
  ];

  /**
   * Analyze a user prompt to determine category, complexity, and optimal response strategy
   */
  public analyzePrompt(prompt: string, context?: any): PromptAnalysis {
    const normalizedPrompt = prompt.toLowerCase().trim();

    // Determine category
    const category = this.categorizePrompt(normalizedPrompt);

    // Assess complexity
    const complexity = this.assessComplexity(prompt, context);

    // Extract intent and keywords
    const intent = this.extractIntent(prompt, category);
    const keywords = this.extractKeywords(prompt);

    // Analyze context
    const promptContext = this.analyzeContext(prompt, context);

    // Suggest optimal model
    const suggestedModel = this.suggestModel(category, complexity, promptContext);

    // Suggest relevant tools
    const suggestedTools = this.suggestTools(category, promptContext);

    // Calculate confidence
    const confidence = this.calculateConfidence(prompt, category);

    return {
      category,
      complexity,
      intent,
      confidence,
      keywords,
      context: promptContext,
      suggestedModel,
      suggestedTools,
    };
  }

  /**
   * Categorize the prompt into one of the 10 categories
   */
  private categorizePrompt(prompt: string): PromptCategory {
    const patterns = [
      { category: PromptCategory.CORRECTION, patterns: this.correctionPatterns },
      { category: PromptCategory.CONTINUATION, patterns: this.continuationPatterns },
      { category: PromptCategory.DEBUGGING, patterns: this.debuggingPatterns },
      { category: PromptCategory.PLANNING, patterns: this.planningPatterns },
      { category: PromptCategory.INSTRUCTION, patterns: this.instructionPatterns },
      { category: PromptCategory.REVIEW, patterns: this.reviewPatterns },
      { category: PromptCategory.COMPARISON, patterns: this.comparisonPatterns },
      { category: PromptCategory.EXPLORATION, patterns: this.explorationPatterns },
      { category: PromptCategory.EXPLANATION, patterns: this.explanationPatterns },
      { category: PromptCategory.QUESTION, patterns: this.questionPatterns },
    ];

    for (const { category, patterns: categoryPatterns } of patterns) {
      if (categoryPatterns.some(pattern => pattern.test(prompt))) {
        return category;
      }
    }

    // Default fallback based on sentence structure
    if (prompt.includes('?')) {
      return PromptCategory.QUESTION;
    } else if (prompt.match(/^(create|build|implement|write)/i)) {
      return PromptCategory.INSTRUCTION;
    } else {
      return PromptCategory.EXPLANATION;
    }
  }

  /**
   * Assess the complexity of the prompt
   */
  private assessComplexity(prompt: string, context?: any): PromptComplexity {
    let complexityScore = 0;

    // Length indicators
    if (prompt.length > 200) complexityScore += 2;
    else if (prompt.length > 100) complexityScore += 1;

    // Multiple questions or requests
    const sentences = prompt.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length > 3) complexityScore += 2;
    else if (sentences.length > 1) complexityScore += 1;

    // Technical complexity indicators
    const complexityIndicators = [
      /architecture|design pattern|system design/i,
      /multiple files|several components/i,
      /database|api|backend|frontend/i,
      /deployment|production|scaling/i,
      /integration|workflow|pipeline/i,
    ];

    complexityScore += complexityIndicators.filter(pattern => pattern.test(prompt)).length;

    // Context complexity
    if (context?.hasMultipleFiles) complexityScore += 1;
    if (context?.hasErrors) complexityScore += 1;
    if (context?.workspaceSize === 'large') complexityScore += 1;

    // Determine complexity level
    if (complexityScore >= 5) return PromptComplexity.COMPLEX;
    if (complexityScore >= 2) return PromptComplexity.MEDIUM;
    return PromptComplexity.SIMPLE;
  }

  /**
   * Extract the user's intent from the prompt
   */
  private extractIntent(prompt: string, category: PromptCategory): string {
    const intentMap: Record<PromptCategory, string> = {
      [PromptCategory.QUESTION]: 'seeking information or understanding',
      [PromptCategory.PLANNING]: 'planning or designing a solution',
      [PromptCategory.INSTRUCTION]: 'requesting implementation or creation',
      [PromptCategory.DEBUGGING]: 'solving a problem or fixing an issue',
      [PromptCategory.REVIEW]: 'getting feedback or analysis',
      [PromptCategory.EXPLANATION]: 'understanding concepts or processes',
      [PromptCategory.COMPARISON]: 'comparing options or alternatives',
      [PromptCategory.EXPLORATION]: 'exploring possibilities or options',
      [PromptCategory.CORRECTION]: 'correcting previous information',
      [PromptCategory.CONTINUATION]: 'continuing previous work or discussion',
    };

    return intentMap[category];
  }

  /**
   * Extract relevant keywords from the prompt
   */
  private extractKeywords(prompt: string): string[] {
    const technicalTerms = prompt.match(
      /\b(react|typescript|javascript|python|api|database|component|function|class|interface|async|await|promise|error|bug|test|deploy|build|config|setup|install|create|implement|design|architecture|pattern|framework|library|package|module|file|directory|git|commit|branch|merge|pull|push|clone|fork|issue|feature|refactor|optimize|performance|security|authentication|authorization|validation|middleware|router|controller|model|view|service|utility|helper|constant|variable|parameter|argument|return|export|import|require|include|extend|inherit|override|abstract|interface|enum|type|generic|template|decorator|annotation|comment|documentation|readme|changelog|license|version|release|tag|branch|commit|diff|patch|merge|conflict|resolve|rebase|cherry-pick|stash|reset|revert|log|status|add|remove|delete|update|modify|change|edit|save|load|read|write|copy|move|rename|search|find|replace|filter|sort|group|map|reduce|forEach|filter|some|every|includes|indexOf|slice|splice|push|pop|shift|unshift|concat|join|split|trim|toLowerCase|toUpperCase|substring|charAt|charCodeAt|fromCharCode|parseInt|parseFloat|isNaN|isFinite|Math|Date|Array|Object|String|Number|Boolean|RegExp|JSON|Promise|async|await|setTimeout|setInterval|clearTimeout|clearInterval|console|log|error|warn|info|debug|trace|assert|time|timeEnd|group|groupEnd|table|count|countReset|clear|dir|dirxml)\b/gi
    );

    const actionWords = prompt.match(
      /\b(create|build|implement|write|generate|add|remove|delete|update|modify|change|edit|fix|debug|solve|resolve|analyze|review|check|test|deploy|setup|configure|install|explain|describe|show|demonstrate|compare|explore|investigate|research|plan|design|architect|structure|organize|refactor|optimize|improve|enhance|extend|expand|scale|migrate|upgrade|downgrade|rollback|backup|restore|sync|merge|integrate|connect|disconnect|enable|disable|activate|deactivate|start|stop|pause|resume|restart|reload|refresh|reset|clear|clean|validate|verify|authenticate|authorize|login|logout|register|signup|signin|signout|submit|send|receive|fetch|get|post|put|patch|delete|head|options|trace|connect)\b/gi
    );

    const keywords = [...(technicalTerms || []), ...(actionWords || [])].map(term =>
      term.toLowerCase()
    );

    // Remove duplicates and return unique keywords
    return [...new Set(keywords)];
  }

  /**
   * Analyze the context of the prompt
   */
  private analyzeContext(prompt: string, context?: any): PromptAnalysis['context'] {
    return {
      hasCodeContext: /```|`[^`]+`|function|class|const|let|var|import|export/.test(prompt),
      hasFileContext: /file|directory|folder|path|\.js|\.ts|\.py|\.java|\.cpp|\.html|\.css/.test(
        prompt
      ),
      hasErrorContext: /error|exception|bug|crash|fail|broken|not working/.test(prompt),
      workspaceType: context?.workspaceType || this.detectWorkspaceType(prompt),
    };
  }

  /**
   * Detect workspace type from prompt content
   */
  private detectWorkspaceType(prompt: string): string | undefined {
    if (/react|jsx|tsx|next\.js|gatsby/.test(prompt)) return 'react';
    if (/vue|nuxt/.test(prompt)) return 'vue';
    if (/angular/.test(prompt)) return 'angular';
    if (/node\.js|express|fastify/.test(prompt)) return 'nodejs';
    if (/python|django|flask|fastapi/.test(prompt)) return 'python';
    if (/java|spring|maven|gradle/.test(prompt)) return 'java';
    if (/\.net|c#|asp\.net/.test(prompt)) return 'dotnet';
    if (/go|golang/.test(prompt)) return 'go';
    if (/rust|cargo/.test(prompt)) return 'rust';
    return undefined;
  }

  /**
   * Suggest the optimal model based on analysis
   */
  private suggestModel(
    category: PromptCategory,
    complexity: PromptComplexity,
    context: PromptAnalysis['context']
  ): ModelId {
    // Code-focused tasks
    if (context.hasCodeContext || category === PromptCategory.INSTRUCTION) {
      return MODELS.QWEN3_CODER;
    }

    // Complex reasoning tasks
    if (complexity === PromptComplexity.COMPLEX || category === PromptCategory.PLANNING) {
      return MODELS.GPT_OSS_120B;
    }

    // Simple questions and quick tasks
    if (complexity === PromptComplexity.SIMPLE && category === PromptCategory.QUESTION) {
      return MODELS.GPT_OSS_20B;
    }

    // Default to balanced model
    return MODELS.GPT_OSS_120B;
  }

  /**
   * Suggest relevant tools based on analysis
   */
  private suggestTools(category: PromptCategory, context: PromptAnalysis['context']): string[] {
    const tools: string[] = [];

    // Category-based tool suggestions
    switch (category) {
      case PromptCategory.DEBUGGING:
        tools.push('diagnostics', 'file-read', 'terminal');
        break;
      case PromptCategory.INSTRUCTION:
        tools.push('file-write', 'file-read', 'terminal');
        break;
      case PromptCategory.REVIEW:
        tools.push('file-read', 'code-analysis');
        break;
      case PromptCategory.PLANNING:
        tools.push('spec-workflow', 'file-read');
        break;
    }

    // Context-based tool suggestions
    if (context.hasFileContext) {
      tools.push('file-read', 'file-list');
    }
    if (context.hasErrorContext) {
      tools.push('diagnostics', 'terminal');
    }

    return [...new Set(tools)]; // Remove duplicates
  }

  /**
   * Calculate confidence in the analysis
   */
  private calculateConfidence(prompt: string, category: PromptCategory): number {
    let confidence = 0.5; // Base confidence

    // Strong indicators increase confidence
    const categoryPatterns = this.getCategoryPatterns(category);
    const matches = categoryPatterns.filter(pattern => pattern.test(prompt)).length;
    confidence += matches * 0.15;

    // Clear structure increases confidence
    if (prompt.includes('?') && category === PromptCategory.QUESTION) {
      confidence += 0.2;
    }

    // Technical terms increase confidence for technical categories
    const technicalTerms = (
      prompt.match(
        /\b(function|class|component|api|database|error|bug|implement|create|build)\b/gi
      ) || []
    ).length;
    if (
      technicalTerms > 0 &&
      [PromptCategory.INSTRUCTION, PromptCategory.DEBUGGING, PromptCategory.REVIEW].includes(
        category
      )
    ) {
      confidence += technicalTerms * 0.1;
    }

    return Math.min(confidence, 1.0); // Cap at 1.0
  }

  /**
   * Get patterns for a specific category
   */
  private getCategoryPatterns(category: PromptCategory): RegExp[] {
    const patternMap: Record<PromptCategory, RegExp[]> = {
      [PromptCategory.QUESTION]: this.questionPatterns,
      [PromptCategory.PLANNING]: this.planningPatterns,
      [PromptCategory.INSTRUCTION]: this.instructionPatterns,
      [PromptCategory.DEBUGGING]: this.debuggingPatterns,
      [PromptCategory.REVIEW]: this.reviewPatterns,
      [PromptCategory.EXPLANATION]: this.explanationPatterns,
      [PromptCategory.COMPARISON]: this.comparisonPatterns,
      [PromptCategory.EXPLORATION]: this.explorationPatterns,
      [PromptCategory.CORRECTION]: this.correctionPatterns,
      [PromptCategory.CONTINUATION]: this.continuationPatterns,
    };

    return patternMap[category] || [];
  }
}
