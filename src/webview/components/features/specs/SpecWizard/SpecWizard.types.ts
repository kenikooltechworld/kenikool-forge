/**
 * SpecWizard Component Types
 * Type definitions for the spec creation wizard
 */

import { WorkflowType } from '../../../../../core/specs/types';

/**
 * Wizard step types
 */
export type WizardStep = 'workflow-selection' | 'feature-name' | 'generation' | 'complete';

/**
 * Workflow option for selection
 */
export interface WorkflowOption {
  type: WorkflowType;
  title: string;
  description: string;
  icon: string;
  recommended?: boolean;
}

/**
 * Generation status
 */
export interface GenerationStatus {
  phase: 'requirements' | 'design' | 'tasks' | 'complete';
  progress: number;
  message: string;
  error?: string;
}

/**
 * SpecWizard component props
 */
export interface SpecWizardProps {
  onComplete?: (specId: string) => void;
  onCancel?: () => void;
  initialWorkflowType?: WorkflowType;
}

/**
 * WorkflowTypeSelector component props
 */
export interface WorkflowTypeSelectorProps {
  onSelect: (workflowType: WorkflowType) => void;
  selectedType?: WorkflowType;
}

/**
 * FeatureNameInput component props
 */
export interface FeatureNameInputProps {
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
  onBack: () => void;
  error?: string;
}

/**
 * SpecGeneration component props
 */
export interface SpecGenerationProps {
  workflowType: WorkflowType;
  featureName: string;
  onComplete: (specId: string) => void;
  onError: (error: string) => void;
}
