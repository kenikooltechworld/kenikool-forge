/**
 * FeatureNameInput Component
 * Input field for feature name with validation
 */

import React, { useState } from 'react';
import type { FeatureNameInputProps } from './SpecWizard.types';

/**
 * Feature name suggestions based on common patterns
 */
const FEATURE_SUGGESTIONS = [
  'user-authentication',
  'payment-processing',
  'data-export',
  'notification-system',
  'search-functionality',
  'admin-dashboard',
];

/**
 * FeatureNameInput - Input for feature name with validation
 *
 * Requirements: FR4.1 - Accept feature name from user, validate format
 */
export const FeatureNameInput: React.FC<FeatureNameInputProps> = ({
  value,
  onChange,
  onNext,
  onBack,
  error,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);

  /**
   * Handle input change
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    onChange(newValue);
  };

  /**
   * Handle suggestion click
   */
  const handleSuggestionClick = (suggestion: string) => {
    onChange(suggestion);
    setShowSuggestions(false);
  };

  /**
   * Handle key press
   */
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onNext();
    }
  };

  /**
   * Convert to kebab-case as user types
   */
  const formatAsKebabCase = (text: string): string => {
    return text
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-vscode-fg mb-2">Name Your Feature</h2>
        <p className="text-sm text-vscode-fg-muted">
          Choose a descriptive name for your feature in kebab-case format
        </p>
      </div>

      {/* Input Field */}
      <div className="mb-6">
        <label htmlFor="feature-name" className="block text-sm font-medium text-vscode-fg mb-2">
          Feature Name
        </label>
        <input
          id="feature-name"
          type="text"
          value={value}
          onChange={handleChange}
          onKeyPress={handleKeyPress}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder="e.g., user-authentication"
          className={`
            w-full px-4 py-3 rounded-md
            bg-vscode-input-bg text-vscode-input-fg
            border-2 ${error ? 'border-red-500' : 'border-vscode-input-border'}
            focus:outline-none focus:border-kf-primary
            placeholder-vscode-input-placeholder
            transition-colors
          `}
          autoFocus
        />
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

        {/* Format Helper */}
        <div className="mt-2 flex items-center gap-2 text-xs text-vscode-fg-muted">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>Use lowercase letters, numbers, and hyphens only</span>
        </div>
      </div>

      {/* Suggestions */}
      {showSuggestions && (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-vscode-fg mb-3">Suggestions</h3>
          <div className="grid grid-cols-2 gap-2">
            {FEATURE_SUGGESTIONS.map(suggestion => (
              <button
                key={suggestion}
                onClick={() => handleSuggestionClick(suggestion)}
                className="
                  px-3 py-2 text-sm text-left rounded-md
                  bg-vscode-button-bg text-vscode-button-fg
                  hover:bg-kf-primary hover:text-white
                  border border-vscode-border
                  transition-colors
                "
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Examples */}
      <div className="mb-6 p-4 bg-vscode-button-bg rounded-lg border border-vscode-border">
        <h3 className="text-sm font-medium text-vscode-fg mb-2">Examples</h3>
        <ul className="space-y-1 text-sm text-vscode-fg-muted">
          <li className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-green-400"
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
            <code className="text-vscode-fg">user-authentication</code>
          </li>
          <li className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-green-400"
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
            <code className="text-vscode-fg">payment-gateway-integration</code>
          </li>
          <li className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <code className="text-vscode-fg-muted line-through">User_Authentication</code>
            <span className="text-xs">(use hyphens, not underscores)</span>
          </li>
          <li className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <code className="text-vscode-fg-muted line-through">user authentication</code>
            <span className="text-xs">(no spaces)</span>
          </li>
        </ul>
      </div>

      {/* Preview */}
      {value && (
        <div className="mb-6 p-4 bg-vscode-button-bg rounded-lg border border-vscode-border">
          <h3 className="text-sm font-medium text-vscode-fg mb-2">Spec Path Preview</h3>
          <code className="text-sm text-kf-primary">
            .kenikool/specs/{value || 'feature-name'}/
          </code>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="
            px-4 py-2 rounded-md
            bg-vscode-button-bg text-vscode-button-fg
            hover:bg-vscode-button-hover-bg
            border border-vscode-border
            transition-colors
          "
        >
          Back
        </button>
        <button
          onClick={onNext}
          disabled={!value}
          className="
            px-6 py-2 rounded-md
            bg-kf-primary text-white
            hover:bg-kf-primary-hover
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-colors
          "
        >
          Next
        </button>
      </div>
    </div>
  );
};
