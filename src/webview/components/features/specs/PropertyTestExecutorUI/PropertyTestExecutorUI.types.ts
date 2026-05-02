/**
 * PropertyTestExecutorUI Component Types
 * Type definitions for property test execution display
 */

export interface Counterexample {
  input: any;
  output: string;
  iterationFound: number;
}

export interface PropertyTestResult {
  propertyId: string;
  passed: boolean;
  iterations: number;
  counterexample?: Counterexample;
  timestamp: Date;
}

export interface CoverageStats {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  passRate: number;
  counterexamples: number;
}

export interface PropertyTestExecutorUIProps {
  specId: string;
  testFilePath?: string;
  isLoading?: boolean;
  results?: PropertyTestResult[];
  coverage?: CoverageStats;
  onExecute: (specId: string, testFilePath: string, iterations: number) => void;
  onClose: () => void;
}
