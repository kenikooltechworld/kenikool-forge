/**
 * SpecDashboard Component Types
 * Type definitions for the spec management dashboard
 */

import { WorkflowType } from '../../../../../core/specs/types';

/**
 * Spec status types
 */
export type SpecStatus = 'draft' | 'in-progress' | 'completed' | 'failed';

/**
 * Spec filter types
 */
export type SpecFilter = 'all' | 'draft' | 'in-progress' | 'completed' | 'failed';

/**
 * Sort field types
 */
export type SpecSortField = 'name' | 'date' | 'status' | 'phase';

/**
 * Sort direction types
 */
export type SpecSortDirection = 'asc' | 'desc';

/**
 * Spec item for display
 */
export interface SpecItem {
  id: string;
  featureName: string;
  workflowType: WorkflowType;
  status: SpecStatus;
  currentPhase: string;
  createdAt: Date;
  updatedAt: Date;
  specPath: string;
  progress?: {
    completed: number;
    total: number;
    percentage: number;
  };
}

/**
 * SpecDashboard component props
 */
export interface SpecDashboardProps {
  onCreateSpec?: () => void;
  onOpenSpec?: (specId: string) => void;
  onExecuteSpec?: (specId: string) => void;
  onClose?: () => void;
}

/**
 * DashboardHeader component props
 */
export interface DashboardHeaderProps {
  onCreateSpec: () => void;
  filter: SpecFilter;
  onFilterChange: (filter: SpecFilter) => void;
  sortField: SpecSortField;
  sortDirection: SpecSortDirection;
  onSortChange: (field: SpecSortField, direction: SpecSortDirection) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

/**
 * SpecList component props
 */
export interface SpecListProps {
  specs: SpecItem[];
  loading: boolean;
  onOpen: (specId: string) => void;
  onExecute: (specId: string) => void;
  onDelete: (specId: string) => void;
  onDuplicate: (specId: string) => void;
}

/**
 * SpecCard component props
 */
export interface SpecCardProps {
  spec: SpecItem;
  onOpen: (specId: string) => void;
  onExecute: (specId: string) => void;
  onDelete: (specId: string) => void;
  onDuplicate: (specId: string) => void;
}

/**
 * FilterBar component props
 */
export interface FilterBarProps {
  filter: SpecFilter;
  onFilterChange: (filter: SpecFilter) => void;
  counts: Record<SpecFilter, number>;
}

/**
 * SortControls component props
 */
export interface SortControlsProps {
  sortField: SpecSortField;
  sortDirection: SpecSortDirection;
  onSortChange: (field: SpecSortField, direction: SpecSortDirection) => void;
}
