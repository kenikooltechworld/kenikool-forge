/**
 * SpecWorkflow - Manages spec-driven development workflow
 * Implements Requirement 7: Spec-Driven Development Workflow
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { DesignGenerator } from './spec/DesignGenerator';
import { EARSValidator } from './spec/EARSValidator';
import { INCOSEValidator } from './spec/INCOSEValidator';
import { RequirementsGenerator } from './spec/RequirementsGenerator';
import { TasksGenerator } from './spec/TasksGenerator';

export interface SpecWorkflowPhase {
  name: 'requirements' | 'design' | 'tasks';
  status: 'not_started' | 'in_progress' | 'completed';
  filePath: string;
}

export interface SpecWorkflowConfig {
  featureName: string;
  specPath: string;
  currentPhase: 'requirements' | 'design' | 'tasks';
  phases: SpecWorkflowPhase[];
  createdAt: Date;
  updatedAt: Date;
}

export class SpecWorkflow {
  private _workspaceRoot: string;
  private _earsValidator: EARSValidator;
  private _incoseValidator: INCOSEValidator;
  private _requirementsGenerator: RequirementsGenerator;
  private _designGenerator: DesignGenerator;
  private _tasksGenerator: TasksGenerator;

  constructor(workspaceRoot: string) {
    this._workspaceRoot = workspaceRoot;
    this._earsValidator = new EARSValidator();
    this._incoseValidator = new INCOSEValidator();
    this._requirementsGenerator = new RequirementsGenerator();
    this._designGenerator = new DesignGenerator();
    this._tasksGenerator = new TasksGenerator();
  }

  /**
   * Initialize a new spec workflow for a feature
   */
  public async initializeSpec(featureName: string): Promise<SpecWorkflowConfig> {
    // Create spec directory structure
    const specPath = path.join(this._workspaceRoot, '.kenikool', 'specs', featureName);
    await fs.mkdir(specPath, { recursive: true });

    // Create config
    const config: SpecWorkflowConfig = {
      featureName,
      specPath,
      currentPhase: 'requirements',
      phases: [
        {
          name: 'requirements',
          status: 'in_progress',
          filePath: path.join(specPath, 'requirements.md'),
        },
        {
          name: 'design',
          status: 'not_started',
          filePath: path.join(specPath, 'design.md'),
        },
        {
          name: 'tasks',
          status: 'not_started',
          filePath: path.join(specPath, 'tasks.md'),
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Save config
    await this._saveConfig(config);

    return config;
  }

  /**
   * Generate requirements.md file with EARS patterns
   */
  public async generateRequirements(
    featureName: string,
    userStories: string[],
    acceptanceCriteria: string[]
  ): Promise<{ success: boolean; filePath?: string; errors?: string[] }> {
    try {
      const config = await this._loadConfig(featureName);
      if (!config) {
        return { success: false, errors: ['Spec workflow not initialized'] };
      }

      // Generate requirements content
      const content = await this._requirementsGenerator.generate({
        featureName,
        userStories,
        acceptanceCriteria,
      });

      // Validate EARS patterns
      const earsValidation = this._earsValidator.validate(content);

      // Validate INCOSE quality rules
      const incoseValidation = this._incoseValidator.validate(content);

      // Write file
      const requirementsPath = config.phases[0]!.filePath;
      await fs.writeFile(requirementsPath, content, 'utf8');

      // Update config
      config.phases[0]!.status = 'completed';
      config.currentPhase = 'design';
      config.phases[1]!.status = 'in_progress';
      config.updatedAt = new Date();
      await this._saveConfig(config);

      // Collect validation warnings
      const warnings: string[] = [];
      if (!earsValidation.isValid) {
        warnings.push(...earsValidation.errors);
      }
      if (!incoseValidation.isValid) {
        warnings.push(...incoseValidation.errors);
      }

      return {
        success: true,
        filePath: requirementsPath,
        ...(warnings.length > 0 && { errors: warnings }),
      };
    } catch (error) {
      return {
        success: false,
        errors: [error instanceof Error ? error.message : 'Failed to generate requirements'],
      };
    }
  }

  /**
   * Generate design.md file with architecture details
   */
  public async generateDesign(
    featureName: string,
    architectureDetails: {
      components: string[];
      dataModels: string[];
      interfaces: string[];
      patterns: string[];
    }
  ): Promise<{ success: boolean; filePath?: string; errors?: string[] }> {
    try {
      const config = await this._loadConfig(featureName);
      if (!config) {
        return { success: false, errors: ['Spec workflow not initialized'] };
      }

      // Check if requirements phase is completed
      if (config.phases[0]!.status !== 'completed') {
        return { success: false, errors: ['Requirements phase must be completed first'] };
      }

      // Read requirements for context
      const requirementsContent = await fs.readFile(config.phases[0]!.filePath, 'utf8');

      // Generate design content
      const content = await this._designGenerator.generate({
        featureName,
        requirementsContent,
        architectureDetails,
      });

      // Write file
      const designPath = config.phases[1]!.filePath;
      await fs.writeFile(designPath, content, 'utf8');

      // Update config
      config.phases[1]!.status = 'completed';
      config.currentPhase = 'tasks';
      config.phases[2]!.status = 'in_progress';
      config.updatedAt = new Date();
      await this._saveConfig(config);

      return {
        success: true,
        filePath: designPath,
      };
    } catch (error) {
      return {
        success: false,
        errors: [error instanceof Error ? error.message : 'Failed to generate design'],
      };
    }
  }

  /**
   * Generate tasks.md file with implementation steps
   */
  public async generateTasks(
    featureName: string
  ): Promise<{ success: boolean; filePath?: string; errors?: string[] }> {
    try {
      const config = await this._loadConfig(featureName);
      if (!config) {
        return { success: false, errors: ['Spec workflow not initialized'] };
      }

      // Check if design phase is completed
      if (config.phases[1]!.status !== 'completed') {
        return { success: false, errors: ['Design phase must be completed first'] };
      }

      // Read requirements and design for context
      const requirementsContent = await fs.readFile(config.phases[0]!.filePath, 'utf8');
      const designContent = await fs.readFile(config.phases[1]!.filePath, 'utf8');

      // Generate tasks content
      const content = await this._tasksGenerator.generate({
        featureName,
        requirementsContent,
        designContent,
      });

      // Write file
      const tasksPath = config.phases[2]!.filePath;
      await fs.writeFile(tasksPath, content, 'utf8');

      // Update config
      config.phases[2]!.status = 'completed';
      config.updatedAt = new Date();
      await this._saveConfig(config);

      return {
        success: true,
        filePath: tasksPath,
      };
    } catch (error) {
      return {
        success: false,
        errors: [error instanceof Error ? error.message : 'Failed to generate tasks'],
      };
    }
  }

  /**
   * Get current workflow status
   */
  public async getWorkflowStatus(featureName: string): Promise<SpecWorkflowConfig | null> {
    return await this._loadConfig(featureName);
  }

  /**
   * Validate requirements against EARS patterns
   */
  public validateEARS(content: string): {
    isValid: boolean;
    errors: string[];
    suggestions: string[];
    detectedPatterns: Array<{ type: string; line: number; text: string }>;
  } {
    return this._earsValidator.validate(content);
  }

  /**
   * Validate requirements against INCOSE quality rules
   */
  public validateINCOSE(content: string): {
    isValid: boolean;
    errors: string[];
    score: number;
    ruleViolations: Array<{ rule: string; description: string; line?: number }>;
  } {
    return this._incoseValidator.validate(content);
  }

  /**
   * List all specs in workspace
   */
  public async listSpecs(): Promise<SpecWorkflowConfig[]> {
    const specsDir = path.join(this._workspaceRoot, '.kenikool', 'specs');

    try {
      await fs.access(specsDir);
    } catch {
      return [];
    }

    const entries = await fs.readdir(specsDir, { withFileTypes: true });
    const specs: SpecWorkflowConfig[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const config = await this._loadConfig(entry.name);
        if (config) {
          specs.push(config);
        }
      }
    }

    return specs;
  }

  // Private helper methods

  private async _saveConfig(config: SpecWorkflowConfig): Promise<void> {
    const configPath = path.join(config.specPath, '.config.json');
    await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf8');
  }

  private async _loadConfig(featureName: string): Promise<SpecWorkflowConfig | null> {
    const configPath = path.join(
      this._workspaceRoot,
      '.kenikool',
      'specs',
      featureName,
      '.config.json'
    );

    try {
      const content = await fs.readFile(configPath, 'utf8');
      return JSON.parse(content);
    } catch {
      return null;
    }
  }
}
