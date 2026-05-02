/**
 * SpecList Component
 * List of spec cards with actions
 */

import React from 'react';
import { SpecCard } from './SpecCard';
import type { SpecListProps } from './SpecDashboard.types';

/**
 * SpecList - List of spec cards
 */
export const SpecList: React.FC<SpecListProps> = ({
  specs,
  loading,
  onOpen,
  onExecute,
  onDelete,
  onDuplicate,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-kf-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-vscode-fg-muted">Loading specs...</p>
        </div>
      </div>
    );
  }

  if (specs.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <svg
            className="w-12 h-12 text-vscode-fg-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-sm text-vscode-fg-muted">No specs match your filters</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
      {specs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          onOpen={onOpen}
          onExecute={onExecute}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
        />
      ))}
    </div>
  );
};
