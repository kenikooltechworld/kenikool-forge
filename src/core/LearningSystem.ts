/**
 * Learning System with VS Code Storage
 * Learns from user interactions, corrections, and preferences
 */

import * as vscode from 'vscode';
import { MODELS } from '../shared/constants';
import {
  LearningEvent,
  ModelId,
  PromptAnalysis,
  PromptCategory,
  ResponseApproach,
  ResponsePlan,
  UserCorrection,
  UserPreferences,
} from '../shared/types';

export class LearningSystem {
  private static readonly STORAGE_KEYS = {
    USER_PREFERENCES: 'kenikool-forge.learning.userPreferences',
    LEARNING_EVENTS: 'kenikool-forge.learning.events',
    CORRECTION_HISTORY: 'kenikool-forge.learning.corrections',
    PATTERN_ANALYSIS: 'kenikool-forge.learning.patterns',
  };

  constructor(private context: vscode.ExtensionContext) {}

  /**
   * Record a learning event from user interaction
   */
  public async recordLearningEvent(
    prompt: string,
    analysis: PromptAnalysis,
    responsePlan: ResponsePlan,
    conversationId: string,
    messageCount: number
  ): Promise<void> {
    const event: LearningEvent = {
      id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      prompt,
      analysis,
      responsePlan,
      context: {
        conversationId,
        messageCount,
        workspaceContext: vscode.workspace.name || 'unknown',
      },
      timestamp: new Date(),
    };

    await this.storeLearningEvent(event);
    await this.updatePatternAnalysis(event);
  }

  /**
   * Record user correction and learn from it
   */
  public async recordUserCorrection(eventId: string, correction: UserCorrection): Promise<void> {
    // Update the learning event with correction
    const events = await this.getLearningEvents();
    const eventIndex = events.findIndex(e => e.id === eventId);

    if (eventIndex !== -1) {
      events[eventIndex].userCorrection = correction;
      await this.storeLearningEvents(events);
    }

    // Update user preferences based on correction
    await this.updatePreferencesFromCorrection(correction);

    // Store correction in history
    await this.storeCorrectionHistory(correction);

    console.log(
      `[LearningSystem] Recorded correction: ${correction.type} - ${correction.feedback}`
    );
  }

  /**
   * Record user satisfaction rating
   */
  public async recordUserSatisfaction(eventId: string, satisfaction: number): Promise<void> {
    const events = await this.getLearningEvents();
    const eventIndex = events.findIndex(e => e.id === eventId);

    if (eventIndex !== -1) {
      events[eventIndex].userSatisfaction = satisfaction;
      await this.storeLearningEvents(events);
    }

    // Update preferences based on satisfaction
    if (satisfaction >= 4) {
      await this.reinforceSuccessfulPattern(events[eventIndex]);
    } else if (satisfaction <= 2) {
      await this.learnFromUnsatisfactoryResponse(events[eventIndex]);
    }
  }

