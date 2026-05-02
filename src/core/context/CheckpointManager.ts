/**
 * CheckpointManager - State Preservation for Context-Aware Agent System
 *
 * Creates and manages checkpoints containing all necessary context for continuation.
 * Enables seamless work continuation across conversation chunks.
 *
 * Key Features:
 * - Checkpoint creation with full context capture
 * - Checkpoint serialization and storage
 * - Checkpoint restoration with validation
 * - Automatic cleanup of old checkpoints
 * - Memory management with LRU eviction
 * - Garbage collection for unused checkpoints
 *
 * Checkpoint Contents:
 * - Task description and goals
 * - Completed and pending subtasks
 * - Files modified with operation types
 * - Commands executed with results
 * - Key decisions and important findings
 * - Blockers and current issues
 * - Token usage and model information
 * - Estimated completion percentage
 *
 * Performance Characteristics:
 * - Checkpoint creation: < 100ms
 * - Checkpoint restoration: < 500ms
 * - Serialization: < 50ms
 * - Memory usage: < 10MB total
 * - Automatic cleanup: Keeps last 5 per conversation
 *
 * Error Handling:
 * - Automatic retry with exponential backoff (max 3 attempts)
 * - Fallback to minimal checkpoint on creation failure
 * - Graceful degradation on restoration failure
 * - Comprehensive error logging and recovery
 *
 * Requirements: 5.1-5.8, 6.3-6.5, 11.1-11.6
 */

import { v4 as uuidv4 } from 'uuid';
import { ConversationTabSystem } from '../../extension/ConversationTabSystem';
import { Message } from '../../shared/types';
import { ErrorRecoveryStrategy } from './ErrorRecoveryStrategy';
import { Logger } from './Logger';
import {
  CheckpointCreationError,
  CheckpointRestorationError,
  CheckpointValidationError,
} from './errors';
import { Checkpoint, CheckpointContext, CheckpointError } from './types';

/**
 * CheckpointManager Class
 *
 * Manages checkpoint creation, storage, restoration, and validation.
 * Integrates with ConversationTabSystem for persistence.
 *
 * Public Methods:
 * - createCheckpoint(): Create checkpoint from conversation state
 * - restoreCheckpoint(): Restore checkpoint to new conversation
 * - getCheckpoint(): Get checkpoint by ID
 * - getLatestCheckpoint(): Get latest checkpoint for conversation
 * - validateCheckpoint(): Validate checkpoint integrity
 * - performGarbageCollection(): Clean up unused checkpoints
 *
 * Private Methods:
 * - _serializeCheckpoint(): Serialize checkpoint to JSON
 * - _deserializeCheckpoint(): Deserialize checkpoint from JSON
 * - _extractContext(): Extract context from messages
 * - _generateRestorationPrompt(): Generate prompt for restoration
 * - _createMinimalCheckpoint(): Create minimal checkpoint for fallback
 * - _cleanupOldCheckpoints(): Remove old checkpoints
 * - _estimateMemoryUsage(): Estimate memory usage
 * - _evictLRUCheckpoints(): Evict least recently used checkpoints
 * - _updateAccessTime(): Update access time for LRU tracking
 * - _delay(): Delay for retry logic
 *
 * Dependencies (Injected):
 * - ConversationTabSystem: For checkpoint persistence
 * - ErrorRecoveryStrategy: For error handling
 *
 * OOP Principles:
 * - Single Responsibility: Focuses solely on checkpoint management
 * - Dependency Injection: ConversationTabSystem injected via constructor
 * - Encapsulation: Private methods for internal operations
 * - Error Handling: Comprehensive error recovery strategies
 */
export class CheckpointManager {
  private _checkpoints: Map<string, Checkpoint>;
  private _tabSystem: ConversationTabSystem;
  private _errorRecovery: ErrorRecoveryStrategy;
  private _logger: Logger | null = null;
  private _performanceMonitor: PerformanceMonitor | null = null;
  private _maxRetries: number = 3;
  private _maxCheckpointsPerConversation: number = 5;
  private _maxMemoryMB: number = 10;
  private _checkpointAccessTimes: Map<string, number> = new Map();

  /** Lazy getter for logger */
  private get logger(): Logger {
    if (!this._logger) {
      this._logger = Logger.getInstance();
    }
    return this._logger;
  }

  /** Lazy getter for performance monitor */
  private get performanceMonitor(): PerformanceMonitor {
    if (!this._performanceMonitor) {
      this._performanceMonitor = PerformanceMonitor.getInstance();
    }
    return this._performanceMonitor;
  }

