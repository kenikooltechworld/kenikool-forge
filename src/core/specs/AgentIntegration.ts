/**
 * Agent Integration - Integrates with Agent System for task delegation
 * Handles task delegation, progress monitoring, and error handling
 */

import { EventEmitter } from 'events';
import { AgentTimeoutError, TaskExecutionError } from './errors';
import { Task, TaskContext, TaskResult } from './types';

/**
 * Interface for Agent System (to be implemented by actual AgentSystem)
 */
export interface IAgentSystem {
  createAgent(config: any): Promise<any>;
  executeAgent(agent: any): Promise<any>;
  getProgressStream(agentId: string): any;
}

/**
 * Agent Integration for task delegation and monitoring
 */
export class AgentIntegration extends EventEmitter {
  private _agentSystem: IAgentSystem;
  private _activeAgents: Map<string, any> = new Map();
  private _agentTimeouts: Map<string, NodeJS.Timeout> = new Map();

  constructor(agentSystem: IAgentSystem) {
    super();
    this._agentSystem = agentSystem;
  }

  /**
   * Delegate task to agent for execution
   */
  public async delegateTask(
    task: Task,
    context: TaskContext,
    timeoutMs: number = 300000 // 5 minutes default
  ): Promise<TaskResult> {
    const agentId = `agent-${task.id}-${Date.now()}`;
    const startTime = Date.now();

    try {
      // Create agent with task context
      const agent = await this._agentSystem.createAgent({
        type: 'task-executor',
        taskId: task.id,
        taskDescription: task.description,
        context: {
          requirements: context.requirements,
          design: context.design,
          bugfix: context.bugfix,
          previousTasks: context.previousTasks,
          specPath: context.specPath,
        },
      });

      this._activeAgents.set(agentId, agent);

      // Set timeout
      const timeout = setTimeout(() => {
        this._activeAgents.delete(agentId);
        this._agentTimeouts.delete(agentId);
      }, timeoutMs);

      this._agentTimeouts.set(agentId, timeout);

      // Execute agent
      const result = await Promise.race([
        this._agentSystem.executeAgent(agent),
        this._createTimeoutPromise(timeoutMs, agentId),
      ]);

      // Clear timeout
      clearTimeout(timeout);
      this._agentTimeouts.delete(agentId);
      this._activeAgents.delete(agentId);

      // Record result
      const taskResult: TaskResult = {
        taskId: task.id,
        success: result.success !== false,
        output: result.output,
        error: result.error,
        duration: Date.now() - startTime,
        timestamp: new Date(),
      };

      this.emit('task-delegated', {
        taskId: task.id,
        agentId,
        success: taskResult.success,
        duration: taskResult.duration,
      });

      return taskResult;
    } catch (error) {
      // Clean up
      clearTimeout(this._agentTimeouts.get(agentId));
      this._agentTimeouts.delete(agentId);
      this._activeAgents.delete(agentId);

      if (error instanceof AgentTimeoutError) {
        throw error;
      }

      throw new TaskExecutionError(
        task.id,
        `Agent execution failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Monitor agent progress
   */
  public monitorProgress(agentId: string): any {
    const agent = this._activeAgents.get(agentId);

    if (!agent) {
      throw new TaskExecutionError(agentId, `Agent '${agentId}' not found`);
    }

    return this._agentSystem.getProgressStream(agentId);
  }

  /**
   * Handle agent error
   */
  public handleError(error: Error, taskId: string): void {
    this.emit('agent-error', {
      taskId,
      error: error.message,
      timestamp: new Date(),
    });
  }

  /**
   * Cancel agent execution
   */
  public cancelAgent(agentId: string): void {
    const agent = this._activeAgents.get(agentId);

    if (agent) {
      // Attempt to cancel agent
      if (typeof agent.cancel === 'function') {
        agent.cancel();
      }

      // Clean up
      clearTimeout(this._agentTimeouts.get(agentId));
      this._agentTimeouts.delete(agentId);
      this._activeAgents.delete(agentId);

      this.emit('agent-cancelled', { agentId, timestamp: new Date() });
    }
  }

  /**
   * Get active agents count
   */
  public getActiveAgentsCount(): number {
    return this._activeAgents.size;
  }

  /**
   * Create timeout promise
   */
  private _createTimeoutPromise(timeoutMs: number, agentId: string): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new AgentTimeoutError(agentId, timeoutMs));
      }, timeoutMs);
    });
  }
}
