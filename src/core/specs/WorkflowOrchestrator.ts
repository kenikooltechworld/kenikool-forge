/**
 * Workflow Orchestrator - Manages workflow type selection and orchestration
 * Handles workflow instantiation, spec lifecycle management, and status tracking
 */

import { EventEmitter } from 'events';
import * as fs from 'fs/promises';
import * as path from 'path';
import { BaseWorkflow } from './BaseWorkflow';
import { SpecExecutionError, WorkflowNotFoundError } from './errors';
import {
  ErrorCode,
  PhaseType,
  SpecInstance,
  SpecStatus,
  WorkflowResult,
  WorkflowType,
} from './types';

/**
 * Orchestrator for managing workflow types and spec lifecycle
 */
export class WorkflowOrchestrator extends EventEmitter {
  private _workspaceRoot: string;
  private _workflows: Map<string, BaseWorkflow>;
  private _activeSpecs: Map<string, SpecInstance>;
  private _specsDirectory: string;
  private _context?: any;

  constructor(workspaceRoot: string, context?: any) {
    super();
    this._workspaceRoot = workspaceRoot;
    this._context = context;
    this._specsDirectory = path.join(workspaceRoot, '.kiro', 'specs');
    this._workflows = new Map();
    this._activeSpecs = new Map();
  }

  /**
   * Initialize the orchestrator
   */
  public async initialize(): Promise<void> {
    // Create specs directory if it doesn't exist
    await fs.mkdir(this._specsDirectory, { recursive: true });

    // Load existing specs
    await this._loadExistingSpecs();

    this.emit('initialized', { timestamp: new Date() });
  }

  /**
   * Create a new spec with the specified workflow type
   */
  public async createSpec(
    featureName: string,
    workflowType: WorkflowType,
    description?: string
  ): Promise<SpecInstance> {
    // Validate feature name
    if (!featureName || featureName.trim().length === 0) {
      throw new SpecExecutionError('Feature name cannot be empty', ErrorCode.INVALID_SPEC_FORMAT, {
        featureName,
      });
    }

    // Create spec path
    const specPath = path.join(this._specsDirectory, featureName);

    // Check if spec already exists
    try {
      await fs.access(specPath);
      throw new SpecExecutionError(
        `Spec '${featureName}' already exists`,
        ErrorCode.INVALID_SPEC_FORMAT,
        { featureName, specPath }
      );
    } catch (error) {
      if (error instanceof SpecExecutionError) {
        throw error;
      }
      // Directory doesn't exist, which is what we want
    }

    // Create spec directory
    await fs.mkdir(specPath, { recursive: true });

    // Create spec instance
    const specInstance: SpecInstance = {
      id: `${featureName}-${Date.now()}`,
      config: {
        featureName,
        workflowType,
        specPath,
        createdAt: new Date(),
        updatedAt: new Date(),
        description,
      },
      currentPhase: this._getInitialPhase(workflowType),
      phases: this._initializePhases(workflowType),
      status: SpecStatus.DRAFT,
      completedPhases: [],
      failedPhases: [],
    };

    // Store spec instance
    this._activeSpecs.set(specInstance.id, specInstance);

    // Persist spec configuration
    await this._persistSpecConfig(specInstance);

    // Emit event
    this.emit('spec-created', {
      specId: specInstance.id,
      featureName,
      workflowType,
      timestamp: new Date(),
    });

    return specInstance;
  }

  /**
   * Get a spec by ID
   */
  public getSpec(specId: string): SpecInstance | undefined {
    return this._activeSpecs.get(specId);
  }

  /**
   * Get a spec by feature name
   */
  public async getSpecByFeatureName(featureName: string): Promise<SpecInstance | undefined> {
    const specPath = path.join(this._specsDirectory, featureName);

    try {
      const configPath = path.join(specPath, '.config.kiro');
      const content = await fs.readFile(configPath, 'utf8');
      const config = JSON.parse(content);

      const specInstance: SpecInstance = {
        id: config.id,
        config: config.config,
        currentPhase: config.currentPhase,
        phases: config.phases,
        status: config.status,
        completedPhases: config.completedPhases || [],
        failedPhases: config.failedPhases || [],
      };

      this._activeSpecs.set(specInstance.id, specInstance);
      return specInstance;
    } catch (error) {
      return undefined;
    }
  }