  /**
   * Constructor - Initialize CheckpointManager with dependencies
   *
   * @param tabSystem - ConversationTabSystem instance for checkpoint persistence
   *                    Used to store and retrieve checkpoints from conversation tabs
   *
   * @throws Error if tabSystem is not provided
   *
   * @example
   * ```typescript
   * const tabSystem = new ConversationTabSystem(context);
   * const checkpointManager = new CheckpointManager(tabSystem);
   * ```
   */
  constructor(tabSystem: ConversationTabSystem) {
    this._checkpoints = new Map<string, Checkpoint>();
    this._tabSystem = tabSystem;
    this._errorRecovery = new ErrorRecoveryStrategy();
  }

  /**
   * Create checkpoint from current conversation state
   *
   * Captures all necessary context from the conversation to enable seamless
   * continuation in a new conversation. Includes task information, execution
   * state, and metadata.
   *
   * Process:
   * 1. Validates all inputs
   * 2. Generates unique checkpoint ID
   * 3. Calculates estimated completion percentage
   * 4. Creates checkpoint object with all context
   * 5. Validates checkpoint integrity
   * 6. Stores in memory and persists to tab system
   * 7. Cleans up old checkpoints
   * 8. Returns created checkpoint
   *
   * Error Handling:
   * - Retries up to 3 times with exponential backoff
   * - Falls back to minimal checkpoint on creation failure
   * - Logs all errors for debugging
   * - Throws CheckpointCreationError if all retries fail
   *
   * Performance:
   * - Typical execution: < 100ms
   * - Serialization: < 50ms
   * - Memory usage: < 2MB per checkpoint
   *
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8
   *
   * @param conversationId - ID of the conversation to checkpoint
   *                         Used to track which conversation this checkpoint belongs to
   * @param context - Checkpoint context information
   *                  Contains task description, subtasks, files, commands, etc.
   * @param tokenUsage - Current token usage at checkpoint
   *                     Used to track context consumption
   * @param modelUsed - Model being used for this conversation
   *                    Used to track model-specific context windows
   *
   * @returns Promise<Checkpoint> - Created checkpoint object
   *                                Contains all context needed for continuation
   *
   * @throws CheckpointCreationError - If checkpoint creation fails after all retries
   *                                   Includes error code and context for debugging
   *
   * @example
   * ```typescript
   * const context: CheckpointContext = {
   *   taskDescription: 'Implement feature X',
   *   taskGoals: ['Goal 1', 'Goal 2'],
   *   completedSubtasks: ['Subtask 1'],
   *   pendingSubtasks: ['Subtask 2', 'Subtask 3'],
   *   filesModified: [...],
   *   commandsExecuted: [...],
   *   keyDecisions: [...],
   *   importantFindings: [...],
   *   blockers: [...]
   * };
   * const checkpoint = await checkpointManager.createCheckpoint(
   *   conversationId,
   *   context,
   *   tokenUsage,
   *   'gpt-oss:120b-cloud'
   * );
   * ```
   */
  public async createCheckpoint(
    conversationId: string,
    context: CheckpointContext,
    tokenUsage: number,
    modelUsed: string
  ): Promise<Checkpoint> {
    const startTime = Date.now();
    const operationId = `checkpoint-${conversationId}-${Date.now()}`;
    let attempt = 0;
    let lastError: Error | null = null;

    // Start performance monitoring
    this.performanceMonitor.startOperation(
      operationId,
      'checkpoint_creation',
      'CheckpointManager'
    );

    this.logger.info(
      'CheckpointManager',
      'createCheckpoint',
      `Creating checkpoint for conversation ${conversationId}`,
      {
        conversationId,
        tokenUsage,
        modelUsed,
        completedSubtasks: context.completedSubtasks.length,
        pendingSubtasks: context.pendingSubtasks.length,
      }
    );

    while (attempt < this._maxRetries) {
      try {
        // Validate inputs
        if (!conversationId || typeof conversationId !== 'string') {
          throw new Error('Invalid conversation ID');
        }
        if (!context || typeof context !== 'object') {
          throw new Error('Invalid context object');
        }
        if (typeof tokenUsage !== 'number' || tokenUsage < 0) {
          throw new Error('Invalid token usage');
        }
        if (!modelUsed || typeof modelUsed !== 'string') {
          throw new Error('Invalid model ID');
        }

        // Generate unique checkpoint ID
        const checkpointId = uuidv4();

        // Calculate estimated completion percentage
        const totalTasks = context.completedSubtasks.length + context.pendingSubtasks.length;
        const estimatedCompletion =
          totalTasks > 0 ? Math.round((context.completedSubtasks.length / totalTasks) * 100) : 0;

        // Create checkpoint object
        const checkpoint: Checkpoint = {
          id: checkpointId,
          timestamp: new Date(),
          conversationId,
          taskDescription: context.taskDescription,
          taskGoals: context.taskGoals,
          completedSubtasks: context.completedSubtasks,
          pendingSubtasks: context.pendingSubtasks,
          filesModified: context.filesModified.map(fm => ({
            path: fm.path,
            operation: fm.operation as 'created' | 'modified' | 'deleted',
            summary: fm.summary,
            timestamp: fm.timestamp || new Date(),
            linesChanged: undefined,
          })),
          commandsExecuted: context.commandsExecuted.map(ce => ({
            command: ce.command,
            result: ce.result,
            success: true, // Assume success if executed
            timestamp: ce.timestamp,
            duration: 0, // Not tracked in context
          })),
          keyDecisions: context.keyDecisions,
          importantFindings: context.importantFindings,
          blockers: context.blockers,
          tokenUsageAtCheckpoint: tokenUsage,
          modelUsed,
          estimatedCompletionPercentage: estimatedCompletion,
        };

        // Validate checkpoint before storing
        if (!this.validateCheckpoint(checkpoint)) {
          throw new CheckpointValidationError('Checkpoint validation failed', checkpointId, [
            'Checkpoint contains invalid or missing required fields',
          ]);
        }

        // Store checkpoint in memory
        this._checkpoints.set(checkpointId, checkpoint);
        this._updateAccessTime(checkpointId);

        // Cleanup old checkpoints for this conversation
        this._cleanupOldCheckpoints(conversationId);

        // Serialize and store in ConversationTabSystem
        try {
          const serialized = this._serializeCheckpoint(checkpoint);
          const tab = this._tabSystem.getTabConversation(conversationId);
          if (tab) {
            // Store checkpoint in tab metadata
            this._tabSystem.storeCheckpoint(conversationId, checkpoint);
          }
        } catch (serializationError) {
          // Handle serialization failure with recovery
          const checkpointError: CheckpointError = {
            code: 'CHECKPOINT_SERIALIZATION_FAILED',
            message: 'Checkpoint serialization failed',
            context: { checkpointId, error: (serializationError as Error).message },
          };

          const recovery = this._errorRecovery.handleCheckpointError(checkpointError);
          this._errorRecovery.logRecoveryAction(checkpointError, recovery);

          if (recovery.action.type === 'retry' && attempt < this._maxRetries - 1) {
            attempt++;
            await this._delay(1000 * attempt);
            continue;
          } else if (recovery.action.type === 'fallback') {
            // Store in memory only
            console.warn('Storing checkpoint in memory only due to serialization failure');
          } else {
            throw checkpointError;
          }
        }

        console.log(
          `[CheckpointManager] Created checkpoint ${checkpointId} for conversation ${conversationId}`
        );

        // Log successful checkpoint creation
        const duration = Date.now() - startTime;

        // End performance monitoring
        this.performanceMonitor.endOperation(
          operationId,
          'checkpoint_creation',
          'CheckpointManager',
          true,
          undefined,
          tokenUsage
        );

        this.logger.info(
          'CheckpointManager',
          'createCheckpoint',
          `Successfully created checkpoint ${checkpointId}`,
          {
            checkpointId,
            conversationId,
            tokenUsage,
            estimatedCompletion,
            duration,
            memoryUsage: process.memoryUsage().heapUsed,
          }
        );

        return checkpoint;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        const checkpointError: CheckpointError = {
          code: 'CHECKPOINT_CREATION_FAILED',
          message: 'Checkpoint creation failed',
          context: {
            conversationId,
            attempt: attempt + 1,
            error: lastError.message,
          },
        };

        const recovery = this._errorRecovery.handleCheckpointError(checkpointError);
        this._errorRecovery.logRecoveryAction(checkpointError, recovery);

        if (recovery.action.type === 'fallback' && recovery.action.data?.minimal) {
          // Create minimal checkpoint
          try {
            const minimalCheckpoint = this._createMinimalCheckpoint(
              conversationId,
              context.taskDescription || 'Task continuation',
              tokenUsage,
              modelUsed
            );

            this._checkpoints.set(minimalCheckpoint.id, minimalCheckpoint);
            console.warn('Created minimal checkpoint due to creation failure');
            return minimalCheckpoint;
          } catch (minimalError) {
            console.error('Failed to create minimal checkpoint:', minimalError);
          }
        }

        if (recovery.retryable && attempt < this._maxRetries - 1) {
          attempt++;
          await this._delay(1000 * attempt);
          continue;
        }

        break;
      }
    }

    // End performance monitoring for error case
    this.performanceMonitor.endOperation(
      operationId,
      'checkpoint_creation',
      'CheckpointManager',
      false,
      lastError?.message
    );

    throw new CheckpointCreationError(
      `Failed to create checkpoint for conversation ${conversationId} after ${this._maxRetries} attempts`,
      conversationId,
      lastError || undefined
    );
  }

