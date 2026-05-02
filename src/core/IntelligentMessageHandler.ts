/**
 * Intelligent Message Handler
 * Integrates prompt analysis, learning, and smart response generation
 * Implements US2: Research-Driven Spec Generation with tool calling
 */

import * as vscode from 'vscode';
import {
  PermissionRequest,
  PermissionResponse,
  PromptAnalysis,
  ResponsePlan,
  UserCorrection,
} from '../shared/types';
import { LearningSystem } from './LearningSystem';
import { PermissionSystem } from './PermissionSystem';
import { PromptAnalyzer } from './PromptAnalyzer';
import { SmartResponseGenerator } from './SmartResponseGenerator';
import { ToolRegistry } from './ToolRegistry';
import { ToolSystem } from './ToolSystem';

export class IntelligentMessageHandler {
  private promptAnalyzer: PromptAnalyzer;
  private learningSystem: LearningSystem;
  private responseGenerator: SmartResponseGenerator;
  private permissionSystem: PermissionSystem;
  private toolSystem: ToolSystem;

  constructor(
    private context: vscode.ExtensionContext,
    toolSystem: ToolSystem
  ) {
    this.promptAnalyzer = new PromptAnalyzer();
    this.learningSystem = new LearningSystem(context);
    this.responseGenerator = new SmartResponseGenerator(this.learningSystem);
    this.permissionSystem = new PermissionSystem();
    this.toolSystem = toolSystem;
  }

  /**
   * Process an incoming message with intelligent analysis
   */
  public async processIntelligentMessage(
    content: string,
    conversationId: string,
    messageCount: number,
    workspaceContext?: any
  ): Promise<{
    analysis: PromptAnalysis;
    responsePlan: ResponsePlan;
    enhancedSystemMessage: string;
    permissionRequests: PermissionRequest[];
    tools: Array<{
      type: 'function';
      function: { name: string; description: string; parameters: any };
    }>;
  }> {
    console.log('[IntelligentMessageHandler] Processing message with AI intelligence');

    // 1. Analyze the prompt
    const analysis = this.promptAnalyzer.analyzePrompt(content, workspaceContext);
    console.log(
      `[IntelligentMessageHandler] Prompt categorized as: ${analysis.category} (${(analysis.confidence * 100).toFixed(1)}% confidence)`
    );

    // 2. Generate smart response plan
    const responsePlan = await this.responseGenerator.generateResponsePlan(analysis);
    console.log(`[IntelligentMessageHandler] Response approach: ${responsePlan.approach}`);

    // 3. Record learning event
    await this.learningSystem.recordLearningEvent(
      content,
      analysis,
      responsePlan,
      conversationId,
      messageCount
    );

    // 4. Generate permission requests if needed
    const permissionRequests: PermissionRequest[] = [];
    if (responsePlan.requiresPermission) {
      for (const action of responsePlan.suggestedActions) {
        if (this.permissionSystem.requiresPermission(action)) {
          const request = await this.permissionSystem.requestPermission(
            action,
            `User request: "${content}"`,
            `Based on prompt analysis (${analysis.category}), this action is recommended.`,
            action.alternatives || []
          );
          permissionRequests.push(request);
        }
      }
    }

    // 5. Get tool definitions for AI (US2: Research-Driven Spec Generation)
    const tools = ToolRegistry.getToolDefinitionsForOllama(this.toolSystem);
    console.log(`[IntelligentMessageHandler] Providing ${tools.length} tools to AI`);

    // 6. Create enhanced system message
    const enhancedSystemMessage = this.createEnhancedSystemMessage(
      responsePlan.systemMessage,
      analysis,
      permissionRequests,
      tools
    );

    return {
      analysis,
      responsePlan,
      enhancedSystemMessage,
      permissionRequests,
      tools,
    };
  }

  /**
   * Handle user correction and learn from it
   */
  public async handleUserCorrection(
    eventId: string,
    correctionType: 'category' | 'approach' | 'model' | 'tools' | 'response',
    originalValue: any,
    correctedValue: any,
    feedback: string
  ): Promise<void> {
    const correction: UserCorrection = {
      type: correctionType,
      originalValue,
      correctedValue,
      feedback,
      timestamp: new Date(),
    };

    await this.learningSystem.recordUserCorrection(eventId, correction);
    console.log(`[IntelligentMessageHandler] Learned from user correction: ${correctionType}`);
  }

