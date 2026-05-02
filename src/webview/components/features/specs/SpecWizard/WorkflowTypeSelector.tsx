/**
 * WorkflowTypeSelector Component
 * Displays workflow type options for user selection
 */

import React from 'react';
import { WorkflowType } from '../../../../../core/specs/types';
import type { WorkflowOption, WorkflowTypeSelectorProps } from './SpecWizard.types';

/**
 * Workflow type options
 */
const WORKFLOW_OPTIONS: WorkflowOption[] = [
  {
    type: WorkflowType.REQUIREMENTS_FIRST,
    title: 'Requirements First',
    description:
      'Start with requirements, then generate design and tasks. Best for new features with clear business needs.',
    icon: '📋',
    recommended: true,
  },
  {
    type: WorkflowType.DESIGN_FIRST,
    title: 'Design First',
    description:
      'Start with technical design, then derive requirements and tasks. Best when you have a clear technical vision.',
    icon: '🎨',
  },
  {
    type: WorkflowType.BUGFIX,
    title: 'Bugfix',
    description:
      'Fix existing bugs using bug condition methodology. Includes exploration tests and preservation checking.',
    icon: '🐛',
  },
];

/**
 * WorkflowTypeSelector - Displays workflow type options
 *
 * Requirements: FR4.1 - Display workflow type selection UI
 */
export const WorkflowTypeSelector: React.FC<WorkflowTypeSelectorProps> = ({
  onSelect,
  selectedType,
}) => {
  return (
    <div className="space-y-4">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-vscode-fg mb-2">Choose Your Workflow</h2>
        <p className="text-sm text-vscode-fg-muted">
          Select the workflow type that best matches your development approach
        </p>
      </div>

      <div className="grid gap-4">
        {WORKFLOW_OPTIONS.map(option => (
          <button
            key={option.type}
            onClick={() => onSelect(option.type)}
            className={`
              relative p-6 rounded-lg border-2 text-left transition-all
              ${
                selectedType === option.type
                  ? 'border-kf-primary bg-kf-primary/10'
                  : 'border-vscode-border bg-vscode-button-bg hover:border-kf-primary/50'
              }
            `}
          >
            {/* Recommended Badge */}
            {option.recommended && (
              <div className="absolute top-4 right-4 px-2 py-1 bg-kf-primary text-white text-xs font-medium rounded">
                Recommended
              </div>
            )}

            {/* Icon and Title */}
            <div className="flex items-start gap-4 mb-3">
              <div className="text-4xl">{option.icon}</div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-vscode-fg mb-1">{option.title}</h3>
                <p className="text-sm text-vscode-fg-muted leading-relaxed">{option.description}</p>
              </div>
            </div>

            {/* Workflow Sequence */}
            <div className="mt-4 pt-4 border-t border-vscode-border">
              <div className="flex items-center gap-2 text-xs text-vscode-fg-muted">
                <span className="font-medium">Sequence:</span>
                {option.type === WorkflowType.REQUIREMENTS_FIRST && (
                  <>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Requirements</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Design</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Tasks</span>
                  </>
                )}
                {option.type === WorkflowType.DESIGN_FIRST && (
                  <>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Design</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Requirements</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Tasks</span>
                  </>
                )}
                {option.type === WorkflowType.BUGFIX && (
                  <>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Bugfix</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Design</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-vscode-bg rounded">Tasks</span>
                  </>
                )}
              </div>
            </div>

            {/* Selection Indicator */}
            {selectedType === option.type && (
              <div className="absolute top-4 left-4 w-6 h-6 rounded-full bg-kf-primary flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-white"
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
            )}
          </button>
        ))}
      </div>

      {/* Help Text */}
      <div className="mt-6 p-4 bg-vscode-button-bg rounded-lg border border-vscode-border">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-kf-primary flex-shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <h4 className="text-sm font-medium text-vscode-fg mb-1">Need help choosing?</h4>
            <p className="text-xs text-vscode-fg-muted leading-relaxed">
              Most projects benefit from the <strong>Requirements First</strong> workflow. Use{' '}
              <strong>Design First</strong> when you have a clear technical architecture in mind.
              Choose <strong>Bugfix</strong> when fixing existing issues.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
