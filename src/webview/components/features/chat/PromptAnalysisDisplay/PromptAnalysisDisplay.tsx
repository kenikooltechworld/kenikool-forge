/**
 * Prompt Analysis Display Component
 * Shows intelligent analysis results to help users understand how their prompts are interpreted
 */

import { PromptAnalysis, PromptCategory, PromptComplexity } from '@/shared/types';
import React from 'react';

interface PromptAnalysisDisplayProps {
  analysis: PromptAnalysis;
  isVisible: boolean;
  onClose: () => void;
}

export const PromptAnalysisDisplay: React.FC<PromptAnalysisDisplayProps> = ({
  analysis,
  isVisible,
  onClose,
}) => {
  if (!isVisible) return null;

  const getCategoryColor = (category: PromptCategory): string => {
    const colors = {
      [PromptCategory.QUESTION]: 'bg-blue-100 text-blue-800 border-blue-200',
      [PromptCategory.PLANNING]: 'bg-purple-100 text-purple-800 border-purple-200',
      [PromptCategory.INSTRUCTION]: 'bg-green-100 text-green-800 border-green-200',
      [PromptCategory.DEBUGGING]: 'bg-red-100 text-red-800 border-red-200',
      [PromptCategory.REVIEW]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      [PromptCategory.EXPLANATION]: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      [PromptCategory.COMPARISON]: 'bg-teal-100 text-teal-800 border-teal-200',
      [PromptCategory.EXPLORATION]: 'bg-orange-100 text-orange-800 border-orange-200',
      [PromptCategory.CORRECTION]: 'bg-pink-100 text-pink-800 border-pink-200',
      [PromptCategory.CONTINUATION]: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[category] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getComplexityColor = (complexity: PromptComplexity): string => {
    const colors = {
      [PromptComplexity.SIMPLE]: 'text-green-600',
      [PromptComplexity.MEDIUM]: 'text-yellow-600',
      [PromptComplexity.COMPLEX]: 'text-red-600',
    };
    return colors[complexity];
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            [THINKING] Prompt Analysis
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Category and Intent */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Category:
              </span>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium border ${getCategoryColor(analysis.category)}`}
              >
                {analysis.category.charAt(0).toUpperCase() + analysis.category.slice(1)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Intent:</span>
              <span className="text-sm text-gray-800 dark:text-gray-200">{analysis.intent}</span>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Complexity
              </div>
              <div className={`text-lg font-semibold ${getComplexityColor(analysis.complexity)}`}>
                {analysis.complexity.charAt(0).toUpperCase() + analysis.complexity.slice(1)}
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Confidence
              </div>
              <div className={`text-lg font-semibold ${getConfidenceColor(analysis.confidence)}`}>
                {(analysis.confidence * 100).toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Context Information */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
              Context Detected
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${analysis.context.hasCodeContext ? 'bg-green-500' : 'bg-gray-300'}`}
                />
                <span className="text-gray-700 dark:text-gray-300">Code Context</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${analysis.context.hasFileContext ? 'bg-green-500' : 'bg-gray-300'}`}
                />
                <span className="text-gray-700 dark:text-gray-300">File Context</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${analysis.context.hasErrorContext ? 'bg-green-500' : 'bg-gray-300'}`}
                />
                <span className="text-gray-700 dark:text-gray-300">Error Context</span>
              </div>
              {analysis.context.workspaceType && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-gray-700 dark:text-gray-300">
                    {analysis.context.workspaceType} Project
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Keywords */}
          {analysis.keywords.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Key Terms</h4>
              <div className="flex flex-wrap gap-2">
                {analysis.keywords.slice(0, 10).map((keyword, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded-md"
                  >
                    {keyword}
                  </span>
                ))}
                {analysis.keywords.length > 10 && (
                  <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded-md">
                    +{analysis.keywords.length - 10} more
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Recommendations */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
              AI Recommendations
            </h4>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-blue-800 dark:text-blue-200">
                  Suggested Model:
                </span>
                <span className="text-blue-700 dark:text-blue-300">{analysis.suggestedModel}</span>
              </div>
              {analysis.suggestedTools.length > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-blue-800 dark:text-blue-200">
                    Suggested Tools:
                  </span>
                  <span className="text-blue-700 dark:text-blue-300">
                    {analysis.suggestedTools.join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Help Text */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="text-xs text-gray-600 dark:text-gray-400">
              💡 This analysis helps Kenikool Forge understand your request and provide better
              responses. The AI learns from your corrections to improve future analysis accuracy.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