  /**
   * Get user preferences with learning-based improvements
   */
  public async getUserPreferences(): Promise<UserPreferences> {
    const stored = this.context.globalState.get<UserPreferences>(
      LearningSystem.STORAGE_KEYS.USER_PREFERENCES
    );

    if (stored) {
      return stored;
    }

    // Initialize default preferences
    const defaultPreferences: UserPreferences = {
      preferredModels: {
        [PromptCategory.QUESTION]: MODELS.GPT_OSS_120B,
        [PromptCategory.PLANNING]: MODELS.GPT_OSS_120B,
        [PromptCategory.INSTRUCTION]: MODELS.QWEN3_CODER,
        [PromptCategory.DEBUGGING]: MODELS.QWEN3_CODER,
        [PromptCategory.REVIEW]: MODELS.GPT_OSS_120B,
        [PromptCategory.EXPLANATION]: MODELS.GPT_OSS_120B,
        [PromptCategory.COMPARISON]: MODELS.GPT_OSS_120B,
        [PromptCategory.EXPLORATION]: MODELS.GPT_OSS_120B,
        [PromptCategory.CORRECTION]: MODELS.GPT_OSS_120B,
        [PromptCategory.CONTINUATION]: MODELS.GPT_OSS_120B,
      },
      communicationStyle: 'detailed',
      workflowPatterns: [],
      toolUsagePatterns: {},
      responseApproachPreferences: {
        [PromptCategory.QUESTION]: ResponseApproach.ANSWER_FIRST,
        [PromptCategory.PLANNING]: ResponseApproach.COLLABORATIVE_PLANNING,
        [PromptCategory.INSTRUCTION]: ResponseApproach.CONFIRM_BEFORE_ACTION,
        [PromptCategory.DEBUGGING]: ResponseApproach.EXPLAIN_THEN_SUGGEST,
        [PromptCategory.REVIEW]: ResponseApproach.ANSWER_FIRST,
        [PromptCategory.EXPLANATION]: ResponseApproach.ANSWER_FIRST,
        [PromptCategory.COMPARISON]: ResponseApproach.ANSWER_FIRST,
        [PromptCategory.EXPLORATION]: ResponseApproach.COLLABORATIVE_PLANNING,
        [PromptCategory.CORRECTION]: ResponseApproach.REQUEST_CLARIFICATION,
        [PromptCategory.CONTINUATION]: ResponseApproach.CONFIRM_BEFORE_ACTION,
      },
      learningHistory: [],
    };

    await this.storeUserPreferences(defaultPreferences);
    return defaultPreferences;
  }

  /**
   * Get personalized recommendations based on learning
   */
  public async getPersonalizedRecommendations(analysis: PromptAnalysis): Promise<{
    model: ModelId;
    approach: ResponseApproach;
    tools: string[];
    confidence: number;
  }> {
    const preferences = await this.getUserPreferences();
    const patterns = await this.getPatternAnalysis();

    // Get learned preferences for this category
    const preferredModel = preferences.preferredModels[analysis.category];
    const preferredApproach = preferences.responseApproachPreferences[analysis.category];

    // Analyze similar past interactions
    const similarEvents = await this.findSimilarEvents(analysis);
    const successfulPatterns = similarEvents.filter(
      e => e.userSatisfaction && e.userSatisfaction >= 4
    );

    let confidence = 0.7; // Base confidence

    // Increase confidence if we have successful patterns
    if (successfulPatterns.length > 0) {
      confidence += Math.min(successfulPatterns.length * 0.1, 0.3);
    }

    // Adjust based on correction history
    const corrections = await this.getCorrectionHistory();
    const categoryCorrections = corrections.filter(
      c => c.type === 'category' || c.type === 'model' || c.type === 'approach'
    );

    if (categoryCorrections.length > 0) {
      confidence -= Math.min(categoryCorrections.length * 0.05, 0.2);
    }

    return {
      model: preferredModel,
      approach: preferredApproach,
      tools: this.getPreferredTools(analysis.category, preferences),
      confidence: Math.max(confidence, 0.3), // Minimum confidence
    };
  }

  /**
   * Analyze user patterns and update preferences
   */
  public async analyzeAndUpdatePatterns(): Promise<void> {
    const events = await this.getLearningEvents();
    const preferences = await this.getUserPreferences();

    // Analyze model preferences
    const modelUsage = this.analyzeModelUsage(events);
    const communicationStyle = this.analyzeCommunicationStyle(events);
    const workflowPatterns = this.analyzeWorkflowPatterns(events);
    const toolPatterns = this.analyzeToolUsage(events);

    // Update preferences based on analysis
    const updatedPreferences: UserPreferences = {
      ...preferences,
      communicationStyle,
      workflowPatterns,
      toolUsagePatterns: toolPatterns,
      learningHistory: events.slice(-100), // Keep last 100 events
    };

    // Update model preferences based on successful interactions
    Object.keys(modelUsage).forEach(category => {
      const categoryKey = category as PromptCategory;
      const usage = modelUsage[categoryKey];
      if (usage && usage.successRate > 0.7) {
        updatedPreferences.preferredModels[categoryKey] = usage.mostSuccessfulModel;
      }
    });

    await this.storeUserPreferences(updatedPreferences);
    console.log('[LearningSystem] Updated user preferences based on pattern analysis');
  }

