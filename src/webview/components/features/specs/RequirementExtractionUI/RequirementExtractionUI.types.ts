/**
 * RequirementExtractionUI Component Types
 * Type definitions for requirement extraction display
 */

export interface ExtractedRequirement {
  id: string;
  title: string;
  description: string;
  source: 'comment' | 'commit' | 'test';
  priority: 'high' | 'medium' | 'low';
}

export interface RequirementExtractionUIProps {
  specId: string;
  isLoading?: boolean;
  requirements?: ExtractedRequirement[];
  onExtract: (specId: string) => void;
  onClose: () => void;
}
