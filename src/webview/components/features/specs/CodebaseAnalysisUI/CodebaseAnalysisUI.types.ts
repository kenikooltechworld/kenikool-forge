/**
 * CodebaseAnalysisUI Component Types
 * Type definitions for codebase analysis display
 */

export interface CodePattern {
  name: string;
  count: number;
  description: string;
}

export interface TechnologyInfo {
  name: string;
  version?: string;
  category: string;
}

export interface ArchitectureInfo {
  type: string;
  layers: string[];
  description: string;
}

export interface CodebaseAnalysis {
  fileCount: number;
  architecture: ArchitectureInfo;
  technologyStack: TechnologyInfo[];
  codePatterns: CodePattern[];
  timestamp: Date;
}

export interface CodebaseAnalysisUIProps {
  specId: string;
  isLoading?: boolean;
  analysis?: CodebaseAnalysis;
  onAnalyze: (specId: string) => void;
  onClose: () => void;
}
