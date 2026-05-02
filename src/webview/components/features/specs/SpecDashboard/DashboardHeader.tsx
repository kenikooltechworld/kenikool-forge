/**
 * DashboardHeader Component
 * Header section with filters, search, and controls for the spec dashboard
 */

import React from 'react';
import { FilterBar } from './FilterBar';
import { SortControls } from './SortControls';
import type { DashboardHeaderProps } from './SpecDashboard.types';

/**
 * DashboardHeader - Header with filters and controls
 */
export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  onCreateSpec,
  filter,
  onFilterChange,
  sortField,
  sortDirection,
  onSortChange,
  searchQuery,
  onSearchChange,
}) => {
  return (
    <div className="px-6 py-4 border-b border-vscode-border bg-vscode-bg">
      {/* Top row: Search and Create button */}
      <div className="flex items-center gap-4 mb-4">
        {/* Search input */}
        <div className="flex-1 relative">
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-vscode-fg-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search specs by name, workflow, or phase..."
            className="w-full pl-10 pr-4 py-2 bg-vscode-input-bg text-vscode-fg border border-vscode-input-border rounded-md focus:outline-none focus:ring-2 focus:ring-kf-primary"
          />
        </div>

        {/* Create Spec button */}
        <button
          onClick={onCreateSpec}
          className="inline-flex items-center gap-2 px-4 py-2 bg-kf-primary hover:bg-kf-primary-hover text-white rounded-md transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>New Spec</span>
        </button>
      </div>

      {/* Bottom row: Filters and Sort */}
      <div className="flex items-center justify-between gap-4">
        {/* Filter bar */}
        <FilterBar
          filter={filter}
          onFilterChange={onFilterChange}
          counts={{
            all: 0, // Will be calculated from actual data
            draft: 0,
            'in-progress': 0,
            completed: 0,
            failed: 0,
          }}
        />

        {/* Sort controls */}
        <SortControls
          sortField={sortField}
          sortDirection={sortDirection}
          onSortChange={onSortChange}
        />
      </div>
    </div>
  );
};
