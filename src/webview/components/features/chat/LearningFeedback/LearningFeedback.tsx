/**
 * Learning Feedback Component
 * Allows users to provide feedback and corrections to help the AI learn
 */

import { PromptAnalysis, ResponsePlan } from '@/shared/types';
import React, { useState } from 'react';

interface LearningFeedbackProps {
  eventId: string;
  analysis: PromptAnalysis;
  responsePlan: ResponsePlan;
  onCorrection: (
    correctionType: string,
    originalValue: any,
    correctedValue: any,
    feedback: string
  ) => void;
  onSatisfaction: (satisfaction: number) => void;
  isVisible: boolean;
  onClose: () => void;
}

export const LearningFeedback: React.FC<LearningFeedbackProps> = ({
  eventId,
  analysis,
  responsePlan,
  onCorrection,
  onSatisfaction,
  isVisible,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'satisfaction' | 'corrections'>('satisfaction');
  const [satisfactionRating, setSatisfactionRating] = useState<number>(0);
  const [correctionType, setCorrectionType] = useState<string>('category');
  const [correctionValue, setCorrectionValue] = useState<string>('');
  const [correctionFeedback, setCorrectionFeedback] = useState<string>('');

  if (!isVisible) return null;

  const handleSatisfactionSubmit = () => {
    if (satisfactionRating > 0) {
      onSatisfaction(satisfactionRating);
      onClose();
    }
  };

  const handleCorrectionSubmit = () => {
    if (correctionValue && correctionFeedback) {
      const originalValue = getCorrectionOriginalValue();
      onCorrection(correctionType, originalValue, correctionValue, correctionFeedback);
      onClose();
    }
  };

  const getCorrectionOriginalValue = () => {
    switch (correctionType) {
      case 'category':
        return analysis.category;
      case 'approach':
        return responsePlan.approach;
      case 'model':
        return responsePlan.model;
      case 'tools':
        return responsePlan.tools;
      default:
        return null;
    }
  };

  const getCorrectionOptions = () => {
    switch (correctionType) {
      case 'category':
        return [
          'question',
          'planning',
          'instruction',
          'debugging',
          'review',
          'explanation',
          'comparison',
          'exploration',
          'correction',
          'continuation',
        ];
      case 'approach':
        return [
          'answer-first',
          'collaborative-planning',
          'confirm-before-action',
          'explain-then-suggest',
          'request-clarification',
        ];
      case 'model':
        return ['qwen3-coder:480b-cloud', 'gpt-oss:20b-cloud', 'gpt-oss:120b-cloud'];
      default:
        return [];
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🎓 Help AI Learn</h3>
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

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('satisfaction')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'satisfaction'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Rate Response
          </button>
          <button
            onClick={() => setActiveTab('corrections')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'corrections'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Make Corrections
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'satisfaction' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  How satisfied are you with this response?
                </div>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setSatisfactionRating(rating)}
                      className={`w-10 h-10 rounded-full transition-colors ${
                        satisfactionRating >= rating
                          ? 'bg-yellow-400 text-yellow-900'
                          : 'bg-gray-200 dark:bg-gray-600 text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-500'
                      }`}
                    >
                      ⭐
                    </button>
                  ))}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {satisfactionRating === 0 && 'Click to rate'}
                  {satisfactionRating === 1 && 'Very Poor'}
                  {satisfactionRating === 2 && 'Poor'}
                  {satisfactionRating === 3 && 'Average'}
                  {satisfactionRating === 4 && 'Good'}
                  {satisfactionRating === 5 && 'Excellent'}
                </div>
              </div>

              <button
                onClick={handleSatisfactionSubmit}
                disabled={satisfactionRating === 0}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                Submit Rating
              </button>
            </div>
          )}

          {activeTab === 'corrections' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  What needs correction?
                </label>
                <select
                  value={correctionType}
                  onChange={e => {
                    setCorrectionType(e.target.value);
                    setCorrectionValue('');
                  }}
                  className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="category">Prompt Category</option>
                  <option value="approach">Response Approach</option>
                  <option value="model">Model Selection</option>
                  <option value="response">Response Quality</option>
                </select>
              </div>

              {correctionType !== 'response' && (
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Correct value
                  </label>
                  <select
                    value={correctionValue}
                    onChange={e => setCorrectionValue(e.target.value)}
                    className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select correct value...</option>
                    {getCorrectionOptions().map(option => (
                      <option key={option} value={option}>
                        {option.charAt(0).toUpperCase() + option.slice(1).replace('-', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Explain the correction
                </label>
                <textarea
                  value={correctionFeedback}
                  onChange={e => setCorrectionFeedback(e.target.value)}
                  placeholder="Help the AI understand why this correction is needed..."
                  className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <button
                onClick={handleCorrectionSubmit}
                disabled={
                  !correctionFeedback || (correctionType !== 'response' && !correctionValue)
                }
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                Submit Correction
              </button>
            </div>
          )}
        </div>

        <div className="px-6 pb-4">
          <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Your feedback helps Kenikool Forge learn and improve over time
          </div>
        </div>
      </div>
    </div>
  );
};