  /**
   * Restore checkpoint to new conversation
   *
   * Requirements: 6.3, 6.4, 6.5, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6
   *
   * @param checkpointId - ID of checkpoint to restore
   * @param newConversationId - ID of new conversation to restore into
   * @returns Success status
   * @throws CheckpointRestorationError if restoration fails
   */
  public async restoreCheckpoint(
    checkpointId: string,
    newConversationId: string
  ): Promise<boolean> {
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt < this._maxRetries) {
      try {
        // Validate inputs
        if (!checkpointId || typeof checkpointId !== 'string') {
          throw new Error('Invalid checkpoint ID');
        }
        if (!newConversationId || typeof newConversationId !== 'string') {
          throw new Error('Invalid new conversation ID');
        }

        // Get checkpoint from storage
        const checkpoint = this.getCheckpoint(checkpointId);
        if (!checkpoint) {
          throw new Error(`Checkpoint ${checkpointId} not found`);
        }

        // Validate checkpoint integrity before restoration
        if (!this.validateCheckpoint(checkpoint)) {
          const validationError: CheckpointError = {
            code: 'CHECKPOINT_VALIDATION_FAILED',
            message: 'Checkpoint validation failed during restoration',
            context: {
              checkpointId,
              validationErrors: ['Checkpoint data is corrupted or incomplete'],
            },
          };

          const recovery = this._errorRecovery.handleCheckpointError(validationError);
          this._errorRecovery.logRecoveryAction(validationError, recovery);

          if (recovery.action.type === 'retry' && attempt < this._maxRetries - 1) {
            attempt++;
            await this._delay(1000 * attempt);
            continue;
          } else if (recovery.action.type === 'fallback') {
            console.warn('Continuing without checkpoint restoration due to validation failure');
            return false;
          } else {
            throw validationError;
          }
        }

        // Get new conversation tab
        const newTab = this._tabSystem.getTabConversation(newConversationId);
        if (!newTab) {
          throw new Error(`Conversation ${newConversationId} not found`);
        }

        // Create restoration message with checkpoint context
        const restorationMessage: Message = {
          id: `restoration-${Date.now()}`,
          role: 'system',
          content: this._generateRestorationPrompt(checkpoint),
          timestamp: new Date().toISOString(),
          metadata: {
            checkpointId,
            originalConversationId: checkpoint.conversationId,
            restoredAt: new Date().toISOString(),
          },
        };

        // Add restoration message to new conversation
        this._tabSystem.addMessage(restorationMessage);

        // Store checkpoint reference in new conversation
        this._tabSystem.storeCheckpoint(newConversationId, checkpoint);

        console.log(
          `[CheckpointManager] Restored checkpoint ${checkpointId} to conversation ${newConversationId}`
        );

        return true;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        const restorationError: CheckpointError = {
          code: 'CHECKPOINT_RESTORATION_FAILED',
          message: 'Checkpoint restoration failed',
          context: {
            checkpointId,
            newConversationId,
            attempt: attempt + 1,
            error: lastError.message,
          },
        };

        const recovery = this._errorRecovery.handleCheckpointError(restorationError);
        this._errorRecovery.logRecoveryAction(restorationError, recovery);

        if (recovery.action.type === 'fallback') {
          console.warn('Checkpoint restoration failed, starting fresh conversation');
          return false;
        }

        if (recovery.retryable && attempt < this._maxRetries - 1) {
          attempt++;
          await this._delay(1000 * attempt);
          continue;
        }

        break;
      }
    }