  /**
   * Store learning event
   */
  private async storeLearningEvent(event: LearningEvent): Promise<void> {
    const events = await this.getLearningEvents();
    events.push(event);

    // Keep only last 500 events to prevent storage bloat
    const trimmedEvents = events.slice(-500);
    await this.storeLearningEvents(trimmedEvents);
  }

  /**
   * Get all learning events
   */
  private async getLearningEvents(): Promise<LearningEvent[]> {
    return this.context.globalState.get<LearningEvent[]>(
      LearningSystem.STORAGE_KEYS.LEARNING_EVENTS,
      []
    );
  }

  /**
   * Store learning events
   */
  private async storeLearningEvents(events: LearningEvent[]): Promise<void> {
    await this.context.globalState.update(LearningSystem.STORAGE_KEYS.LEARNING_EVENTS, events);
  }

  /**
   * Store user preferences
   */
  private async storeUserPreferences(preferences: UserPreferences): Promise<void> {
    await this.context.globalState.update(
      LearningSystem.STORAGE_KEYS.USER_PREFERENCES,
      preferences
    );
  }

  /**
   * Update preferences from user correction
   */
  private async updatePreferencesFromCorrection(correction: UserCorrection): Promise<void> {
    const preferences = await this.getUserPreferences();

    switch (correction.type) {
      case 'model':
        // Learn model preference for this type of prompt
        // This would need the original prompt category context
        break;
      case 'approach':
        // Learn approach preference
        break;
      case 'category':
        // Learn from category corrections to improve classification
        break;
    }

    await this.storeUserPreferences(preferences);
  }

  /**
   * Store correction in history
   */
  private async storeCorrectionHistory(correction: UserCorrection): Promise<void> {
    const corrections = await this.getCorrectionHistory();
    corrections.push(correction);

    // Keep only last 100 corrections
    const trimmedCorrections = corrections.slice(-100);

    await this.context.globalState.update(
      LearningSystem.STORAGE_KEYS.CORRECTION_HISTORY,
      trimmedCorrections
    );
  }

  /**
   * Get correction history
   */
  private async getCorrectionHistory(): Promise<UserCorrection[]> {
    return this.context.globalState.get<UserCorrection[]>(
      LearningSystem.STORAGE_KEYS.CORRECTION_HISTORY,
      []
    );
  }

  /**
   * Find similar events for pattern matching
   */
  private async findSimilarEvents(analysis: PromptAnalysis): Promise<LearningEvent[]> {
    const events = await this.getLearningEvents();

    return events.filter(event => {
      // Same category
      if (event.analysis.category !== analysis.category) return false;

      // Similar complexity
      if (event.analysis.complexity !== analysis.complexity) return false;

      // Similar keywords (at least 30% overlap)
      const commonKeywords = analysis.keywords.filter(k => event.analysis.keywords.includes(k));
      const overlapRatio = commonKeywords.length / Math.max(analysis.keywords.length, 1);

      return overlapRatio >= 0.3;
    });
  }

  /**
   * Reinforce successful patterns
   */
  private async reinforceSuccessfulPattern(event: LearningEvent): Promise<void> {
    const preferences = await this.getUserPreferences();

    // Increase confidence in the model and approach used
    const category = event.analysis.category;
    preferences.preferredModels[category] = event.responsePlan.model;
    preferences.responseApproachPreferences[category] = event.responsePlan.approach;

    await this.storeUserPreferences(preferences);
  }

  /**
   * Learn from unsatisfactory responses
   */
  private async learnFromUnsatisfactoryResponse(event: LearningEvent): Promise<void> {
    // Mark this pattern as less preferred
    // Could implement negative reinforcement here
    console.log(`[LearningSystem] Learning from unsatisfactory response: ${event.id}`);
  }

