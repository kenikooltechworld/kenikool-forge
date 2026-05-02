/**
 * FilterBar Component
 * Filter controls for the spec dashboard
 */

import React from 'react';
import type { FilterBarProps, SpecFilter } from './SpecDashboard.types';

/**
 * FilterBar - Filter controls for specs
 */
export const FilterBar: React.FC<FilterBarProps> = ({ filter, onFilterChange, counts }) => {
  const filters: Array<{ value: SpecFilter; label: string; icon: string }> = [
    { value: 'all', label: 'All', icon: '📋' },
    { value: 'draft', label: 'Draft', icon: '📝' },
    { value: 'in-progress', label: 'In Progress', icon: '⚙️' },
    { value: 'completed', label: 'Completed', icon: '[OK]' },
    { value: 'failed', label: 'Failed', icon: '[X]' },
  ];

  return (
    <div className="flex items-center gap-2">
      {filters.map(f => (
        <button
          key={f.value}
          onClick={() => onFilterChange(f.value)}
          className={`
            inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors
            ${
              filter === f.value
                ? 'bg-kf-primary text-white'
                : 'bg-vscode-button-bg text-vscode-button-fg hover:bg-vscode-button-hover-bg'
            }
          `}
        >
          <span>{f.icon}</span>
          <span>{f.label}</span>
          {counts[f.value] > 0 && (
            <span
              className={`
              inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium
              ${filter === f.value ? 'bg-white/20' : 'bg-vscode-badge-bg text-vscode-badge-fg'}
            `}
            >
              {counts[f.value]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};
