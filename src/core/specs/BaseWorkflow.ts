/**
 * Base Workflow - Abstract base class for all workflow implementations
 * Provides common workflow orchestration, phase management, and approval handling
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ErrorCode, PhaseValidationError, SpecExecutionError } from './errors';
import {
  ApprovalRequest,
  ApprovalResponse,
  PhaseType,
  SpecInstance,
  SpecPhase,
  SpecStatus,
  WorkflowResult,
  WorkflowType,
} from './types';

/**
 * Abstract base class for workflow implementations
 * Handles phase transitions, validation, and approval workflows
 */
export abstract class BaseWorkflow extends EventEmitter {
  protected _specInstance: SpecInstance;
  protected _specPath: string;
  protected _workspaceRoot: string;
  protected _phaseValidationRules: Map<PhaseType, PhaseType[]>;
  protected _approvalRequests: Map<string, ApprovalRequest>;
  protected _approvalResponses: Map<string, ApprovalResponse>;

  constructor(specInstance: SpecInstance, specPath: string, workspaceRoot: string) {
    super();
    this._specInstance = specInstance;
    this._specPath = specPath;
    this._workspaceRoot = workspaceRoot;
    this._approvalRequests = new Map();
    this._approvalResponses = new Map();
    this._phaseValidationRules = this._initializePhaseValidationRules();
  }

  /**
   * Execute the workflow - must be implemented by subclasses
   */
  public abstract execute(): Promise<WorkflowResult>;

  /**
   * Get the workflow type
   */
  public abstract getWorkflowType(): WorkflowType;

  /**
   * Get the phase sequence for this workflow
   */
  protected abstract getPhaseSequence(): PhaseType[];

  /**
   * Initialize phase validation rules - can be overridden by subclasses
   */
  protected _initializePhaseValidationRules(): Map<PhaseType, PhaseType[]> {
    const rules = new Map<PhaseType, PhaseType[]>();
    // Default: no prerequisites
    rules.set(PhaseType.REQUIREMENTS, []);
    rules.set(PhaseType.DESIGN, []);
    rules.set(PhaseType.TASKS, []);
    rules.set(PhaseType.BUGFIX, []);
    return rules;
  }

  /**
   * Validate phase prerequisites before transition
   */
  protected async validatePhasePrerequisites(phase: PhaseType): Promise<void> {
    const prerequisites = this._phaseValidationRules.get(phase) || [];

    for (const prerequisite of prerequisites) {
      const prerequisitePhase = this._specInstance.phases.find(p => p.type === prerequisite);

      if (!prerequisitePhase || prerequisitePhase.status !== SpecStatus.COMPLETED) {
        throw new PhaseValidationError(
          phase,
          `Prerequisite phase '${prerequisite}' must be completed first`,
          { prerequisite, currentPhase: phase }
        );
      }
    }
  }

  /**
   * Check phase dependencies
   */
  protected async checkPhaseDependencies(phase: PhaseType): Promise<string[]> {
    const dependencies: string[] = [];
    const phaseSequence = this.getPhaseSequence();
    const currentPhaseIndex = phaseSequence.indexOf(phase);

    // Check that all previous phases are completed
    for (let i = 0; i < currentPhaseIndex; i++) {
      const previousPhase = phaseSequence[i];
      const previousPhaseStatus = this._specInstance.phases.find(p => p.type === previousPhase);

      if (!previousPhaseStatus || previousPhaseStatus.status !== SpecStatus.COMPLETED) {
        dependencies.push(previousPhase);
      }
    }

    return dependencies;
  }

  /**
   * Transition to next phase
   */
  protected async transitionToPhase(phase: PhaseType): Promise<void> {
    // Validate prerequisites
    await this.validatePhasePrerequisites(phase);

    // Update spec instance
    this._specInstance.currentPhase = phase;

    // Find or create phase record
    let phaseRecord = this._specInstance.phases.find(p => p.type === phase);
    if (!phaseRecord) {
      phaseRecord = {
        type: phase,
        status: SpecStatus.IN_PROGRESS,
        startedAt: new Date(),
      };
      this._specInstance.phases.push(phaseRecord);
    } else {
      phaseRecord.status = SpecStatus.IN_PROGRESS;
      phaseRecord.startedAt = new Date();
    }

    // Emit event
    this.emit('phase-transition', { phase, timestamp: new Date() });

    // Persist state
    await this._persistSpecState();
  }

  /**
   * Complete current phase
   */
  protected async completePhase(phase: PhaseType): Promise<void> {
    const phaseRecord = this._specInstance.phases.find(p => p.type === phase);

    if (!phaseRecord) {
      throw new SpecExecutionError(
        `Phase '${phase}' not found in spec instance`,
        ErrorCode.PHASE_VALIDATION_FAILED,
        { phase }
      );
    }

    phaseRecord.status = SpecStatus.COMPLETED;
    phaseRecord.completedAt = new Date();

    if (!this._specInstance.completedPhases.includes(phase)) {
      this._specInstance.completedPhases.push(phase);
    }

    // Emit event
    this.emit('phase-completed', { phase, timestamp: new Date() });

    // Persist state
    await this._persistSpecState();
  }

