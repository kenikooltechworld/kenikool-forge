/**
 * RefinementUI Component Types
 */

export interface RefinementUIProps {
  specId: string;
  documentType: 'requirements' | 'design' | 'tasks';
  currentContent: string;
  onClose?: () => void;
  onRefinementComplete?: (result: RefinementResult) => void;
}

export interface RefinementResult {
  success: boolean;
  originalContent: string;
  refinedContent: string;
  changes: string[];
  versionId: string;
  impact?: ImpactAnalysis;
  timestamp: Date;
}

export interface ImpactAnalysis {
  changedDocument: string;
  affectedDocuments: string[];
  severity: 'low' | 'medium' | 'high';
  summary: string;
}