  /**
   * List all specs
   */
  public async listSpecs(): Promise<SpecInstance[]> {
    const specs: SpecInstance[] = [];

    try {
      const entries = await fs.readdir(this._specsDirectory, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const spec = await this.getSpecByFeatureName(entry.name);
          if (spec) {
            specs.push(spec);
          }
        }
      }
    } catch (error) {
      this.emit('error', {
        message: 'Failed to list specs',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return specs;
  }

  /**
   * Delete a spec
   */
  public async deleteSpec(specId: string): Promise<void> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    try {
      // Remove spec directory
      await fs.rm(spec.config.specPath, { recursive: true, force: true });

      // Remove from active specs
      this._activeSpecs.delete(specId);

      // Remove workflow if exists
      this._workflows.delete(specId);

      // Emit event
      this.emit('spec-deleted', { specId, timestamp: new Date() });
    } catch (error) {
      throw new SpecExecutionError(
        `Failed to delete spec '${specId}'`,
        ErrorCode.FILE_OPERATION_FAILED,
        { specId, error: error instanceof Error ? error.message : String(error) }
      );
    }
  }

  /**
   * Get workflow status
   */
  public getWorkflowStatus(specId: string): SpecInstance | undefined {
    return this._activeSpecs.get(specId);
  }

  /**
   * Register a workflow for a spec
   */
  public registerWorkflow(specId: string, workflow: BaseWorkflow): void {
    this._workflows.set(specId, workflow);

    // Emit event
    this.emit('workflow-registered', { specId, timestamp: new Date() });
  }

  /**
   * Get registered workflow for a spec
   */
  public getWorkflow(specId: string): BaseWorkflow | undefined {
    return this._workflows.get(specId);
  }

  /**
   * Execute a workflow
   */
  public async executeWorkflow(specId: string): Promise<WorkflowResult> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    const workflow = this._workflows.get(specId);

    if (!workflow) {
      throw new WorkflowNotFoundError(spec.config.workflowType, { specId });
    }

    try {
      // Update spec status
      spec.status = SpecStatus.IN_PROGRESS;
      await this._persistSpecConfig(spec);

      // Execute workflow
      const result = await workflow.execute();

      // Update spec status based on result
      if (result.success) {
        spec.status = SpecStatus.COMPLETED;
      } else {
        spec.status = SpecStatus.DRAFT;
      }

      // Update spec instance with workflow results
      spec.completedPhases = result.phases;
      spec.failedPhases = result.failedPhases;

      // Persist updated spec
      await this._persistSpecConfig(spec);

      // Emit event
      this.emit('workflow-executed', {
        specId,
        success: result.success,
        timestamp: new Date(),
      });

      return result;
    } catch (error) {
      // Update spec status to failed
      spec.status = SpecStatus.DRAFT;
      await this._persistSpecConfig(spec);

      throw error;
    }
  }

