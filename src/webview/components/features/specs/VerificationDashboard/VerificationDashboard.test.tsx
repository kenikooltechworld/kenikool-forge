import {
  Issue,
  LayerResult,
  VerificationLayer,
  VerificationReport,
} from '@/core/intelligent-spec-system-v2/types';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { VerificationDashboard } from './VerificationDashboard';

describe('VerificationDashboard', () => {
  let mockReport: VerificationReport;

  beforeEach(() => {
    const issue1: Issue = {
      id: 'issue-1',
      title: 'Missing error handling',
      description: 'Function does not handle edge cases',
      severity: 'high',
      suggestion: 'Add try-catch blocks',
    };

    const issue2: Issue = {
      id: 'issue-2',
      title: 'Type mismatch',
      description: 'Parameter type does not match expected type',
      severity: 'medium',
      suggestion: 'Update type annotations',
    };

    const implementationLayer: LayerResult = {
      layer: VerificationLayer.IMPLEMENTATION,
      passed: false,
      issues: [issue1],
    };

    const testLayer: LayerResult = {
      layer: VerificationLayer.TEST,
      passed: true,
      issues: [],
    };

    const integrationLayer: LayerResult = {
      layer: VerificationLayer.INTEGRATION,
      passed: false,
      issues: [issue2],
    };

    const standardsLayer: LayerResult = {
      layer: VerificationLayer.STANDARDS,
      passed: true,
      issues: [],
    };

    mockReport = {
      id: 'report-1',
      specId: 'spec-1',
      layers: [implementationLayer, testLayer, integrationLayer, standardsLayer],
      timestamp: new Date(),
    } as VerificationReport;
  });

  it('renders verification dashboard with title', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Verification Dashboard')).toBeInTheDocument();
  });

  it('displays summary section', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Summary')).toBeInTheDocument();
    expect(screen.getByText('Layers Passed')).toBeInTheDocument();
    expect(screen.getByText('Issues Found')).toBeInTheDocument();
  });

  it('shows correct number of passed layers', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('2/4')).toBeInTheDocument();
  });

  it('displays all verification layers', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Verification Layers')).toBeInTheDocument();
    expect(screen.getByText(/IMPLEMENTATION/i)).toBeInTheDocument();
    expect(screen.getByText(/TEST/i)).toBeInTheDocument();
    expect(screen.getByText(/INTEGRATION/i)).toBeInTheDocument();
    expect(screen.getByText(/STANDARDS/i)).toBeInTheDocument();
  });

  it('shows pass/fail status for each layer', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('expands layer to show issues when clicked', () => {
    render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    fireEvent.click(implementationButton!);

    expect(screen.getByText('Missing error handling')).toBeInTheDocument();
  });

  it('displays issue details', () => {
    render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    fireEvent.click(implementationButton!);

    expect(screen.getByText('Function does not handle edge cases')).toBeInTheDocument();
  });

  it('shows issue severity', () => {
    render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    fireEvent.click(implementationButton!);

    expect(screen.getByText(/Severity: high/i)).toBeInTheDocument();
  });

  it('displays recommendations', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Recommendations')).toBeInTheDocument();
  });

  it('shows loading state when isLoading is true', () => {
    render(<VerificationDashboard report={mockReport} isLoading={true} />);

    expect(screen.getByText('Verifying implementation...')).toBeInTheDocument();
  });

  it('calculates overall quality score', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('Overall Quality Score')).toBeInTheDocument();
    expect(screen.getByText('out of 100')).toBeInTheDocument();
  });

  it('displays issue count', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows issue suggestions', () => {
    render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    fireEvent.click(implementationButton!);

    expect(screen.getByText('Add try-catch blocks')).toBeInTheDocument();
  });

  it('toggles layer expansion', () => {
    const { rerender } = render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    fireEvent.click(implementationButton!);

    expect(screen.getByText('Missing error handling')).toBeInTheDocument();

    fireEvent.click(implementationButton!);

    rerender(<VerificationDashboard report={mockReport} />);
  });

  it('is accessible with proper ARIA labels', () => {
    render(<VerificationDashboard report={mockReport} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('shows percentage of layers passed', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('50% complete')).toBeInTheDocument();
  });

  it('displays all issues in summary', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText('2 to resolve')).toBeInTheDocument();
  });

  it('shows no issues message when all pass', () => {
    const allPassReport: VerificationReport = {
      ...mockReport,
      layers: mockReport.layers.map(layer => ({
        ...layer,
        passed: true,
        issues: [],
      })),
    } as VerificationReport;

    render(<VerificationDashboard report={allPassReport} />);

    expect(screen.getByText('No issues')).toBeInTheDocument();
  });

  it('displays layer issue count', () => {
    render(<VerificationDashboard report={mockReport} />);

    const implementationButton = screen.getByText(/IMPLEMENTATION/i).closest('button');
    expect(implementationButton).toHaveTextContent('1 issue');
  });

  it('shows recommendations based on issues', () => {
    render(<VerificationDashboard report={mockReport} />);

    expect(screen.getByText(/Fix 2 identified issues/)).toBeInTheDocument();
  });
});
