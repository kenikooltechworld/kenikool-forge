/**
 * SpecWizard Component
 * Visual wizard for creating specs with workflow type selection
 */

import React, { useState } from 'react';
import { WorkflowType } from '../../../../../core/specs/types';
import { FeatureNameInput } from './FeatureNameInput';
import { SpecGeneration } from './SpecGeneration';
import type { SpecWizardProps, WizardStep } from './SpecWizard.types';
import { WorkflowTypeSelector } from './WorkflowTypeSelector';

/**
 * SpecWizard - Multi-step wizard for spec creation
 *
 * Requirements: FR4.1 - Spec Creation Wizard
 */
export const SpecWizard: React.FC<SpecWizardProps> = ({
  onComplete,
  onCancel,
  initialWorkflowType,
}) => {
  const [step, setStep] = useState<WizardStep>('workflow-selection');
  const [workflowType, setWorkflowType] = useState<WorkflowType | undefined>(initialWorkflowType);
  const [featureName, setFeatureName] = useState<string>('');
  const [error, setError] = useState<string>('');

  /**
   * Handle workflow type selection
   */
  const handleWorkflowSelect = (type: WorkflowType) => {
    setWorkflowType(type);
    setStep('feature-name');
    setError('');
  };

  /**
   * Handle feature name submission
   */
  const handleFeatureNameNext = () => {
    // Validate feature name
    if (!featureName.trim()) {
      setError('Feature name is required');
      return;
    }

    // Validate kebab-case format
    const kebabCaseRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    if (!kebabCaseRegex.test(featureName)) {
      setError('Feature name must be in kebab-case format (e.g., user-authentication)');
      return;
    }

    setError('');
    setStep('generation');
  };

  /**
   * Handle back navigation
   */
  const handleBack = () => {
    if (step === 'feature-name') {
      setStep('workflow-selection');
    } else if (step === 'generation') {
      setStep('feature-name');
    }
    setError('');
  };

  /**
   * Handle generation complete
   */
  const handleGenerationComplete = (specId: string) => {
    setStep('complete');
    onComplete?.(specId);
  };

  /**
   * Handle generation error
   */
  const handleGenerationError = (errorMessage: string) => {
    setError(errorMessage);
  };

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    onCancel?.();
  };

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-xl font-semibold text-vscode-fg">Create New Spec</h1>
          <p className="text-sm text-vscode-fg-muted mt-1">
            {step === 'workflow-selection' && 'Choose your workflow type'}
            {step === 'feature-name' && 'Name your feature'}
            {step === 'generation' && 'Generating spec documents'}
            {step === 'complete' && 'Spec created successfully'}
          </p>
        </div>
        <button
          onClick={handleCancel}
          className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
        >
          Cancel
        </button>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-center px-6 py-4 border-b border-vscode-border">
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'workflow-selection'
                ? 'bg-kf-primary text-white'
                : 'bg-vscode-button-bg text-vscode-button-fg'
            }`}
          >
            1
          </div>
          <div className="w-12 h-0.5 bg-vscode-border" />
          <div
            className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'feature-name' || step === 'generation' || step === 'complete'
                ? 'bg-kf-primary text-white'
                : 'bg-vscode-button-bg text-vscode-button-fg'
            }`}
          >
            2
          </div>
          <div className="w-12 h-0.5 bg-vscode-border" />
          <div
            className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'generation' || step === 'complete'
                ? 'bg-kf-primary text-white'
                : 'bg-vscode-button-bg text-vscode-button-fg'
            }`}
          >
            3
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-md">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {step === 'workflow-selection' && (
          <WorkflowTypeSelector onSelect={handleWorkflowSelect} selectedType={workflowType} />
        )}

        {step === 'feature-name' && (
          <FeatureNameInput
            value={featureName}
            onChange={setFeatureName}
            onNext={handleFeatureNameNext}
            onBack={handleBack}
            error={error}
          />
        )}

        {step === 'generation' && workflowType && (
          <SpecGeneration
            workflowType={workflowType}
            featureName={featureName}
            onComplete={handleGenerationComplete}
            onError={handleGenerationError}
          />
        )}

        {step === 'complete' && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-vscode-fg mb-2">
              Spec Created Successfully!
            </h2>
            <p className="text-sm text-vscode-fg-muted text-center max-w-md">
              Your spec has been created and is ready for implementation. You can now execute tasks
              or refine the spec documents.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
