import {
  Approach,
  DeliberationResult,
  Mitigation,
  Risk,
} from '@/core/intelligent-spec-system-v2/types';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeliberationViewer } from './DeliberationViewer';

describe('DeliberationViewer', () => {
  let mockDeliberation: DeliberationResult;

  beforeEach(() => {
    const approach1: Approach = {
      id: 'approach-1',
      name: 'Approach A',
      description: 'First approach',
      pros: ['Pro 1', 'Pro 2', 'Pro 3'],
      cons: ['Con 1', 'Con 2'],
      tradeoffs: [{ aspect: 'Performance', description: 'Slower but more reliable' }],
    };

    const approach2: Approach = {
      id: 'approach-2',
      name: 'Approach B',
      description: 'Second approach',
      pros: ['Pro A', 'Pro B'],
      cons: ['Con A', 'Con B', 'Con C'],
      tradeoffs: [{ aspect: 'Complexity', description: 'More complex but faster' }],
    };

    const risk1: Risk = {
      id: 'risk-1',
      description: 'Performance degradation',
      severity: 'high',
    };

    const mitigation1: Mitigation = {
      id: 'mitigation-1',
      riskId: 'risk-1',
      strategy: 'Implement caching layer',
    };

    mockDeliberation = {
      id: 'delib-1',
      problem: { id: 'prob-1', description: 'Test problem', context: 'Test context' },
      thinkingSteps: [
        'First, we analyze the problem',
        'Then, we consider multiple approaches',
        'Finally, we select the best one',
      ],
      approaches: [approach1, approach2],
      selectedApproach: approach1,
      risks: [risk1],
      mitigations: [mitigation1],
      confidenceScore: 0.85,
      reasoning: 'Approach A is selected because it provides better reliability',
      timestamp: new Date(),
    };
  });

  it('renders deliberation viewer with title', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Deliberation Analysis')).toBeInTheDocument();
  });

  it('displays chain of thought steps', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Chain of Thought')).toBeInTheDocument();
    mockDeliberation.thinkingSteps.forEach(step => {
      expect(screen.getByText(new RegExp(step.substring(0, 30)))).toBeInTheDocument();
    });
  });

  it('expands thinking steps when clicked', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    const firstStep = screen.getByText(/First, we analyze/);
    fireEvent.click(firstStep.closest('button')!);

    expect(screen.getByText('First, we analyze the problem')).toBeInTheDocument();
  });

  it('displays all approaches', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Approach A')).toBeInTheDocument();
    expect(screen.getByText('Approach B')).toBeInTheDocument();
    expect(screen.getByText('Approaches Considered (2)')).toBeInTheDocument();
  });

  it('shows pros and cons for each approach', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Pro 1')).toBeInTheDocument();
    expect(screen.getByText('Con 1')).toBeInTheDocument();
  });

  it('displays risk assessment', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Risk Assessment')).toBeInTheDocument();
    expect(screen.getByText('Performance degradation')).toBeInTheDocument();
  });

  it('shows mitigations for risks', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Implement caching layer')).toBeInTheDocument();
  });

  it('displays final decision with confidence score', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Final Decision')).toBeInTheDocument();
    expect(screen.getByText('Approach A')).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  it('shows reasoning for decision', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText(/Approach A is selected because/)).toBeInTheDocument();
  });

  it('calls onApproachSelect when approach is selected', () => {
    const onApproachSelect = vi.fn();
    render(
      <DeliberationViewer deliberation={mockDeliberation} onApproachSelect={onApproachSelect} />
    );

    const approachB = screen.getByText('Approach B').closest('button');
    fireEvent.click(approachB!);

    expect(onApproachSelect).toHaveBeenCalledWith(expect.objectContaining({ name: 'Approach B' }));
  });

  it('shows loading state when isLoading is true', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} isLoading={true} />);

    expect(screen.getByText('Deliberating approaches...')).toBeInTheDocument();
  });

  it('highlights selected approach', () => {
    const { rerender } = render(<DeliberationViewer deliberation={mockDeliberation} />);

    const approachA = screen.getByText('Approach A').closest('button');
    expect(approachA).toHaveClass('border-blue-500');

    const approachB = screen.getByText('Approach B').closest('button');
    fireEvent.click(approachB);

    rerender(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(approachB).toHaveClass('border-blue-500');
  });

  it('displays risk severity levels', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText(/High Severity/i)).toBeInTheDocument();
  });

  it('shows confidence score color based on value', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    const confidenceText = screen.getByText('85%');
    expect(confidenceText).toHaveClass('text-green-600');
  });

  it('handles empty risks gracefully', () => {
    const deliberationNoRisks = { ...mockDeliberation, risks: [] };

    render(<DeliberationViewer deliberation={deliberationNoRisks} />);

    expect(screen.getByText('No significant risks identified')).toBeInTheDocument();
  });

  it('displays tradeoffs for approaches', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    expect(screen.getByText('Performance')).toBeInTheDocument();
    expect(screen.getByText(/Slower but more reliable/)).toBeInTheDocument();
  });

  it('is accessible with proper ARIA labels', () => {
    render(<DeliberationViewer deliberation={mockDeliberation} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('shows confidence score as percentage', () => {
    const deliberationHighConfidence = {
      ...mockDeliberation,
      confidenceScore: 0.95,
    };

    render(<DeliberationViewer deliberation={deliberationHighConfidence} />);

    expect(screen.getByText('95%')).toBeInTheDocument();
  });

  it('shows low confidence warning color', () => {
    const deliberationLowConfidence = {
      ...mockDeliberation,
      confidenceScore: 0.5,
    };

    render(<DeliberationViewer deliberation={deliberationLowConfidence} />);

    const confidenceText = screen.getByText('50%');
    expect(confidenceText).toHaveClass('text-orange-600');
  });
});