  /**
   * Duplicate a spec
   */
  public async duplicateSpec(specId: string): Promise<string> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    try {
      // Create new spec name
      const newFeatureName = `${spec.config.featureName}-copy-${Date.now()}`;
      const newSpecPath = path.join(this._specsDirectory, newFeatureName);

      // Copy spec directory
      await fs.cp(spec.config.specPath, newSpecPath, { recursive: true });

      // Create new spec instance
      const newSpecInstance: SpecInstance = {
        id: `${newFeatureName}-${Date.now()}`,
        config: {
          featureName: newFeatureName,
          workflowType: spec.config.workflowType,
          specPath: newSpecPath,
          createdAt: new Date(),
          updatedAt: new Date(),
          description: spec.config.description ? `${spec.config.description} (copy)` : undefined,
        },
        currentPhase: this._getInitialPhase(spec.config.workflowType),
        phases: this._initializePhases(spec.config.workflowType),
        status: SpecStatus.DRAFT,
        completedPhases: [],
        failedPhases: [],
      };

      // Store new spec instance
      this._activeSpecs.set(newSpecInstance.id, newSpecInstance);

      // Persist new spec configuration
      await this._persistSpecConfig(newSpecInstance);

      // Emit event
      this.emit('spec-duplicated', {
        originalSpecId: specId,
        newSpecId: newSpecInstance.id,
        timestamp: new Date(),
      });

      return newSpecInstance.id;
    } catch (error) {
      throw new SpecExecutionError(
        `Failed to duplicate spec '${specId}'`,
        ErrorCode.FILE_OPERATION_FAILED,
        { specId, error: error instanceof Error ? error.message : String(error) }
      );
    }
  }

  /**
   * Get spec document content
   */
  public async getSpecDocument(specId: string, documentType: string): Promise<string> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    try {
      const documentPath = path.join(spec.config.specPath, `${documentType}.md`);
      const content = await fs.readFile(documentPath, 'utf8');
      return content;
    } catch (error) {
      throw new SpecExecutionError(
        `Failed to read ${documentType}.md`,
        ErrorCode.FILE_OPERATION_FAILED,
        { specId, documentType, error: error instanceof Error ? error.message : String(error) }
      );
    }
  }

  /**
   * Save spec document content
   */
  public async saveSpecDocument(
    specId: string,
    documentType: string,
    content: string
  ): Promise<void> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    try {
      const documentPath = path.join(spec.config.specPath, `${documentType}.md`);
      await fs.writeFile(documentPath, content, 'utf8');

      // Update spec's updatedAt timestamp
      spec.config.updatedAt = new Date();
      await this._persistSpecConfig(spec);

      // Emit event
      this.emit('spec-document-saved', {
        specId,
        documentType,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new SpecExecutionError(
        `Failed to save ${documentType}.md`,
        ErrorCode.FILE_OPERATION_FAILED,
        { specId, documentType, error: error instanceof Error ? error.message : String(error) }
      );
    }
  }

  /**
   * Validate spec document content
   */
  public async validateSpecDocument(
    specId: string,
    documentType: string,
    content: string
  ): Promise<string[]> {
    const spec = this._activeSpecs.get(specId);

    if (!spec) {
      throw new SpecExecutionError(`Spec '${specId}' not found`, ErrorCode.INVALID_SPEC_FORMAT, {
        specId,
      });
    }

    const errors: string[] = [];

    // Validate based on document type
    if (documentType === 'requirements') {
      // Validate EARS patterns - import at top of file
      try {
        const { EARSValidator } = await import('../../spec/EARSValidator');
        const earsValidator = new EARSValidator();
        const validation = earsValidator.validate(content);
        if (!validation.isValid) {
          errors.push(...validation.issues);
        }
      } catch (error) {
        // If EARS validator fails, continue without validation
      }
    } else if (documentType === 'bugfix') {
      // Validate bug condition specification
      const hasBugCondition = content.includes('## Bug Condition C(X)');
      const hasFormalSpec = content.includes('Formal Specification') || content.includes('C(X) =');
      const hasExamples = content.includes('### Examples');
      const hasCounterexamples = content.includes('### Counterexamples');

      if (!hasBugCondition) {
        errors.push('Missing "Bug Condition C(X)" section');
      }
      if (!hasFormalSpec) {
        errors.push('Missing formal specification of bug condition');
      }
      if (!hasExamples) {
        errors.push('Missing examples section');
      }
      if (!hasCounterexamples) {
        errors.push('Missing counterexamples section');
      }
    }

    return errors;
  }

  /**
   * Get initial phase for workflow type
   */
  private _getInitialPhase(workflowType: WorkflowType): PhaseType {
    switch (workflowType) {
      case WorkflowType.REQUIREMENTS_FIRST:
        return PhaseType.REQUIREMENTS;
      case WorkflowType.DESIGN_FIRST:
        return PhaseType.DESIGN;
      case WorkflowType.BUGFIX:
        return PhaseType.BUGFIX;
      default:
        throw new WorkflowNotFoundError(workflowType);
    }
  }

  /**
   * Initialize phases for workflow type
   */
  private _initializePhases(workflowType: WorkflowType): SpecPhase[] {
    const now = new Date();

    switch (workflowType) {
      case WorkflowType.REQUIREMENTS_FIRST:
        return [
          { type: PhaseType.REQUIREMENTS, status: SpecStatus.DRAFT, startedAt: now },
          { type: PhaseType.DESIGN, status: SpecStatus.DRAFT },
          { type: PhaseType.TASKS, status: SpecStatus.DRAFT },
        ];

      case WorkflowType.DESIGN_FIRST:
        return [
          { type: PhaseType.DESIGN, status: SpecStatus.DRAFT, startedAt: now },
          { type: PhaseType.REQUIREMENTS, status: SpecStatus.DRAFT },
          { type: PhaseType.TASKS, status: SpecStatus.DRAFT },
        ];

      case WorkflowType.BUGFIX:
        return [
          { type: PhaseType.BUGFIX, status: SpecStatus.DRAFT, startedAt: now },
          { type: PhaseType.DESIGN, status: SpecStatus.DRAFT },
          { type: PhaseType.TASKS, status: SpecStatus.DRAFT },
        ];

      default:
        throw new WorkflowNotFoundError(workflowType);
    }
  }

  /**
   * Persist spec configuration to file
   */
  private async _persistSpecConfig(spec: SpecInstance): Promise<void> {
    try {
      const configPath = path.join(spec.config.specPath, '.config.kiro');
      const configContent = {
        id: spec.id,
        config: spec.config,
        currentPhase: spec.currentPhase,
        phases: spec.phases,
        status: spec.status,
        completedPhases: spec.completedPhases,
        failedPhases: spec.failedPhases,
        updatedAt: new Date().toISOString(),
      };

      await fs.writeFile(configPath, JSON.stringify(configContent, null, 2), 'utf8');
    } catch (error) {
      this.emit('error', {
        message: 'Failed to persist spec configuration',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Load existing specs from disk
   */
  private async _loadExistingSpecs(): Promise<void> {
    try {
      const entries = await fs.readdir(this._specsDirectory, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const spec = await this.getSpecByFeatureName(entry.name);
          if (spec) {
            this._activeSpecs.set(spec.id, spec);
          }
        }
      }

      this.emit('specs-loaded', {
        count: this._activeSpecs.size,
        timestamp: new Date(),
      });
    } catch (error) {
      this.emit('error', {
        message: 'Failed to load existing specs',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

// Type for phase initialization
interface SpecPhase {
  type: PhaseType;
  status: SpecStatus;
  startedAt?: Date;
  completedAt?: Date;
  approvedAt?: Date;
  approvedBy?: string;
}
