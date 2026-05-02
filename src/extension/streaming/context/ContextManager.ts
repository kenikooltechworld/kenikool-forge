/**
 * Context Manager
 * Handles context budget, checkpoints, and summaries
 */

import { TokenManager } from '../../../core/TokenManager';
import { CheckpointManager } from '../../../core/context/CheckpointManager';
import { ContextBudgetManager } from '../../../core/context/ContextBudgetManager';
import { ContinuationManager } from '../../../core/context/ContinuationManager';
import { SummaryGenerator } from '../../../core/context/SummaryGenerator';
import { BudgetUsage } from '../../../core/context/types';
import { MESSAGE_TYPES } from '../../../shared/constants';
import { ConfigurationManager } from '../../ConfigurationManager';
import { ConversationTabSystem } from '../../ConversationTabSystem';
import { WebviewViewProvider } from '../../WebviewViewProvider';

export class ContextManager {
  private _contextBudgetManager?: ContextBudgetManager;
  private _checkpointManager?: CheckpointManager;
  private _summaryGenerator?: SummaryGenerator;
  private _continuationManager?: ContinuationManager;

  constructor(
    private _tabSystem: ConversationTabSystem,
    private _webviewViewProvider: WebviewViewProvider,
    private _configurationManager: ConfigurationManager
  ) {}

  /**
   * Initialize context budget management for streaming session
   */
  public async initialize(
    modelId: string,
    tabId: string,
    tokenManager: TokenManager,
    onWorkThreshold: (tabId: string, usage: BudgetUsage) => Promise<void>,
    onSummaryThreshold: (usage: BudgetUsage) => Promise<void>
  ): Promise<void> {
    try {
      console.log('[ContextManager] Initializing context budget management...');

      // Load configuration
      const config = await this._configurationManager.loadConfiguration();
      const autopilotEnabled = config.features?.autopilot || false;
      const maxContinuations = 3; // Default value

      // Initialize components
      this._contextBudgetManager = new ContextBudgetManager(modelId, tokenManager);
      this._checkpointManager = new CheckpointManager(this._tabSystem);
      this._summaryGenerator = new SummaryGenerator(
        this._contextBudgetManager,
        this._checkpointManager
      );
      this._continuationManager = new ContinuationManager(
        {
          mode: autopilotEnabled ? 'autopilot' : 'manual',
          maxContinuations: maxContinuations,
          autoCreateTab: false,
        },
        this._checkpointManager,
        this._tabSystem,
        this._contextBudgetManager,
        this._summaryGenerator
      );

      // Register threshold callbacks
      this._contextBudgetManager.onThreshold('work-threshold', async (usage: BudgetUsage) => {
        console.log('[ContextManager] Work threshold (85%) reached');
        await onWorkThreshold(tabId, usage);
      });

      this._contextBudgetManager.onThreshold('summary-threshold', async (usage: BudgetUsage) => {
        console.log('[ContextManager] Summary threshold (90%) reached');
        await onSummaryThreshold(usage);
      });

      console.log(`[ContextManager] Initialized for model ${modelId}`);
    } catch (error) {
      console.error('[ContextManager] Failed to initialize:', error);
      throw error; // Let the caller know initialization failed
    }
  }

  /**
   * Add tokens to context budget
   */
  public addTokens(content: string): BudgetUsage | null {
    if (!this._contextBudgetManager) {
      console.warn(
        '[ContextManager] Context budget manager not initialized. Using fallback value.'
      );
      return null;
    }
    return this._contextBudgetManager.addTokens(content);
  }

  /**
   * Check if work can continue
   */
  public canContinueWork(): boolean {
    if (!this._contextBudgetManager) {
      return true;
    }
    return this._contextBudgetManager.canContinueWork();
  }

  /**
   * Update context usage in tab
   */
  public updateTabContextUsage(tabId: string, usage: BudgetUsage): void {
    this._tabSystem.updateContextUsage(tabId, usage);
  }

  /**
   * Create checkpoint
   */
  public async createCheckpoint(
    tabId: string,
    context: any,
    tokenCount: number,
    modelId: string
  ): Promise<any> {
    if (!this._checkpointManager) {
      throw new Error('Checkpoint manager not initialized');
    }

    const checkpoint = await this._checkpointManager.createCheckpoint(
      tabId,
      context,
      tokenCount,
      modelId
    );

    this._tabSystem.storeCheckpoint(tabId, checkpoint);
    return checkpoint;
  }

