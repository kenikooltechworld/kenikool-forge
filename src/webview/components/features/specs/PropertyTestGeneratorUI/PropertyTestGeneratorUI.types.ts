/**
 * PropertyTestGeneratorUI Component Types
 * Type definitions for property test generation display
 */

export interface CorrectnessProperty {
  id: string;
  name: string;
  description: string;
  specification: string;
}

export interface PropertyTestGeneratorUIProps {
  specId: string;
  requirementsPath?: string;
  isLoading?: boolean;
  properties?: CorrectnessProperty[];
  testFileContent?: string;
  onGenerate: (specId: string, requirementsPath: string) => void;
  onClose: () => void;
}