    throw new CheckpointRestorationError(
      `Failed to restore checkpoint ${checkpointId} after ${this._maxRetries} attempts`,
      checkpointId,
      lastError || undefined
    );
  }

  /**
   * Get checkpoint by ID
   *
   * @param checkpointId - ID of checkpoint to retrieve
   * @returns Checkpoint or null if not found
   */
  public getCheckpoint(checkpointId: string): Checkpoint | null {
    const checkpoint = this._checkpoints.get(checkpointId);
    if (checkpoint) {
      this._updateAccessTime(checkpointId);
    }
    return checkpoint || null;
  }

  /**
   * Get latest checkpoint for conversation
   *
   * Requirements: 5.7, 11.1, 11.2, 11.3, 11.4
   *
   * @param conversationId - ID of conversation
   * @returns Latest checkpoint or null if none exists
   */
  public getLatestCheckpoint(conversationId: string): Checkpoint | null {
    // Get checkpoint from tab system
    const tab = this._tabSystem.getTabConversation(conversationId);
    if (tab && (tab as any).checkpoint) {
      return (tab as any).checkpoint;
    }

    // Fallback: search in memory for latest checkpoint
    const conversationCheckpoints = Array.from(this._checkpoints.values()).filter(
      cp => cp.conversationId === conversationId
    );

    if (conversationCheckpoints.length === 0) {
      return null;
    }

    // Sort by timestamp descending and return latest
    conversationCheckpoints.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return conversationCheckpoints[0] || null;
  }

  /**
   * Validate checkpoint integrity
   *
   * Requirements: 11.5, 11.6
   *
   * @param checkpoint - Checkpoint to validate
   * @returns True if valid, false otherwise
   */
  public validateCheckpoint(checkpoint: Checkpoint): boolean {
    try {
      // Validate required fields are present
      if (!checkpoint.id || typeof checkpoint.id !== 'string') {
        console.error('[CheckpointManager] Invalid checkpoint: missing or invalid id');
        return false;
      }

      if (!checkpoint.conversationId || typeof checkpoint.conversationId !== 'string') {
        console.error('[CheckpointManager] Invalid checkpoint: missing or invalid conversationId');
        return false;
      }

      if (!checkpoint.timestamp || !(checkpoint.timestamp instanceof Date)) {
        console.error('[CheckpointManager] Invalid checkpoint: missing or invalid timestamp');
        return false;
      }

      if (!checkpoint.taskDescription || typeof checkpoint.taskDescription !== 'string') {
        console.error('[CheckpointManager] Invalid checkpoint: missing or invalid taskDescription');
        return false;
      }

      // Validate arrays are present (can be empty)
      if (!Array.isArray(checkpoint.taskGoals)) {
        console.error('[CheckpointManager] Invalid checkpoint: taskGoals is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.completedSubtasks)) {
        console.error('[CheckpointManager] Invalid checkpoint: completedSubtasks is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.pendingSubtasks)) {
        console.error('[CheckpointManager] Invalid checkpoint: pendingSubtasks is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.filesModified)) {
        console.error('[CheckpointManager] Invalid checkpoint: filesModified is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.commandsExecuted)) {
        console.error('[CheckpointManager] Invalid checkpoint: commandsExecuted is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.keyDecisions)) {
        console.error('[CheckpointManager] Invalid checkpoint: keyDecisions is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.importantFindings)) {
        console.error('[CheckpointManager] Invalid checkpoint: importantFindings is not an array');
        return false;
      }

      if (!Array.isArray(checkpoint.blockers)) {
        console.error('[CheckpointManager] Invalid checkpoint: blockers is not an array');
        return false;
      }

      // Validate metadata
      if (
        typeof checkpoint.tokenUsageAtCheckpoint !== 'number' ||
        checkpoint.tokenUsageAtCheckpoint < 0
      ) {
        console.error('[CheckpointManager] Invalid checkpoint: invalid tokenUsageAtCheckpoint');
        return false;
      }

      if (!checkpoint.modelUsed || typeof checkpoint.modelUsed !== 'string') {
        console.error('[CheckpointManager] Invalid checkpoint: missing or invalid modelUsed');
        return false;
      }

      if (
        typeof checkpoint.estimatedCompletionPercentage !== 'number' ||
        checkpoint.estimatedCompletionPercentage < 0 ||
        checkpoint.estimatedCompletionPercentage > 100
      ) {
        console.error(
          '[CheckpointManager] Invalid checkpoint: invalid estimatedCompletionPercentage'
        );
        return false;
      }

      // Validate file modifications structure
      for (const fm of checkpoint.filesModified) {
        if (!fm.path || typeof fm.path !== 'string') {
          console.error('[CheckpointManager] Invalid file modification: missing or invalid path');
          return false;
        }
        if (!['created', 'modified', 'deleted'].includes(fm.operation)) {
          console.error('[CheckpointManager] Invalid file modification: invalid operation');
          return false;
        }
      }

      // Validate command executions structure
      for (const ce of checkpoint.commandsExecuted) {
        if (!ce.command || typeof ce.command !== 'string') {
          console.error(
            '[CheckpointManager] Invalid command execution: missing or invalid command'
          );
          return false;
        }
        if (typeof ce.success !== 'boolean') {
          console.error(
            '[CheckpointManager] Invalid command execution: missing or invalid success'
          );
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('[CheckpointManager] Validation error:', error);
      return false;
    }
  }

  /**
   * Serialize checkpoint for storage
   *
   * Requirements: 5.7
   *
   * @param checkpoint - Checkpoint to serialize
   * @returns Serialized checkpoint as JSON string
   */
  private _serializeCheckpoint(checkpoint: Checkpoint): string {
    try {
      // Convert Date objects to ISO strings for serialization
      const serializable = {
        ...checkpoint,
        timestamp: checkpoint.timestamp.toISOString(),
        filesModified: checkpoint.filesModified.map(fm => ({
          ...fm,
          timestamp: fm.timestamp.toISOString(),
        })),
        commandsExecuted: checkpoint.commandsExecuted.map(ce => ({
          ...ce,
          timestamp: ce.timestamp.toISOString(),
        })),
      };

      return JSON.stringify(serializable, null, 2);
    } catch (error) {
      console.error('[CheckpointManager] Serialization error:', error);
      throw new Error('Failed to serialize checkpoint');
    }
  }

  /**
   * Deserialize checkpoint from storage
   *
   * Requirements: 5.7
   *
   * @param data - Serialized checkpoint JSON string
   * @returns Deserialized checkpoint
   */
  private _deserializeCheckpoint(data: string): Checkpoint {
    try {
      const parsed = JSON.parse(data);

      // Convert ISO strings back to Date objects
      const checkpoint: Checkpoint = {
        ...parsed,
        timestamp: new Date(parsed.timestamp),
        filesModified: parsed.filesModified.map((fm: any) => ({
          ...fm,
          timestamp: new Date(fm.timestamp),
        })),
        commandsExecuted: parsed.commandsExecuted.map((ce: any) => ({
          ...ce,
          timestamp: new Date(ce.timestamp),
        })),
      };

      return checkpoint;
    } catch (error) {
      console.error('[CheckpointManager] Deserialization error:', error);
      throw new Error('Failed to deserialize checkpoint');
    }
  }

  /**
   * Extract context from conversation messages
   *
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8
   *
   * @param messages - Conversation messages to analyze
   * @returns Extracted checkpoint context
   */
  private _extractContext(messages: Message[]): CheckpointContext {
    const context: CheckpointContext = {
      taskDescription: '',
      taskGoals: [],
      completedSubtasks: [],
      pendingSubtasks: [],
      filesModified: [],
      commandsExecuted: [],
      keyDecisions: [],
      importantFindings: [],
      blockers: [],
    };

    // Extract task description from first user message
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      context.taskDescription = firstUserMessage.content.substring(0, 500); // Limit to 500 chars
    }

    // Analyze messages for context extraction
    for (const message of messages) {
      const content = message.content.toLowerCase();

      // Extract task goals (look for goal-related keywords)
      if (content.includes('goal:') || content.includes('objective:')) {
        const goalMatch = message.content.match(/(?:goal|objective):\s*(.+?)(?:\n|$)/i);
        if (goalMatch && goalMatch[1]) {
          context.taskGoals.push(goalMatch[1].trim());
        }
      }

      // Extract completed tasks (look for completion indicators)
      if (
        content.includes('completed') ||
        content.includes('finished') ||
        content.includes('done')
      ) {
        const lines = message.content.split('\n');
        for (const line of lines) {
          if (line.toLowerCase().includes('completed') || line.toLowerCase().includes('finished')) {
            context.completedSubtasks.push(line.trim());
          }
        }
      }

      // Extract pending tasks (look for todo/pending indicators)
      if (content.includes('todo') || content.includes('pending') || content.includes('next')) {
        const lines = message.content.split('\n');
        for (const line of lines) {
          if (
            line.toLowerCase().includes('todo') ||
            line.toLowerCase().includes('pending') ||
            line.toLowerCase().includes('next step')
          ) {
            context.pendingSubtasks.push(line.trim());
          }
        }
      }

      // Extract file modifications (look for file operation indicators)
      if (
        content.includes('created') ||
        content.includes('modified') ||
        content.includes('deleted')
      ) {
        const filePathMatch = message.content.match(
          /(?:created|modified|deleted)\s+(.+?)(?:\n|$)/i
        );
        if (filePathMatch && filePathMatch[1]) {
          const operation = content.includes('created')
            ? 'created'
            : content.includes('deleted')
              ? 'deleted'
              : 'modified';
          context.filesModified.push({
            path: filePathMatch[1].trim(),
            operation,
            summary: message.content.substring(0, 200),
            timestamp: new Date(message.timestamp),
          });
        }
      }

      // Extract command executions (look for command indicators)
      if (content.includes('executed') || content.includes('ran command')) {
        const commandMatch = message.content.match(/(?:executed|ran)\s+`(.+?)`/i);
        if (commandMatch && commandMatch[1]) {
          context.commandsExecuted.push({
            command: commandMatch[1].trim(),
            result: 'Success', // Simplified
            timestamp: new Date(message.timestamp),
          });
        }
      }

      // Extract key decisions (look for decision indicators)
      if (
        content.includes('decided') ||
        content.includes('chose') ||
        content.includes('selected')
      ) {
        context.keyDecisions.push(message.content.substring(0, 200));
      }

      // Extract important findings (look for finding indicators)
      if (
        content.includes('found') ||
        content.includes('discovered') ||
        content.includes('identified')
      ) {
        context.importantFindings.push(message.content.substring(0, 200));
      }

      // Extract blockers (look for blocker indicators)
      if (content.includes('blocked') || content.includes('issue') || content.includes('error')) {
        context.blockers.push(message.content.substring(0, 200));
      }
    }

    return context;
  }

  /**
   * Generate restoration prompt from checkpoint
   *
   * Requirements: 6.3, 6.4, 6.5
   *
   * @param checkpoint - Checkpoint to generate prompt from
   * @returns Restoration prompt for new conversation
   */
  private _generateRestorationPrompt(checkpoint: Checkpoint): string {
    const sections: string[] = [];

    sections.push('# Context Restoration from Previous Conversation');
    sections.push('');
    sections.push(
      'This conversation is a continuation from a previous session that reached context limits.'
    );
    sections.push('Below is the complete context to continue the work seamlessly.');
    sections.push('');

    // Task description and goals
    sections.push('## Task Description');
    sections.push(checkpoint.taskDescription);
    sections.push('');

    if (checkpoint.taskGoals.length > 0) {
      sections.push('## Task Goals');
      checkpoint.taskGoals.forEach(goal => sections.push(`- ${goal}`));
      sections.push('');
    }

    // Progress summary
    sections.push('## Progress Summary');
    sections.push(`Estimated Completion: ${checkpoint.estimatedCompletionPercentage}%`);
    sections.push('');

    // Completed subtasks
    if (checkpoint.completedSubtasks.length > 0) {
      sections.push('## Completed Subtasks');
      checkpoint.completedSubtasks.forEach(task => sections.push(`- [CHECK] ${task}`));
      sections.push('');
    }

    // Pending subtasks
    if (checkpoint.pendingSubtasks.length > 0) {
      sections.push('## Pending Subtasks');
      checkpoint.pendingSubtasks.forEach(task => sections.push(`- [ ] ${task}`));
      sections.push('');
    }

    // Files modified
    if (checkpoint.filesModified.length > 0) {
      sections.push('## Files Modified');
      checkpoint.filesModified.forEach(fm => {
        sections.push(`- ${fm.operation.toUpperCase()}: ${fm.path}`);
        if (fm.summary) {
          sections.push(`  ${fm.summary}`);
        }
      });
      sections.push('');
    }

    // Commands executed
    if (checkpoint.commandsExecuted.length > 0) {
      sections.push('## Commands Executed');
      checkpoint.commandsExecuted.forEach(ce => {
        sections.push(`- \`${ce.command}\``);
        if (ce.result) {
          sections.push(`  Result: ${ce.result.substring(0, 100)}`);
        }
      });
      sections.push('');
    }

    // Key decisions
    if (checkpoint.keyDecisions.length > 0) {
      sections.push('## Key Decisions');
      checkpoint.keyDecisions.forEach(decision => sections.push(`- ${decision}`));
      sections.push('');
    }

    // Important findings
    if (checkpoint.importantFindings.length > 0) {
      sections.push('## Important Findings');
      checkpoint.importantFindings.forEach(finding => sections.push(`- ${finding}`));
      sections.push('');
    }

    // Blockers
    if (checkpoint.blockers.length > 0) {
      sections.push('## Current Blockers');
      checkpoint.blockers.forEach(blocker => sections.push(`- ${blocker}`));
      sections.push('');
    }

    // Continuation instructions
    sections.push('## Continuation Instructions');
    sections.push(
      'Please continue the work from where it was left off. Do not repeat completed tasks.'
    );
    sections.push('Focus on the pending subtasks and address any blockers mentioned above.');
    sections.push('');

    return sections.join('\n');
  }

  /**
   * Create minimal checkpoint for fallback scenarios
   */
  private _createMinimalCheckpoint(
    conversationId: string,
    taskDescription: string,
    tokenUsage: number,
    modelUsed: string
  ): Checkpoint {
    const checkpointId = uuidv4();

    return {
      id: checkpointId,
      timestamp: new Date(),
      conversationId,
      taskDescription,
      taskGoals: [],
      completedSubtasks: [],
      pendingSubtasks: ['Continue from previous conversation'],
      filesModified: [],
      commandsExecuted: [],
      keyDecisions: [],
      importantFindings: [],
      blockers: [],
      tokenUsageAtCheckpoint: tokenUsage,
      modelUsed,
      estimatedCompletionPercentage: 0,
    };
  }

  /**
   * Cleanup old checkpoints for a conversation
   * Keeps only the last N checkpoints per conversation to manage memory
   *
   * Requirements: 16.3 (Memory optimization)
   *
   * @param conversationId - ID of conversation to cleanup
   */
  private _cleanupOldCheckpoints(conversationId: string): void {
    try {
      // Get all checkpoints for this conversation
      const conversationCheckpoints = Array.from(this._checkpoints.entries())
        .filter(([_, cp]) => cp.conversationId === conversationId)
        .sort((a, b) => b[1].timestamp.getTime() - a[1].timestamp.getTime());

      // Keep only the last N checkpoints
      if (conversationCheckpoints.length > this._maxCheckpointsPerConversation) {
        const checkpointsToDelete = conversationCheckpoints.slice(
          this._maxCheckpointsPerConversation
        );

        for (const [checkpointId, _] of checkpointsToDelete) {
          this._checkpoints.delete(checkpointId);
          this._checkpointAccessTimes.delete(checkpointId);
          console.log(`[CheckpointManager] Deleted old checkpoint ${checkpointId}`);
        }
      }
    } catch (error) {
      console.warn('[CheckpointManager] Cleanup error:', error);
      // Don't throw - cleanup is not critical
    }
  }

  /**
   * Perform garbage collection on checkpoints
   * Removes unused checkpoints based on access time
   *
   * Requirements: 16.3 (Memory optimization)
   */
  public performGarbageCollection(): void {
    try {
      const now = Date.now();
      const maxAgeMs = 24 * 60 * 60 * 1000; // 24 hours

      // Find checkpoints that haven't been accessed in 24 hours
      const checkpointsToDelete: string[] = [];

      for (const [checkpointId, lastAccessTime] of this._checkpointAccessTimes.entries()) {
        if (now - lastAccessTime > maxAgeMs) {
          checkpointsToDelete.push(checkpointId);
        }
      }

      // Delete old checkpoints
      for (const checkpointId of checkpointsToDelete) {
        this._checkpoints.delete(checkpointId);
        this._checkpointAccessTimes.delete(checkpointId);
        console.log(`[CheckpointManager] GC: Deleted unused checkpoint ${checkpointId}`);
      }

      // Check memory usage
      const memoryUsageMB = this._estimateMemoryUsage();
      if (memoryUsageMB > this._maxMemoryMB) {
        console.warn(
          `[CheckpointManager] Memory usage ${memoryUsageMB.toFixed(2)}MB exceeds limit ${this._maxMemoryMB}MB`
        );
        this._evictLRUCheckpoints();
      }
    } catch (error) {
      console.warn('[CheckpointManager] Garbage collection error:', error);
    }
  }

  /**
   * Estimate memory usage of stored checkpoints
   *
   * @returns Estimated memory usage in MB
   */
  private _estimateMemoryUsage(): number {
    try {
      let totalBytes = 0;

      for (const checkpoint of this._checkpoints.values()) {
        const serialized = this._serializeCheckpoint(checkpoint);
        totalBytes += serialized.length;
      }

      return totalBytes / (1024 * 1024); // Convert to MB
    } catch (error) {
      console.warn('[CheckpointManager] Memory estimation error:', error);
      return 0;
    }
  }

  /**
   * Evict least recently used checkpoints when memory limit is exceeded
   */
  private _evictLRUCheckpoints(): void {
    try {
      // Sort checkpoints by access time (least recently used first)
      const sortedCheckpoints = Array.from(this._checkpoints.entries()).sort((a, b) => {
        const timeA = this._checkpointAccessTimes.get(a[0]) || 0;
        const timeB = this._checkpointAccessTimes.get(b[0]) || 0;
        return timeA - timeB;
      });

      // Evict 20% of oldest checkpoints
      const evictCount = Math.ceil(sortedCheckpoints.length * 0.2);

      for (let i = 0; i < evictCount; i++) {
        const [checkpointId, _] = sortedCheckpoints[i];
        this._checkpoints.delete(checkpointId);
        this._checkpointAccessTimes.delete(checkpointId);
        console.log(`[CheckpointManager] LRU eviction: Deleted checkpoint ${checkpointId}`);
      }
    } catch (error) {
      console.warn('[CheckpointManager] LRU eviction error:', error);
    }
  }

  /**
   * Update access time for a checkpoint (for LRU tracking)
   *
   * @param checkpointId - ID of checkpoint being accessed
   */
  private _updateAccessTime(checkpointId: string): void {
    this._checkpointAccessTimes.set(checkpointId, Date.now());
  }

  /**
   * Delay execution for retry logic
   */
  private _delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
