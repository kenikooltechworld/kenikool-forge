/**
 * ImpactAnalysisUI Component Types
 */

export interface ImpactAnalysisUIProps {
  specId: string;
  documentType: 'requirements' | 'design' | 'tasks';
  impact: ImpactAnalysis;
  onClose?: () => void;
  onApplyUpdates?: () => void;
}

export interface ImpactAnalysis {
  changedDocument: string;
  affectedDocuments: string[];
  affectedComponents: AffectedComponent[];
  severity: 'low' | 'medium' | 'high';
  summary: string;
}

export interface AffectedComponent {
  name: string;
  type: 'requirement' | 'design-element' | 'task';
  reason: string;
  suggestedUpdate?: string;
}

export interface UpdateSuggestion {
  document: string;
  section: string;
  currentContent: string;
  suggestedContent: string;
  rationale: string;
  priority: 'low' | 'medium' | 'high';
}
