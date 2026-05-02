/**
 * SpecDashboard Component
 * Dashboard for managing and viewing all specs in the workspace
 */

import React, { useEffect, useState } from 'react';
import { AppInitializer } from '../../../../services/AppInitializer';
import { DashboardHeader } from './DashboardHeader';
import type {
  SpecDashboardProps,
  SpecFilter,
  SpecItem,
  SpecSortDirection,
  SpecSortField,
} from './SpecDashboard.types';
import { SpecList } from './SpecList';

/**
 * SpecDashboard - Main dashboard component for spec management
 *
 * Requirements: FR4.2 - Spec Dashboard
 */
export const SpecDashboard: React.FC<SpecDashboardProps> = ({
  onCreateSpec,
  onOpenSpec,
  onExecuteSpec,
  onClose,
}) => {
  const [specs, setSpecs] = useState<SpecItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<SpecFilter>('all');
  const [sortField, setSortField] = useState<SpecSortField>('date');
  const [sortDirection, setSortDirection] = useState<SpecSortDirection>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const appInitializer = AppInitializer.getInstance();

  /**
   * Load specs from backend
   */
  useEffect(() => {
    loadSpecs();

    // Listen for spec updates
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.type === 'specsList') {
        setSpecs(message.payload.specs || []);
        setLoading(false);
      } else if (message.type === 'specCreated') {
        // Reload specs when a new spec is created
        loadSpecs();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  /**
   * Load specs from backend
   */
  const loadSpecs = () => {
    setLoading(true);
    appInitializer.sendMessage({
      type: 'getSpecsList',
      payload: {},
    });
  };

  /**
   * Handle create spec
   */
  const handleCreateSpec = () => {
    if (onCreateSpec) {
      onCreateSpec();
    }
  };

  /**
   * Handle open spec
   */
  const handleOpenSpec = (specId: string) => {
    if (onOpenSpec) {
      onOpenSpec(specId);
    }
  };

  /**
   * Handle execute spec
   */
  const handleExecuteSpec = (specId: string) => {
    if (onExecuteSpec) {
      onExecuteSpec(specId);
    } else {
      // Fallback to sending message directly
      appInitializer.sendMessage({
        type: 'executeSpecTasks',
        payload: { specId },
      });
    }
  };

  /**
   * Handle delete spec
   */
  const handleDeleteSpec = (specId: string) => {
    if (confirm('Are you sure you want to delete this spec? This action cannot be undone.')) {
      appInitializer.sendMessage({
        type: 'deleteSpec',
        payload: { specId },
      });
      // Reload specs after deletion
      setTimeout(loadSpecs, 500);
    }
  };

  /**
   * Handle duplicate spec
   */
  const handleDuplicateSpec = (specId: string) => {
    appInitializer.sendMessage({
      type: 'duplicateSpec',
      payload: { specId },
    });
    // Reload specs after duplication
    setTimeout(loadSpecs, 500);
  };

  /**
   * Handle sort change
   */
  const handleSortChange = (field: SpecSortField, direction: SpecSortDirection) => {
    setSortField(field);
    setSortDirection(direction);
  };

  /**
   * Filter specs based on current filter
   */
  const filteredSpecs = specs.filter(spec => {
    // Apply status filter
    if (filter !== 'all' && spec.status !== filter) {
      return false;
    }

    // Apply search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        spec.featureName.toLowerCase().includes(query) ||
        spec.workflowType.toLowerCase().includes(query) ||
        spec.currentPhase.toLowerCase().includes(query)
      );
    }

    return true;
  });

  /**
   * Sort specs based on current sort settings
   */
  const sortedSpecs = [...filteredSpecs].sort((a, b) => {
    let comparison = 0;

    switch (sortField) {
      case 'name':
        comparison = a.featureName.localeCompare(b.featureName);
        break;
      case 'date':
        comparison = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        break;
      case 'status':
        comparison = a.status.localeCompare(b.status);
        break;
      case 'phase':
        comparison = a.currentPhase.localeCompare(b.currentPhase);
        break;
    }

    return sortDirection === 'asc' ? comparison : -comparison;
  });

  return (
    <div className="flex flex-col h-full bg-vscode-bg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-vscode-border">
        <div>
          <h1 className="text-xl font-semibold text-vscode-fg">Spec Dashboard</h1>
          <p className="text-sm text-vscode-fg-muted mt-1">
            Manage and execute your specification documents
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-vscode-fg-muted hover:text-vscode-fg transition-colors"
          >
            Close
          </button>
        )}
      </div>

      {/* Dashboard Header with filters and controls */}
      <DashboardHeader
        onCreateSpec={handleCreateSpec}
        filter={filter}
        onFilterChange={setFilter}
        sortField={sortField}
        sortDirection={sortDirection}
        onSortChange={handleSortChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Spec List */}
      <div className="flex-1 overflow-y-auto">
        <SpecList
          specs={sortedSpecs}
          loading={loading}
          onOpen={handleOpenSpec}
          onExecute={handleExecuteSpec}
          onDelete={handleDeleteSpec}
          onDuplicate={handleDuplicateSpec}
        />
      </div>

      {/* Empty state */}
      {!loading && specs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 px-6">
          <div className="w-16 h-16 rounded-full bg-vscode-button-bg flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-vscode-fg-muted"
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
          </div>
          <h2 className="text-lg font-semibold text-vscode-fg mb-2">No Specs Found</h2>
          <p className="text-sm text-vscode-fg-muted text-center max-w-md mb-4">
            Get started by creating your first specification document. Specs help you organize and
            execute development workflows systematically.
          </p>
          <button
            onClick={handleCreateSpec}
            className="px-4 py-2 bg-kf-primary hover:bg-kf-primary-hover text-white rounded-md transition-colors"
          >
            Create Your First Spec
          </button>
        </div>
      )}
    </div>
  );
};
