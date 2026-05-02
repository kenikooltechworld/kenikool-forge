/**
 * Context Usage Indicator component
 *
 * Implements Requirement 7: Context Usage Visualization
 * - Displays token usage as circular progress indicator
 * - Shows percentage of usable context consumed (0-100%)
 * - Uses color coding: green (0-60%), yellow (60-80%), red (80-100%)
 * - Updates in real-time as messages are added
 * - Displays both prompt count and token usage metrics
 * - Announces usage changes to screen readers
 */

import { StateManager } from '@/webview/services/StateManager';
import { AlertTriangle, MessageSquare, Zap } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ContextUsageIndicatorProps, ContextUsageInfo } from './ContextUsageIndicator.types';

const stateManager = StateManager.getInstance();
const useStore = stateManager.getStore();

export const ContextUsageIndicator: React.FC<ContextUsageIndicatorProps> = ({
  conversationId,
  className = '',
}) => {
  const { conversations } = useStore();
  const [previousUsage, setPreviousUsage] = useState<ContextUsageInfo | null>(null);

  // Get context usage for active conversation
  const contextUsage = conversationId ? conversations.contextUsage[conversationId] : null;
  const conversation = conversationId ? conversations.conversations[conversationId] : null;

  // Calculate usage if not available in store (fallback)
  const calculatedUsage: ContextUsageInfo | null = React.useMemo(() => {
    if (!conversation) return null;

    // Get model configuration from constants (should match backend)
    // This is a fallback calculation - real data should come from ConversationManager
    const getModelConfig = (modelId: string) => {
      // Default configuration matching backend MODEL_CONTEXT_CONFIGS
      const configs: Record<string, any> = {
        'qwen3-coder:480b-cloud': {
          maxPrompts: 400,
          usableContext: 222700,
        },
        'gpt-oss:120b-cloud': {
          maxPrompts: 300,
          usableContext: 108800,
        },
        'gpt-oss:20b-cloud': {
          maxPrompts: 300,
          usableContext: 108800,
        },
      };

      return (
        configs[modelId] || {
          maxPrompts: 300,
          usableContext: 100000,
        }
      );
    };

    const modelConfig = getModelConfig(conversation.model);
    const promptPercentage = (conversation.promptCount / modelConfig.maxPrompts) * 100;
    const tokenPercentage = (conversation.estimatedTokens / modelConfig.usableContext) * 100;

    const maxPercentage = Math.max(promptPercentage, tokenPercentage);
    let warningLevel: 'safe' | 'warning' | 'critical';
    if (maxPercentage >= 80) {
      warningLevel = 'critical';
    } else if (maxPercentage >= 60) {
      warningLevel = 'warning';
    } else {
      warningLevel = 'safe';
    }

    return {
      promptCount: conversation.promptCount,
      maxPrompts: modelConfig.maxPrompts,
      promptPercentage,
      estimatedTokens: conversation.estimatedTokens,
      maxTokens: modelConfig.usableContext,
      tokenPercentage,
      warningLevel,
    };
  }, [conversation]);

  const usage = contextUsage || calculatedUsage;

  // Announce usage changes to screen readers (Requirement 14.4)
  useEffect(() => {
    if (usage && previousUsage) {
      const percentageChange = Math.abs(usage.tokenPercentage - previousUsage.tokenPercentage);
      if (percentageChange >= 10) {
        // Announce significant changes
        const announcement = `Context usage: ${Math.round(usage.tokenPercentage)}% of capacity used`;
        // Create a live region announcement
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.className = 'sr-only';
        liveRegion.textContent = announcement;
        document.body.appendChild(liveRegion);

        setTimeout(() => {
          document.body.removeChild(liveRegion);
        }, 1000);
      }
    }
    setPreviousUsage(usage);
  }, [usage, previousUsage]);

  if (!usage || !conversationId) {
    return null;
  }

  // Determine colors based on warning level (Requirement 7.3, 7.4, 7.5)
  const getColorClasses = (level: 'safe' | 'warning' | 'critical') => {
    switch (level) {
      case 'safe':
        return {
          progress: 'text-green-500',
          background: 'text-green-100',
          text: 'text-green-700',
        };
      case 'warning':
        return {
          progress: 'text-yellow-500',
          background: 'text-yellow-100',
          text: 'text-yellow-700',
        };
      case 'critical':
        return {
          progress: 'text-red-500',
          background: 'text-red-100',
          text: 'text-red-700',
        };
    }
  };

  const colors = getColorClasses(usage.warningLevel);
  const maxPercentage = Math.max(usage.promptPercentage, usage.tokenPercentage);
  const circumference = 2 * Math.PI * 16; // radius = 16
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (maxPercentage / 100) * circumference;

  return (
    <div
      className={`flex items-center gap-3 px-3 py-2 ${className}`}
      role="status"
      aria-label={`Context usage: ${Math.round(maxPercentage)}% of capacity used`}
    >
      {/* Circular Progress Indicator (Requirement 7.1) */}
      <div className="relative w-8 h-8">
        <svg className="w-8 h-8 transform -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
          {/* Background circle */}
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            className={`stroke-current ${colors.background}`}
            strokeWidth="2"
          />
          {/* Progress circle */}
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            className={`stroke-current ${colors.progress}`}
            strokeWidth="2"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.3s ease-in-out',
            }}
          />
        </svg>

        {/* Warning icon for critical usage */}
        {usage.warningLevel === 'critical' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <AlertTriangle size={12} className={colors.progress} />
          </div>
        )}
      </div>

      {/* Usage Details (Requirement 7.7) */}
      <div className="flex flex-col text-xs">
        <div className={`font-medium ${colors.text}`}>{Math.round(maxPercentage)}% used</div>

        {/* Detailed metrics (Requirement 4.2: Display format "N/MAX messages") */}
        <div className="flex items-center gap-3 text-vscode opacity-70">
          <div
            className="flex items-center gap-1"
            title={`${usage.promptCount} of ${usage.maxPrompts} prompts used`}
          >
            <MessageSquare size={10} />
            <span className="font-mono">
              {usage.promptCount}/{usage.maxPrompts}
            </span>
          </div>

          <div
            className="flex items-center gap-1"
            title={`${usage.estimatedTokens.toLocaleString()} of ${usage.maxTokens.toLocaleString()} tokens used`}
          >
            <Zap size={10} />
            <span className="font-mono">{Math.round(usage.tokenPercentage)}%</span>
          </div>
        </div>
      </div>

      {/* Warning indicator for 80% usage (Requirement 4.4) */}
      {usage.promptPercentage >= 80 && (
        <div
          className="flex items-center gap-1 text-xs text-yellow-600"
          title="Approaching prompt limit"
        >
          <AlertTriangle size={12} />
          <span>Limit approaching</span>
        </div>
      )}
    </div>
  );
};
