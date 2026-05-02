/**
 * PatternSuggestionUI Component Types
 * Type definitions for design pattern suggestions display
 */

export interface PatternSuggestion {
  name: string;
  description: string;
  rationale: string;
  examples: string[];
  compatibility: string[];
}

export interface PatternSuggestionUIProps {
  specId: string;
  isLoading?: boolean;
  patterns?: PatternSuggestion[];
  onSuggest: (specId: string) => void;
  onClose: () => void;
}