  /**
   * Mark phase as failed
   */
  protected async failPhase(phase: PhaseType, error: Error): Promise<void> {
    const phaseRecord = this._specInstance.phases.find(p => p.type === phase);

    if (!phaseRecord) {
      throw new SpecExecutionError(
        `Phase '${phase}' not found in spec instance`,
        ErrorCode.PHASE_VALIDATION_FAILED,
        { phase }
      );
    }

    phaseRecord.status = SpecStatus.COMPLETED; // Mark as completed but with error
    phaseRecord.completedAt = new Date();

    if (!this._specInstance.failedPhases.includes(phase)) {
      this._specInstance.failedPhases.push(phase);
    }

    // Emit event
    this.emit('phase-failed', { phase, error: error.message, timestamp: new Date() });

    // Persist state
    await this._persistSpecState();
  }

  /**
   * Wait for user approval of phase
   */
  protected async waitForApproval(
    phase: PhaseType,
    content: string,
    timeoutMs: number = 300000 // 5 minutes default
  ): Promise<boolean> {
    const requestId = `${this._specInstance.id}-${phase}-${Date.now()}`;

    const approvalRequest: ApprovalRequest = {
      id: requestId,
      specId: this._specInstance.id,
      phase,
      content,
      message: `Please review and approve the ${phase} phase`,
      timestamp: new Date(),
      expiresAt: new Date(Date.now() + timeoutMs),
    };

    this._approvalRequests.set(requestId, approvalRequest);

    // Emit approval request event
    this.emit('approval-requested', approvalRequest);

    // Wait for approval response
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this._approvalRequests.delete(requestId);
        reject(
          new SpecExecutionError(
            `Approval request '${requestId}' timed out after ${timeoutMs}ms`,
            ErrorCode.APPROVAL_TIMEOUT,
            { requestId, phase, timeoutMs }
          )
        );
      }, timeoutMs);

      // Check for response periodically
      const checkInterval = setInterval(() => {
        const response = this._approvalResponses.get(requestId);

        if (response) {
          clearTimeout(timeout);
          clearInterval(checkInterval);
          this._approvalRequests.delete(requestId);
          this._approvalResponses.delete(requestId);

          // Update phase record with approval info
          const phaseRecord = this._specInstance.phases.find(p => p.type === phase);
          if (phaseRecord) {
            phaseRecord.approvedAt = response.timestamp;
            phaseRecord.approvedBy = 'user'; // Could be enhanced to track actual user
          }

          resolve(response.approved);
        }
      }, 100);
    });
  }

  /**
   * Handle approval response
   */
  public async handleApprovalResponse(response: ApprovalResponse): Promise<void> {
    this._approvalResponses.set(response.requestId, response);

    // Emit event
    this.emit('approval-responded', response);
  }

  /**
   * Rollback phase on validation failure
   */
  protected async rollbackPhase(phase: PhaseType): Promise<void> {
    const phaseRecord = this._specInstance.phases.find(p => p.type === phase);

    if (phaseRecord) {
      phaseRecord.status = SpecStatus.DRAFT;
      phaseRecord.completedAt = undefined;
      phaseRecord.approvedAt = undefined;
    }

    // Remove from completed phases
    this._specInstance.completedPhases = this._specInstance.completedPhases.filter(
      p => p !== phase
    );

    // Emit event
    this.emit('phase-rolled-back', { phase, timestamp: new Date() });

    // Persist state
    await this._persistSpecState();
  }

  /**
   * Get current workflow status
   */
  public getStatus(): SpecInstance {
    return this._specInstance;
  }

  /**
   * Get phase status
   */
  public getPhaseStatus(phase: PhaseType): SpecPhase | undefined {
    return this._specInstance.phases.find(p => p.type === phase);
  }

  /**
   * Check if phase is completed
   */
  public isPhaseCompleted(phase: PhaseType): boolean {
    const phaseRecord = this._specInstance.phases.find(p => p.type === phase);
    return phaseRecord?.status === SpecStatus.COMPLETED;
  }

  /**
   * Get all completed phases
   */
  public getCompletedPhases(): PhaseType[] {
    return this._specInstance.completedPhases;
  }

  /**
   * Get all failed phases
   */
  public getFailedPhases(): PhaseType[] {
    return this._specInstance.failedPhases;
  }

  /**
   * Persist spec state to file
   */
  protected async _persistSpecState(): Promise<void> {
    try {
      const configPath = path.join(this._specPath, '.config.kiro');
      const configContent = {
        id: this._specInstance.id,
        config: this._specInstance.config,
        currentPhase: this._specInstance.currentPhase,
        phases: this._specInstance.phases,
        status: this._specInstance.status,
        completedPhases: this._specInstance.completedPhases,
        failedPhases: this._specInstance.failedPhases,
        updatedAt: new Date().toISOString(),
      };

      await fs.writeFile(configPath, JSON.stringify(configContent, null, 2), 'utf8');
    } catch (error) {
      this.emit('error', {
        message: 'Failed to persist spec state',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Load spec state from file
   */
  protected async _loadSpecState(): Promise<void> {
    try {
      const configPath = path.join(this._specPath, '.config.kiro');
      const content = await fs.readFile(configPath, 'utf8');
      const config = JSON.parse(content);

      this._specInstance.currentPhase = config.currentPhase;
      this._specInstance.phases = config.phases;
      this._specInstance.status = config.status;
      this._specInstance.completedPhases = config.completedPhases || [];
      this._specInstance.failedPhases = config.failedPhases || [];
    } catch (error) {
      // Config file may not exist yet, which is fine
      this.emit('debug', {
        message: 'Spec state file not found, starting fresh',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
