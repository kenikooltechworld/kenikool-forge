/**
 * Summarization Engine for Kenikool Forge
 *
 * Implements Requirement 5: Automatic Summarization and Continuation
 * Generates concise summaries of conversation history while preserving recent messages
 */

import { OllamaClient } from '../core/ollama/OllamaClient';
import { getModelContextConfig } from '../shared/constants';
import { Message } from '../shared/types';

export interface SummarizationResult {
  summary: string;
  recentMessages: Message[];
  originalMessageCount: number;
  summarizedMessageCount: number;
}

export class SummarizationEngine {
  private _ollamaClient: OllamaClient;

  constructor(ollamaClient: OllamaClient) {
    this._ollamaClient = ollamaClient;
  }

  /**
   * Summarize a conversation
   * Implements Requirement 5.2: Generate concise summary of entire conversation history
   * Implements Requirement 5.3: Preserve last 10-15 messages in full detail
   * Implements Requirement 5.8: Complete within 10 seconds
   */
  public async summarizeConversation(
    messages: Message[],
    model: string
  ): Promise<SummarizationResult> {
    const startTime = Date.now();

    try {
      // Get model configuration to determine how many recent messages to keep
      const modelConfig = getModelContextConfig(model);
      const recentMessageCount = modelConfig.keepRecentMessages; // 10-15 messages

      // Separate recent messages from messages to summarize
      const recentMessages = messages.slice(-recentMessageCount);
      const messagesToSummarize = messages.slice(0, -recentMessageCount);

      if (messagesToSummarize.length === 0) {
        // Not enough messages to summarize
        return {
          summary: '',
          recentMessages: messages,
          originalMessageCount: messages.length,
          summarizedMessageCount: 0,
        };
      }

      // Build conversation text for summarization
      const conversationText = this._buildConversationText(messagesToSummarize);

      // Generate summary using AI model
      const summary = await this._generateSummary(conversationText, model);

      const elapsedTime = Date.now() - startTime;

      // Verify we completed within 10 seconds (Requirement 5.8)
      if (elapsedTime > 10000) {
        console.warn(
          `Summarization took ${elapsedTime}ms, exceeding 10 second requirement for ${messagesToSummarize.length} messages`
        );
      }

      console.log(
        `Summarization completed in ${elapsedTime}ms: ${messagesToSummarize.length} messages summarized, ${recentMessages.length} recent messages preserved`
      );

      return {
        summary,
        recentMessages,
        originalMessageCount: messages.length,
        summarizedMessageCount: messagesToSummarize.length,
      };
    } catch (error) {
      console.error('Summarization failed:', error);
      throw error;
    }
  }

  /**
   * Build conversation text from messages for summarization
   * Preserves code snippets, file paths, and error messages (Requirement 15.1, 15.2, 15.3)
   */
  private _buildConversationText(messages: Message[]): string {
    return messages
      .map(msg => {
        const role = msg.role === 'user' ? 'User' : 'Assistant';
        return `${role}: ${msg.content}`;
      })
      .join('\n\n');
  }

  /**
   * Generate summary using AI model
   * Implements Requirement 5.2: Generate concise summary
   * Implements Requirement 15: Summarization quality requirements
   * Implements Requirement 15.7: Use same AI model as conversation
   */
  private async _generateSummary(conversationText: string, model: string): Promise<string> {
    // Requirement 15.7: Use the same AI model as the conversation for consistency
    const prompt = `You are a helpful assistant that summarizes conversations concisely.

Please summarize the following conversation in 10-20% of its original length. 

CRITICAL REQUIREMENTS (Requirement 15.1-15.6):
1. PRESERVE ALL CODE SNIPPETS: Keep all code blocks, function names, and code examples exactly as they appear
2. PRESERVE ALL FILE PATHS: Keep all file paths, directory structures, and file references intact
3. PRESERVE ALL ERROR MESSAGES: Keep all error messages, stack traces, and debugging information verbatim
4. PRESERVE LOGICAL FLOW: Maintain the chronological order and cause-effect relationships in the conversation
5. PRESERVE KEY DECISIONS: Identify and explicitly state all important decisions, conclusions, and action items
6. TARGET LENGTH: Aim for 10-20% of the original conversation length while meeting all above requirements

FORMAT GUIDELINES:
- Use clear section headers for different topics
- Use bullet points for lists of items
- Use code blocks (triple backticks) for code snippets
- Use inline code (single backticks) for file paths and technical terms
- Highlight key decisions with "DECISION:" prefix
- Highlight conclusions with "CONCLUSION:" prefix

Conversation to summarize:
${conversationText}

Provide only the summary, no additional commentary.`;

    try {
      let summary = '';

      // Create a completion request
      const request = {
        messages: [
          {
            id: `summary-${Date.now()}`,
            role: 'user' as const,
            content: prompt,
            timestamp: new Date().toISOString(),
          },
        ],
        model: model as any, // Cast to ModelId (Requirement 15.7: Use same model)
        stream: true,
      };

      // Stream the summary response
      for await (const chunk of this._ollamaClient.streamCompletion(request)) {
        if (chunk.delta.content) {
          summary += chunk.delta.content;
        }
      }

      const trimmedSummary = summary.trim();

      // Verify summary length is 10-20% of original (Requirement 15.6)
      const originalLength = conversationText.length;
      const summaryLength = trimmedSummary.length;
      const summaryPercentage = (summaryLength / originalLength) * 100;

      console.log(
        `Summary length: ${summaryLength} chars (${summaryPercentage.toFixed(1)}% of original ${originalLength} chars)`
      );

      if (summaryPercentage > 25) {
        console.warn(
          `Summary is ${summaryPercentage.toFixed(1)}% of original, exceeding 20% target`
        );
      }

      return trimmedSummary;
    } catch (error) {
      console.error('Failed to generate summary:', error);
      throw error;
    }
  }

  /**
   * Create a continuation session from summarized conversation
   * Implements Requirement 5.4: Create Continuation_Session with summary and recent messages
   */
  public createContinuationSession(
    conversationId: string,
    conversationTitle: string,
    summary: string,
    recentMessages: Message[]
  ): Message[] {
    // Create a system message containing the summary
    const summaryMessage: Message = {
      id: `summary-${Date.now()}`,
      role: 'system',
      content: `[CONVERSATION SUMMARY]\n\n${summary}`,
      timestamp: new Date().toISOString(),
    };

    // Return summary message followed by recent messages
    // Implements Requirement 5.3: Preserve last 10-15 messages in full detail
    return [summaryMessage, ...recentMessages];
  }
}