  /**
   * Handle user satisfaction rating
   */
  public async handleUserSatisfaction(eventId: string, satisfaction: number): Promise<void> {
    await this.learningSystem.recordUserSatisfaction(eventId, satisfaction);
    console.log(`[IntelligentMessageHandler] Recorded user satisfaction: ${satisfaction}/5`);
  }

  /**
   * Process permission response
   */
  public async processPermissionResponse(
    requestId: string,
    approved: boolean,
    selectedAlternative?: string,
    userFeedback?: string
  ): Promise<PermissionResponse> {
    const response = this.permissionSystem.processPermissionResponse(
      requestId,
      approved,
      selectedAlternative,
      userFeedback
    );

    // Learn from permission decisions
    if (userFeedback) {
      console.log(`[IntelligentMessageHandler] Learning from permission feedback: ${userFeedback}`);
    }

    return response;
  }

  /**
   * Get personalized suggestions for a prompt
   */
  public async getPersonalizedSuggestions(prompt: string): Promise<{
    category: string;
    confidence: number;
    suggestedModel: string;
    suggestedApproach: string;
    tips: string[];
  }> {
    const analysis = this.promptAnalyzer.analyzePrompt(prompt);
    const recommendations = await this.learningSystem.getPersonalizedRecommendations(analysis);

    return {
      category: analysis.category,
      confidence: analysis.confidence,
      suggestedModel: recommendations.model,
      suggestedApproach: recommendations.approach,
      tips: this.generatePersonalizedTips(analysis, recommendations),
    };
  }

  /**
   * Analyze user patterns and update learning
   */
  public async analyzeUserPatterns(): Promise<void> {
    await this.learningSystem.analyzeAndUpdatePatterns();
    console.log('[IntelligentMessageHandler] Updated user patterns and preferences');
  }

  /**
   * Get learning insights for debugging/monitoring
   */
  public async getLearningInsights(): Promise<{
    totalInteractions: number;
    categoryDistribution: Record<string, number>;
    modelPreferences: Record<string, string>;
    averageSatisfaction: number;
    recentCorrections: number;
  }> {
    const preferences = await this.learningSystem.getUserPreferences();
    const history = preferences.learningHistory;

    const categoryDistribution: Record<string, number> = {};
    let totalSatisfaction = 0;
    let satisfactionCount = 0;
    let recentCorrections = 0;

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    history.forEach(event => {
      // Category distribution
      const category = event.analysis.category;
      categoryDistribution[category] = (categoryDistribution[category] || 0) + 1;

      // Satisfaction tracking
      if (event.userSatisfaction) {
        totalSatisfaction += event.userSatisfaction;
        satisfactionCount++;
      }

      // Recent corrections
      if (event.userCorrection && event.timestamp > oneWeekAgo) {
        recentCorrections++;
      }
    });

    return {
      totalInteractions: history.length,
      categoryDistribution,
      modelPreferences: preferences.preferredModels,
      averageSatisfaction: satisfactionCount > 0 ? totalSatisfaction / satisfactionCount : 0,
      recentCorrections,
    };
  }