  /**
   * Update pattern analysis
   */
  private async updatePatternAnalysis(event: LearningEvent): Promise<void> {
    const patterns = await this.getPatternAnalysis();

    // Update pattern statistics
    const category = event.analysis.category;
    if (!patterns[category]) {
      patterns[category] = {
        totalCount: 0,
        successfulCount: 0,
        modelUsage: {},
        approachUsage: {},
        toolUsage: {},
      };
    }

    patterns[category].totalCount++;

    await this.storePatternAnalysis(patterns);
  }

  /**
   * Get pattern analysis
   */
  private async getPatternAnalysis(): Promise<any> {
    return this.context.globalState.get(LearningSystem.STORAGE_KEYS.PATTERN_ANALYSIS, {});
  }

  /**
   * Store pattern analysis
   */
  private async storePatternAnalysis(patterns: any): Promise<void> {
    await this.context.globalState.update(LearningSystem.STORAGE_KEYS.PATTERN_ANALYSIS, patterns);
  }

  /**
   * Analyze model usage patterns
   */
  private analyzeModelUsage(events: LearningEvent[]): Record<string, any> {
    const usage: Record<string, any> = {};

    events.forEach(event => {
      const category = event.analysis.category;
      const model = event.responsePlan.model;
      const satisfaction = event.userSatisfaction || 3;

      if (!usage[category]) {
        usage[category] = {
          models: {},
          totalCount: 0,
          successCount: 0,
        };
      }

      if (!usage[category].models[model]) {
        usage[category].models[model] = {
          count: 0,
          satisfactionSum: 0,
          successCount: 0,
        };
      }

      usage[category].models[model].count++;
      usage[category].models[model].satisfactionSum += satisfaction;
      usage[category].totalCount++;

      if (satisfaction >= 4) {
        usage[category].models[model].successCount++;
        usage[category].successCount++;
      }
    });

    // Calculate success rates and find most successful models
    Object.keys(usage).forEach(category => {
      const categoryUsage = usage[category];
      categoryUsage.successRate = categoryUsage.successCount / categoryUsage.totalCount;

      let bestModel = null;
      let bestScore = 0;

      Object.keys(categoryUsage.models).forEach(model => {
        const modelData = categoryUsage.models[model];
        const avgSatisfaction = modelData.satisfactionSum / modelData.count;
        const successRate = modelData.successCount / modelData.count;
        const score = avgSatisfaction * 0.6 + successRate * 0.4;

        if (score > bestScore) {
          bestScore = score;
          bestModel = model;
        }
      });

      categoryUsage.mostSuccessfulModel = bestModel;
    });

    return usage;
  }

  /**
   * Analyze communication style preferences
   */
  private analyzeCommunicationStyle(
    events: LearningEvent[]
  ): 'concise' | 'detailed' | 'interactive' {
    // Analyze user preferences based on interaction patterns
    // This is a simplified implementation
    return 'detailed';
  }

  /**
   * Analyze workflow patterns
   */
  private analyzeWorkflowPatterns(events: LearningEvent[]): string[] {
    const patterns: string[] = [];

    // Analyze sequences of prompt categories to identify workflows
    const sequences = events.map(e => e.analysis.category);

    // Look for common sequences (simplified)
    for (let i = 0; i < sequences.length - 2; i++) {
      const pattern = `${sequences[i]} -> ${sequences[i + 1]} -> ${sequences[i + 2]}`;
      if (!patterns.includes(pattern)) {
        patterns.push(pattern);
      }
    }

    return patterns.slice(0, 10); // Keep top 10 patterns
  }

  /**
   * Analyze tool usage patterns
   */
  private analyzeToolUsage(events: LearningEvent[]): Record<string, number> {
    const toolUsage: Record<string, number> = {};

    events.forEach(event => {
      event.responsePlan.tools.forEach(tool => {
        toolUsage[tool] = (toolUsage[tool] || 0) + 1;
      });
    });

    return toolUsage;
  }

  /**
   * Get preferred tools for a category
   */
  private getPreferredTools(category: PromptCategory, preferences: UserPreferences): string[] {
    const toolPatterns = preferences.toolUsagePatterns;

    // Return most used tools (simplified)
    return Object.keys(toolPatterns)
      .sort((a, b) => toolPatterns[b] - toolPatterns[a])
      .slice(0, 5);
  }
}
