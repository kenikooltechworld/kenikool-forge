/**
 * SortControls Component
 * Sort controls for the spec dashboard
 */

import React from 'react';
import type { SortControlsProps, SpecSortField } from './SpecDashboard.types';

/**
 * SortControls - Sort controls for specs
 */
export const SortControls: React.FC<SortControlsProps> = ({
  sortField,
  sortDirection,
  onSortChange,
}) => {
  const sortOptions: Array<{ value: SpecSortField; label: string }> = [
    { value: 'name', label: 'Name' },
    { value: 'date', label: 'Date' },
    { value: 'status', label: 'Status' },
    { value: 'phase', label: 'Phase' },
  ];

  const handleFieldChange = (field: SpecSortField) => {
    // If clicking the same field, toggle direction
    if (field === sortField) {
      onSortChange(field, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New field, default to descending
      onSortChange(field, 'desc');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-vscode-fg-muted">Sort by:</span>
      <div className="flex items-center gap-1">
        {sortOptions.map(option => (
          <button
            key={option.value}
            onClick={() => handleFieldChange(option.value)}
            className={`
              inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm transition-colors
              ${
                sortField === option.value
                  ? 'bg-vscode-button-bg text-vscode-button-fg'
                  : 'text-vscode-fg-muted hover:text-vscode-fg hover:bg-vscode-button-hover-bg'
              }
            `}
          >
            <span>{option.label}</span>
            {sortField === option.value && (
              <svg
                className={`w-3 h-3 transition-transform ${sortDirection === 'asc' ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
