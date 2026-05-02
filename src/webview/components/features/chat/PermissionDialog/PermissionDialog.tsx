/**
 * Permission Dialog Component
 * Displays permission requests from the AI and allows users to approve/deny actions
 */

import { PermissionRequest } from '@/shared/types';
import React, { useState } from 'react';

interface PermissionDialogProps {
  request: PermissionRequest | null;
  onResponse: (approved: boolean, selectedAlternative?: string, feedback?: string) => void;
  onClose: () => void;
}

export const PermissionDialog: React.FC<PermissionDialogProps> = ({
  request,
  onResponse,
  onClose,
}) => {
  const [selectedOption, setSelectedOption] = useState<string>('approve');
  const [userFeedback, setUserFeedback] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);

  if (!request) return null;

  const handleSubmit = () => {
    const approved = selectedOption === 'approve';
    const alternative = selectedOption.startsWith('alternative-')
      ? request.alternatives[parseInt(selectedOption.split('-')[1])]
      : undefined;

    onResponse(approved, alternative, userFeedback || undefined);
    onClose();
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
              <svg
                className="w-4 h-4 text-blue-600 dark:text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Permission Required
            </h3>
          </div>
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

        <div className="p-6 space-y-4">
          {/* Action Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <h4 className="font-semibold text-gray-900 dark:text-white">
                {request.action.title}
              </h4>
              <span
                className={`px-2 py-1 text-xs font-medium rounded-full border ${getImpactColor(request.action.estimatedImpact)}`}
              >
                {request.action.estimatedImpact} impact
              </span>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400">{request.action.description}</p>
          </div>

          {/* Context */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Context</div>
            <div className="text-sm text-gray-800 dark:text-gray-200">{request.context}</div>
          </div>

          {/* Reasoning */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-900 dark:text-white">
              Why this action?
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{request.reasoning}</div>
          </div>

          {/* Recommendation */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
            <div className="text-xs font-medium text-blue-800 dark:text-blue-200 mb-1">
              Recommendation
            </div>
            <div className="text-sm text-blue-700 dark:text-blue-300">{request.recommendation}</div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <div className="text-sm font-medium text-gray-900 dark:text-white">
              Choose an option:
            </div>

            <div className="space-y-2">
              {/* Approve Option */}
              <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name="permission"
                  value="approve"
                  checked={selectedOption === 'approve'}
                  onChange={e => setSelectedOption(e.target.value)}
                  className="text-green-600 focus:ring-green-500"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    [OK] Proceed with this action
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Allow the AI to perform this action as described
                  </div>
                </div>
              </label>

              {/* Alternative Options */}
              {request.alternatives.map((alternative, index) => (
                <label
                  key={index}
                  className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <input
                    type="radio"
                    name="permission"
                    value={`alternative-${index}`}
                    checked={selectedOption === `alternative-${index}`}
                    onChange={e => setSelectedOption(e.target.value)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      🔄 {alternative}
                    </div>
                  </div>
                </label>
              ))}

              {/* Deny Option */}
              <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name="permission"
                  value="deny"
                  checked={selectedOption === 'deny'}
                  onChange={e => setSelectedOption(e.target.value)}
                  className="text-red-600 focus:ring-red-500"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    [X] Don't perform this action
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Cancel this action and continue without it
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Feedback Section */}
          <div className="space-y-2">
            <button
              onClick={() => setShowFeedback(!showFeedback)}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1"
            >
              <svg
                className={`w-4 h-4 transition-transform ${showFeedback ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
              Add feedback (optional)
            </button>

            {showFeedback && (
              <textarea
                value={userFeedback}
                onChange={e => setUserFeedback(e.target.value)}
                placeholder="Help the AI learn by explaining your decision..."
                className="w-full p-3 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
              />
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Submit Decision
          </button>
        </div>
      </div>
    </div>
  );
};