  /**
   * Create enhanced system message with intelligence context
   */
  private createEnhancedSystemMessage(
    baseSystemMessage: string,
    analysis: PromptAnalysis,
    permissionRequests: PermissionRequest[],
    tools: Array<{
      type: 'function';
      function: { name: string; description: string; parameters: any };
    }>
  ): string {
    let enhanced = baseSystemMessage;

    // Add intelligence context
    enhanced += `\n\nINTELLIGENCE CONTEXT:
- This prompt was analyzed with ${(analysis.confidence * 100).toFixed(1)}% confidence
- Detected keywords: ${analysis.keywords.slice(0, 5).join(', ')}
- Suggested tools: ${analysis.suggestedTools.join(', ') || 'none'}

AVAILABLE TOOLS (${tools.length} total):
${tools.map(t => `- ${t.function.name}: ${t.function.description}`).join('\n')}

RESEARCH CAPABILITIES (US2 - Research-Driven Spec Generation):
You have access to the following research tools to enhance spec generation:
${tools
  .filter(
    t =>
      t.function.name.includes('Research') ||
      t.function.name.includes('research') ||
      t.function.name.includes('conductResearch') ||
      t.function.name.includes('searchKnowledge')
  )
  .map(t => `- ${t.function.name}: ${t.function.description}`)
  .join('\n')}

RESEARCH TOOL USAGE GUIDELINES:
- Use conductResearch to gather best practices, documentation, and code examples for any technology
- Research is the PRIMARY capability - use it to provide well-informed recommendations
- Always cite sources when providing research-backed recommendations
- Research findings should inform design decisions and implementation approaches
- NOTE: Knowledge base is currently being populated - research provides the most current information

CRITICAL BEHAVIOR RULES:
- ALWAYS write a brief conversational message to the user BEFORE calling any tool
  Example: "Let me research best practices for this technology." then call the tool
  Example: "I'll conduct research to find the latest information." then call the tool
- NEVER claim to check a knowledge base - instead, say you'll conduct research
- NEVER call a tool silently without first telling the user what you are about to do
- After a tool returns results, ALWAYS respond with a clear explanation of what you found
  Example: If research found patterns → "I found several best practices for this approach..."
  Example: If research found sources → "Here are the most authoritative sources on this topic..."
- Never leave the user without a text response after tool execution
- Be honest about capabilities: research is real, knowledge base is being built
- ONLY call tools that are listed in the AVAILABLE TOOLS section above
- Do NOT invent or hallucinate tool names - use only the tools listed`;

    // Add permission context
    if (permissionRequests.length > 0) {
      enhanced += `\n\nPERMISSION REQUIREMENTS:
- ${permissionRequests.length} action(s) require user permission
- Always explain what you'll do before asking for permission
- Provide clear reasoning for why the action is needed`;
    }

    // Add behavioral reminders based on category
    enhanced += `\n\nCATEGORY-SPECIFIC BEHAVIOR:`;
    switch (analysis.category) {
      case 'question':
        enhanced += `\n- This is a QUESTION - answer thoroughly first, then ask what to do next
- Do NOT jump to implementation without permission
- Provide examples and explanations as needed
- Consider using research tools to provide well-informed answers`;
        break;
      case 'instruction':
        enhanced += `\n- This is an INSTRUCTION - explain your plan first, then ask for permission
- Break down what you'll create/modify
- Offer alternatives if appropriate
- Research best practices before implementation`;
        break;
      case 'debugging':
        enhanced += `\n- This is a DEBUGGING request - analyze the issue first
- Explain potential causes before suggesting solutions
- Ask which solution approach they prefer
- Research common solutions and patterns for this issue`;
        break;
      case 'planning':
        enhanced += `\n- This is a PLANNING request - collaborate, don't assume
- Ask clarifying questions about requirements
- Suggest different approaches and trade-offs
- Use research to inform architectural decisions`;
        break;
    }

    return enhanced;
  }

  /**
   * Generate personalized tips based on analysis and recommendations
   */
  private generatePersonalizedTips(analysis: PromptAnalysis, recommendations: any): string[] {
    const tips: string[] = [];

    // Confidence-based tips
    if (analysis.confidence < 0.7) {
      tips.push('Your prompt could be more specific to get better results');
    }

    // Category-specific tips
    switch (analysis.category) {
      case 'question':
        tips.push("For questions, I'll answer first then ask what you'd like to do next");
        break;
      case 'instruction':
        tips.push("For implementation requests, I'll explain my plan before proceeding");
        break;
      case 'planning':
        tips.push("For planning, I'll ask clarifying questions to understand your needs");
        break;
    }

    // Model recommendation tips
    if (recommendations.confidence > 0.8) {
      tips.push(
        `Based on your history, ${recommendations.model} works best for this type of request`
      );
    }

    return tips;
  }

  /**
   * Clean up expired permission requests
   */
  public cleanupExpiredRequests(): void {
    this.permissionSystem.clearExpiredRequests(30); // 30 minutes
  }

  /**
   * Get pending permission requests for UI
   */
  public getPendingPermissionRequests(): PermissionRequest[] {
    return this.permissionSystem.getPendingRequests();
  }

  /**
   * Get tool definitions for AI (US2: Research-Driven Spec Generation)
   */
  public getToolsForAI(): Array<{
    type: 'function';
    function: { name: string; description: string; parameters: any };
  }> {
    return ToolRegistry.getToolDefinitionsForOllama(this.toolSystem);
  }
}
