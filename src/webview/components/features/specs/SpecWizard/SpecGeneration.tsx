/**
 * SpecGeneration Component
 * Displays generation progress and status
 */

import React, { useEffect, useState } from 'react';
import type { GenerationStatus, SpecGenerationProps } from './SpecWizard.types';

/**
 * SpecGeneration - Shows spec generation progress
 *
 * Requirements: FR4.1 - Show generation status, display current phase
 */
export const SpecGeneration: React.FC<SpecGenerationProps> = ({
  workflowType,
  featureName,
  onComplete,
  onError,
}) => {
  const [status, setStatus] = useState<GenerationStatus>({
    phase: 'requirements',
    progress: 0,
    message: 'Initializing spec generation...',
  });

  useEffect(() => {
    // Start spec generation via IPC
    generateSpec();

    // Listen for progress updates
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;

      if (message.type === 'specGenerationProgress') {
        setStatus({
          phase: message.payload.phase,
          progress: message.payload.progress,
          message: message.payload.message,
        });
      } else if (message.type === 'specCreated') {
        setStatus({
          phase: 'complete',
          progress: 100,
          message: 'Spec generation complete!',
        });
        setTimeout(() => {
          onComplete(message.payload.specId);
        }, 500);
      } else if (message.type === 'specGenerationError') {
        onError(message.payload.error);
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  /**
   * Generate spec via IPC
   */
  const generateSpec = () => {
    try {
      // Send create spec request to extension
      if (window.vscodePostMessage) {
        window.vscodePostMessage({
          type: 'createSpecRequest',
          payload: {
            workflowType,
            featureName,
          },
        });
      } else {
        // Fallback for development/testing
        console.warn('vscodePostMessage not available, using mock generation');
        simulateGeneration();
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Generation failed');
    }
  };

  /**
   * Simulate generation (fallback for development)
   */
  const simulateGeneration = async () => {
    try {
      setStatus({
        phase: 'requirements',
        progress: 10,
        message: 'Initializing spec generation...',
      });

      await delay(1000);

      setStatus({
        phase: 'requirements',
        progress: 30,
        message: 'Analyzing codebase context...',
      });

      await delay(2000);

      setStatus({
        phase: 'requirements',
        progress: 50,
        message: 'Generating requirements document...',
      });

      await delay(2000);

      setStatus({
        phase: 'design',
        progress: 70,
        message: 'Creating design document...',
      });

      await delay(2000);

      setStatus({
        phase: 'design',
        progress: 80,
        message: 'Suggesting design patterns...',
      });

      await delay(1000);

      setStatus({
        phase: 'tasks',
        progress: 90,
        message: 'Generating implementation tasks...',
      });

      await delay(2000);

      setStatus({
        phase: 'complete',
        progress: 100,
        message: 'Spec generation complete!',
      });

      await delay(500);

      onComplete(`spec-${featureName}-${Date.now()}`);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Generation failed');
    }
  };

  /**
   * Delay helper
   */
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  /**
   * Get phase icon
   */
  const getPhaseIcon = (phase: string, isActive: boolean, isComplete: boolean) => {
    if (isComplete) {
      return (
        <svg
          className="w-6 h-6 text-green-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      );
    }

    if (isActive) {
      return (
        <div className="w-6 h-6 border-2 border-kf-primary border-t-transparent rounded-full animate-spin" />
      );
    }

    return <div className="w-6 h-6 rounded-full border-2 border-vscode-border" />;
  };

  /**
   * Get phase status
   */
  const getPhaseStatus = (phaseName: string) => {
    const phases = ['requirements', 'design', 'tasks', 'complete'];
    const currentIndex = phases.indexOf(status.phase);
    const phaseIndex = phases.indexOf(phaseName);

    return {
      isActive: phaseIndex === currentIndex,
      isComplete: phaseIndex < currentIndex,
    };
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-vscode-fg mb-2">Generating Spec</h2>
        <p className="text-sm text-vscode-fg-muted">
          Creating spec documents for <strong>{featureName}</strong>
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-vscode-fg">{status.message}</span>
          <span className="text-sm text-vscode-fg-muted">{status.progress}%</span>
        </div>
        <div className="w-full h-2 bg-vscode-button-bg rounded-full overflow-hidden">
          <div
            className="h-full bg-kf-primary transition-all duration-500 ease-out"
            style={{ width: `${status.progress}%` }}
          />
        </div>
      </div>

      {/* Phase Steps */}
      <div className="space-y-4">
        {/* Requirements Phase */}
        <div
          className={`
            p-4 rounded-lg border-2 transition-all
            ${
              getPhaseStatus('requirements').isActive
                ? 'border-kf-primary bg-kf-primary/10'
                : getPhaseStatus('requirements').isComplete
                  ? 'border-green-500/30 bg-green-500/10'
                  : 'border-vscode-border bg-vscode-button-bg'
            }
          `}
        >
          <div className="flex items-center gap-3">
            {getPhaseIcon(
              'requirements',
              getPhaseStatus('requirements').isActive,
              getPhaseStatus('requirements').isComplete
            )}
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-vscode-fg">Requirements Document</h3>
              <p className="text-xs text-vscode-fg-muted mt-1">
                Analyzing requirements and generating requirements.md
              </p>
            </div>
          </div>
        </div>

        {/* Design Phase */}
        <div
          className={`
            p-4 rounded-lg border-2 transition-all
            ${
              getPhaseStatus('design').isActive
                ? 'border-kf-primary bg-kf-primary/10'
                : getPhaseStatus('design').isComplete
                  ? 'border-green-500/30 bg-green-500/10'
                  : 'border-vscode-border bg-vscode-button-bg'
            }
          `}
        >
          <div className="flex items-center gap-3">
            {getPhaseIcon(
              'design',
              getPhaseStatus('design').isActive,
              getPhaseStatus('design').isComplete
            )}
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-vscode-fg">Design Document</h3>
              <p className="text-xs text-vscode-fg-muted mt-1">
                Creating technical design and architecture in design.md
              </p>
            </div>
          </div>
        </div>

        {/* Tasks Phase */}
        <div
          className={`
            p-4 rounded-lg border-2 transition-all
            ${
              getPhaseStatus('tasks').isActive
                ? 'border-kf-primary bg-kf-primary/10'
                : getPhaseStatus('tasks').isComplete
                  ? 'border-green-500/30 bg-green-500/10'
                  : 'border-vscode-border bg-vscode-button-bg'
            }
          `}
        >
          <div className="flex items-center gap-3">
            {getPhaseIcon(
              'tasks',
              getPhaseStatus('tasks').isActive,
              getPhaseStatus('tasks').isComplete
            )}
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-vscode-fg">Implementation Tasks</h3>
              <p className="text-xs text-vscode-fg-muted mt-1">
                Generating actionable tasks in tasks.md
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-8 p-4 bg-vscode-button-bg rounded-lg border border-vscode-border">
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
            <h4 className="text-sm font-medium text-vscode-fg mb-1">What's happening?</h4>
            <p className="text-xs text-vscode-fg-muted leading-relaxed">
              The system is analyzing your codebase, extracting patterns, and generating
              comprehensive spec documents. This process typically takes 10-30 seconds depending on
              project size.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
