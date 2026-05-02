/**
 * PropertyTestResultsUI Component Types
 * Type definitions for property test results display
 */

export interface PropertyTestSummary {
  propertyId: string;
  name: string;
  passed: boolean;
  iterations: number;
  passRate: number;
}

export interface TestSummary {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  overallPassRate: number;
  totalIterations: number;
  counterexamplesFound: number;
}

export interface PropertyTestResultsUIProps {
  specId: string;
  summary?: TestSummary | undefined;
  testResults?: PropertyTestSummary[];
  onClose: () => void;
}