  /**
   * Generate summary
   */
  public async generateSummary(tabId: string, usage: BudgetUsage): Promise<void> {
    if (!this._summaryGenerator || !this._checkpointManager) {
      throw new Error('Summary generator or checkpoint manager not available');
    }

    console.log('[ContextManager] 📝 Generating summary...');

    // Get latest checkpoint
    const checkpoint = this._checkpointManager.getLatestCheckpoint(tabId);
    if (!checkpoint) {
      throw new Error('No checkpoint available for summary generation');
    }

    // Get conversation messages
    const tab = this._tabSystem.getTabConversation(tabId);
    if (!tab) {
      throw new Error(`Tab not found for ID: ${tabId}`);
    }

    // Generate summary
    const summary = await this._summaryGenerator.generateSummary(checkpoint, tab.messages);

    // Add summary message to conversation
    this._tabSystem.addMessage({
      role: 'assistant',
      content: `## 📋 Task Summary\n\n${summary}\n\n---\n\n*This summary was generated because the context window reached 85% capacity. Reply with "continue" to resume work.*`,
      metadata: {
        type: 'context-summary',
        checkpointId: checkpoint.id,
        tokenUsage: usage.currentTokens,
        generatedAt: new Date().toISOString(),
      },
    } as any);

    // Send summary notification
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.SUMMARY_GENERATED,
      payload: {
        checkpoint,
        usage,
        canContinue: true,
        timestamp: new Date(),
      },
    });

    // Send stream complete
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.STREAM_COMPLETE,
      payload: {
        tabId,
        summary,
        checkpointId: checkpoint.id,
        canContinue: true,
        message: 'Context limit reached. Summary generated. Reply with "continue" to resume work.',
      },
    });

    console.log('[ContextManager] [OK] Summary generated and sent');
  }

  /**
   * Check for autopilot continuation
   */
  public async checkAutopilotContinuation(tabId: string): Promise<void> {
    if (!this._continuationManager) {
      console.warn('[ContextManager] Continuation manager not available');
      return;
    }

    const continuationState = this._continuationManager.getContinuationState();
    const isAutopilotEnabled = continuationState?.mode === 'autopilot';

    if (isAutopilotEnabled) {
      console.log('[ContextManager] 🤖 Autopilot enabled - triggering automatic continuation');
      const success = await this._continuationManager.handleAutopilotContinuation(tabId);
      if (success) {
        console.log('[ContextManager] [OK] Autopilot continuation successful');
      } else {
        console.log('[ContextManager] [X] Autopilot continuation failed');
      }
    } else {
      console.log('[ContextManager] 👤 Manual mode - waiting for user to continue');
    }
  }

  /**
   * Extract context from messages for checkpoint creation
   */
  public extractContextFromMessages(messages: any[]): any {
    const userMessages = messages.filter(m => m.role === 'user');
    const assistantMessages = messages.filter(m => m.role === 'assistant');

    const taskDescription = userMessages[0]?.content?.substring(0, 500) || 'Task in progress';

    const completedSubtasks: string[] = [];
    const pendingSubtasks: string[] = ['Continue current work'];

    for (const msg of assistantMessages) {
      const content = msg.content || '';
      const lines = content.split('\n');
      for (const line of lines) {
        if (line.match(/^[[OK][CHECK][CHECK]]\s+/) || line.match(/^-\s+\[x\]\s+/i)) {
          completedSubtasks.push(line.replace(/^[[OK][CHECK][CHECK]\-\[\]x\s]+/, '').trim());
        }
      }
    }

    return {
      taskDescription,
      taskGoals: [],
      completedSubtasks,
      pendingSubtasks,
      filesModified: [],
      commandsExecuted: [],
      keyDecisions: [],
      importantFindings: [],
      blockers: [],
    };
  }

  /**
   * Send context critical notification
   */
  public async sendContextCritical(usage: BudgetUsage): Promise<void> {
    await this._webviewViewProvider.postMessage({
      type: MESSAGE_TYPES.CONTEXT_CRITICAL,
      payload: {
        usage,
        message: 'Context window critically full - summary mode active',
        percentage: usage.percentageUsed,
        tokensUsed: usage.currentTokens,
        timestamp: new Date(),
      },
    });
  }
}
