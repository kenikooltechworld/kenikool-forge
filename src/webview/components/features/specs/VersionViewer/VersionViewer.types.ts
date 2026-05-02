/**
 * VersionViewer Component Types
 */

export interface Version {
  id: string;
  timestamp: Date;
  changeDescription: string;
  author?: string;
  hash?: string;
}

export interface VersionViewerProps {
  specId: string;
  documentType: 'requirements' | 'design' | 'tasks';
  onClose?: () => void;
  onRollback?: (versionId: string) => void;
}

export interface VersionListItem {
  id: string;
  timestamp: string;
  description: string;
  isCurrent: boolean;
}

export interface VersionDiff {
  additions: string[];
  deletions: string[];
  modifications: string[];
  summary: string;
}
