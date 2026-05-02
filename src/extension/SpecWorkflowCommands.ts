/**
 * SpecWorkflowCommands - Handles all spec workflow command implementations
 * Extracted from ExtensionManager for better code organization
 */

import * as vscode from 'vscode';
import type { SpecWorkflow, SpecWorkflowConfig } from '../core/SpecWorkflow';

export class SpecWorkflowCommands {
  private _specWorkflow: SpecWorkflow;
  private _webviewViewProvider?: any; // Will be set by ExtensionManager

  constructor(specWorkflow: SpecWorkflow) {
    this._specWorkflow = specWorkflow;
  }

  /**
   * Set webview view provider for UI integration
   */
  public setWebviewViewProvider(provider: any): void {
    this._webviewViewProvider = provider;
  }

  /**
   * Handle create spec command - Opens the spec wizard in webview
   */
  public async handleCreateSpec(): Promise<void> {
    try {
      // Open the spec wizard in the webview
      if (this._webviewViewProvider) {
        await this._webviewViewProvider.postMessage({
          type: 'openSpecWizard',
          payload: {},
        });

        // Focus the chat view to show the spec wizard
        await vscode.commands.executeCommand('kenikool-forge.chatView.focus');
      } else {
        // Fallback to old behavior if webview not available
        await this._handleCreateSpecFallback();
      }
    } catch (error) {
      console.error('Failed to open spec wizard:', error);
      void vscode.window.showErrorMessage(
        `Failed to open spec wizard: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Fallback create spec handler (old behavior)
   */
  private async _handleCreateSpecFallback(): Promise<void> {
    try {
      const featureName = await vscode.window.showInputBox({
        prompt: 'Enter feature name (kebab-case)',
        placeHolder: 'e.g., user-authentication',
        validateInput: value => {
          if (!value) {
            return 'Feature name is required';
          }
          if (!/^[a-z0-9-]+$/.test(value)) {
            return 'Feature name must be in kebab-case (lowercase letters, numbers, and hyphens only)';
          }
          return null;
        },
      });

      if (!featureName) {
        return;
      }

      const config = await this._specWorkflow.initializeSpec(featureName);

      void vscode.window.showInformationMessage(
        `Spec initialized for ${featureName}. Use "Generate Requirements" to start.`
      );

      // Open the spec directory
      const specUri = vscode.Uri.file(config.specPath);
      await vscode.commands.executeCommand('revealInExplorer', specUri);
    } catch (error) {
      console.error('Failed to create spec:', error);
      void vscode.window.showErrorMessage(
        `Failed to create spec: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Handle generate requirements command
   */
  public async handleGenerateRequirements(): Promise<void> {
    try {
      // Get feature name
      const specs = await this._specWorkflow.listSpecs();
      if (specs.length === 0) {
        void vscode.window.showWarningMessage(
          'No specs found. Create a spec first using "Create New Spec".'
        );
        return;
      }

      const selectedSpec = await vscode.window.showQuickPick(
        specs.map((spec: SpecWorkflowConfig) => ({
          label: spec.featureName,
          description: `Phase: ${spec.currentPhase}`,
          spec,
        })),
        {
          placeHolder: 'Select a spec to generate requirements for',
        }
      );

      if (!selectedSpec) {
        return;
      }

      // Get user stories
      const userStoriesInput = await vscode.window.showInputBox({
        prompt: 'Enter user stories (comma-separated)',
        placeHolder: 'e.g., As a user I want to login, As a user I want to register',
      });

      const userStories = userStoriesInput ? userStoriesInput.split(',').map(s => s.trim()) : [];

      // Get acceptance criteria
      const acceptanceCriteriaInput = await vscode.window.showInputBox({
        prompt: 'Enter acceptance criteria (comma-separated)',
        placeHolder: 'e.g., User can login with email, User receives confirmation email',
      });

      const acceptanceCriteria = acceptanceCriteriaInput
        ? acceptanceCriteriaInput.split(',').map(s => s.trim())
        : [];

      // Generate requirements
      const result = await this._specWorkflow.generateRequirements(
        selectedSpec.spec.featureName,
        userStories,
        acceptanceCriteria
      );

      if (result.success && result.filePath) {
        void vscode.window.showInformationMessage(
          `Requirements generated successfully at ${result.filePath}`
        );

        // Open the requirements file
        const doc = await vscode.workspace.openTextDocument(result.filePath);
        await vscode.window.showTextDocument(doc);

        // Show validation warnings if any
        if (result.errors && result.errors.length > 0) {
          void vscode.window.showWarningMessage(
            `Requirements generated with ${result.errors.length} validation warnings. Check the file for details.`
          );
        }
      } else {
        void vscode.window.showErrorMessage(
          `Failed to generate requirements: ${result.errors?.join(', ') || 'Unknown error'}`
        );
      }
    } catch (error) {
      console.error('Failed to generate requirements:', error);
      void vscode.window.showErrorMessage(
        `Failed to generate requirements: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Handle generate design command
   */
  public async handleGenerateDesign(): Promise<void> {
    try {
      // Get feature name
      const specs = await this._specWorkflow.listSpecs();
      if (specs.length === 0) {
        void vscode.window.showWarningMessage(
          'No specs found. Create a spec first using "Create New Spec".'
        );
        return;
      }

      const selectedSpec = await vscode.window.showQuickPick(
        specs.map((spec: SpecWorkflowConfig) => ({
          label: spec.featureName,
          description: `Phase: ${spec.currentPhase}`,
          spec,
        })),
        {
          placeHolder: 'Select a spec to generate design for',
        }
      );

      if (!selectedSpec) {
        return;
      }

      // Get architecture details
      const componentsInput = await vscode.window.showInputBox({
        prompt: 'Enter component names (comma-separated)',
        placeHolder: 'e.g., AuthManager, UserService, LoginController',
      });

      const components = componentsInput ? componentsInput.split(',').map(s => s.trim()) : [];

      const dataModelsInput = await vscode.window.showInputBox({
        prompt: 'Enter data model names (comma-separated)',
        placeHolder: 'e.g., User, Session, Token',
      });

      const dataModels = dataModelsInput ? dataModelsInput.split(',').map(s => s.trim()) : [];

      const interfacesInput = await vscode.window.showInputBox({
        prompt: 'Enter interface names (comma-separated)',
        placeHolder: 'e.g., IAuthService, IUserRepository',
      });

      const interfaces = interfacesInput ? interfacesInput.split(',').map(s => s.trim()) : [];

      const patternsInput = await vscode.window.showInputBox({
        prompt: 'Enter design patterns (comma-separated)',
        placeHolder: 'e.g., Singleton, Observer, Factory',
      });

      const patterns = patternsInput ? patternsInput.split(',').map(s => s.trim()) : [];

      // Generate design
      const result = await this._specWorkflow.generateDesign(selectedSpec.spec.featureName, {
        components,
        dataModels,
        interfaces,
        patterns,
      });

      if (result.success && result.filePath) {
        void vscode.window.showInformationMessage(
          `Design generated successfully at ${result.filePath}`
        );

        // Open the design file
        const doc = await vscode.workspace.openTextDocument(result.filePath);
        await vscode.window.showTextDocument(doc);
      } else {
        void vscode.window.showErrorMessage(
          `Failed to generate design: ${result.errors?.join(', ') || 'Unknown error'}`
        );
      }
    } catch (error) {
      console.error('Failed to generate design:', error);
      void vscode.window.showErrorMessage(
        `Failed to generate design: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Handle generate tasks command
   */
  public async handleGenerateTasks(): Promise<void> {
    try {
      // Get feature name
      const specs = await this._specWorkflow.listSpecs();
      if (specs.length === 0) {
        void vscode.window.showWarningMessage(
          'No specs found. Create a spec first using "Create New Spec".'
        );
        return;
      }

      const selectedSpec = await vscode.window.showQuickPick(
        specs.map((spec: SpecWorkflowConfig) => ({
          label: spec.featureName,
          description: `Phase: ${spec.currentPhase}`,
          spec,
        })),
        {
          placeHolder: 'Select a spec to generate tasks for',
        }
      );

      if (!selectedSpec) {
        return;
      }

      // Generate tasks
      const result = await this._specWorkflow.generateTasks(selectedSpec.spec.featureName);

      if (result.success && result.filePath) {
        void vscode.window.showInformationMessage(
          `Tasks generated successfully at ${result.filePath}`
        );

        // Open the tasks file
        const doc = await vscode.workspace.openTextDocument(result.filePath);
        await vscode.window.showTextDocument(doc);
      } else {
        void vscode.window.showErrorMessage(
          `Failed to generate tasks: ${result.errors?.join(', ') || 'Unknown error'}`
        );
      }
    } catch (error) {
      console.error('Failed to generate tasks:', error);
      void vscode.window.showErrorMessage(
        `Failed to generate tasks: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Handle list specs command
   */
  public async handleListSpecs(): Promise<void> {
    try {
      const specs = await this._specWorkflow.listSpecs();

      if (specs.length === 0) {
        void vscode.window.showInformationMessage('No specs found in workspace.');
        return;
      }

      const selectedSpec = await vscode.window.showQuickPick(
        specs.map((spec: SpecWorkflowConfig) => ({
          label: spec.featureName,
          description: `Phase: ${spec.currentPhase} | Created: ${new Date(spec.createdAt).toLocaleDateString()}`,
          detail: `Requirements: ${spec.phases[0]?.status || 'not_started'} | Design: ${spec.phases[1]?.status || 'not_started'} | Tasks: ${spec.phases[2]?.status || 'not_started'}`,
          spec,
        })),
        {
          placeHolder: 'Select a spec to view',
        }
      );

      if (selectedSpec) {
        // Open the spec directory
        const specUri = vscode.Uri.file(selectedSpec.spec.specPath);
        await vscode.commands.executeCommand('revealInExplorer', specUri);
      }
    } catch (error) {
      console.error('Failed to list specs:', error);
      void vscode.window.showErrorMessage(
        `Failed to list specs: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Handle validate requirements command
   */
  public async handleValidateRequirements(): Promise<void> {
    try {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        void vscode.window.showWarningMessage('No active editor. Open a requirements file first.');
        return;
      }

      const content = editor.document.getText();

      // Validate EARS
      const earsResult = this._specWorkflow.validateEARS(content);

      // Validate INCOSE
      const incoseResult = this._specWorkflow.validateINCOSE(content);

      // Show results
      const outputChannel = vscode.window.createOutputChannel(
        'Kenikool Forge - Requirements Validation'
      );
      outputChannel.clear();
      outputChannel.appendLine('=== EARS Validation ===');
      outputChannel.appendLine(`Status: ${earsResult.isValid ? 'PASS' : 'FAIL'}`);
      outputChannel.appendLine(`Detected Patterns: ${earsResult.detectedPatterns.length}`);

      if (earsResult.errors.length > 0) {
        outputChannel.appendLine('\nErrors:');
        earsResult.errors.forEach((error: string) => outputChannel.appendLine(`  - ${error}`));
      }

      if (earsResult.suggestions.length > 0) {
        outputChannel.appendLine('\nSuggestions:');
        earsResult.suggestions.forEach((suggestion: string) =>
          outputChannel.appendLine(`  - ${suggestion}`)
        );
      }

      outputChannel.appendLine('\n=== INCOSE Validation ===');
      outputChannel.appendLine(`Status: ${incoseResult.isValid ? 'PASS' : 'FAIL'}`);
      outputChannel.appendLine(`Quality Score: ${incoseResult.score}/100`);
      outputChannel.appendLine(`Rule Violations: ${incoseResult.ruleViolations.length}`);

      if (incoseResult.ruleViolations.length > 0) {
        outputChannel.appendLine('\nViolations:');
        incoseResult.ruleViolations
          .slice(0, 20)
          .forEach((violation: { rule: string; description: string; line?: number }) => {
            outputChannel.appendLine(`  - ${violation.rule}: ${violation.description}`);
            if (violation.line) {
              outputChannel.appendLine(`    Line ${violation.line}`);
            }
          });

        if (incoseResult.ruleViolations.length > 20) {
          outputChannel.appendLine(
            `  ... and ${incoseResult.ruleViolations.length - 20} more violations`
          );
        }
      }

      outputChannel.show();

      const overallStatus = earsResult.isValid && incoseResult.isValid ? 'PASS' : 'FAIL';
      void vscode.window.showInformationMessage(
        `Validation ${overallStatus}: EARS ${earsResult.isValid ? 'PASS' : 'FAIL'}, INCOSE ${incoseResult.score}/100. Check output for details.`
      );
    } catch (error) {
      console.error('Failed to validate requirements:', error);
      void vscode.window.showErrorMessage(
        `Failed to validate requirements: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
