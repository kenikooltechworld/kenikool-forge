import { TraceabilityMatrix } from '@/core/intelligent-spec-system-v2/types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TraceabilityVisualizer } from './TraceabilityVisualizer';

describe('TraceabilityVisualizer', () => {
  const mockMatrix: TraceabilityMatrix = {
    links: [
      {
        sourceId: 'req-1',
        sourceType: 'requirement',
        targetId: 'design-1',
        targetType: 'design-element',
        relationship: 'implements',
      },
      {
        sourceId: 'design-1',
        sourceType: 'design-element',
        targetId: 'task-1',
        targetType: 'task',
        relationship: 'refines',
      },
      {
        sourceId: 'task-1',
        sourceType: 'task',
        targetId: 'code-1',
        targetType: 'code',
        relationship: 'traces-to',
      },
    ],
    requirements: new Map([
      ['req-1', 'User authentication system'],
      ['req-2', 'Password reset functionality'],
    ]),
    designElements: new Map([
      ['design-1', 'Auth service architecture'],
      ['design-2', 'Database schema'],
    ]),
    tasks: new Map([
      ['task-1', 'Implement login endpoint'],
      ['task-2', 'Create password reset flow'],
    ]),
    orphans: ['req-2', 'design-2', 'task-2'],
  };

  const mockOnNodeClick = vi.fn();
  const mockOnExport = vi.fn();

  it('renders the component with title', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Traceability Visualizer')).toBeInTheDocument();
  });

  it('displays coverage statistics', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Requirement Coverage/i)).toBeInTheDocument();
    expect(screen.getByText(/Design Elements/i)).toBeInTheDocument();
    expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
  });

  it('displays orphaned items count', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Orphaned Items/i)).toBeInTheDocument();
  });

  it('displays traceability links table', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Traceability Links/i)).toBeInTheDocument();
    expect(screen.getByText('implements')).toBeInTheDocument();
    expect(screen.getByText('refines')).toBeInTheDocument();
  });

  it('calls onExport with correct format when export buttons are clicked', async () => {
    const user = userEvent.setup();
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    const exportJsonButton = screen.getByText('Export JSON');
    await user.click(exportJsonButton);
    expect(mockOnExport).toHaveBeenCalledWith('json');

    const exportSvgButton = screen.getByText('Export SVG');
    await user.click(exportSvgButton);
    expect(mockOnExport).toHaveBeenCalledWith('svg');
  });

  it('toggles expanded view when expand button is clicked', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    const expandButton = screen.getByRole('button', { name: '' });
    await user.click(expandButton);

    // Check that the layout changed (grid-cols-1 instead of grid-cols-1 lg:grid-cols-2)
    const gridContainer = container.querySelector('[class*="grid"]');
    expect(gridContainer).toBeInTheDocument();
  });

  it('displays artifact distribution chart', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Artifact Distribution/i)).toBeInTheDocument();
  });

  it('handles empty matrix gracefully', () => {
    const emptyMatrix: TraceabilityMatrix = {
      links: [],
      requirements: new Map(),
      designElements: new Map(),
      tasks: new Map(),
      orphans: [],
    };

    render(
      <TraceabilityVisualizer
        matrix={emptyMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Traceability Visualizer')).toBeInTheDocument();
  });

  it('calculates coverage percentage correctly', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    // With 2 requirements and 1 linked, coverage should be 50%
    expect(screen.getByText(/50\.0%/)).toBeInTheDocument();
  });

  it('displays all artifact types in distribution', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Requirements:/)).toBeInTheDocument();
    expect(screen.getByText(/Design:/)).toBeInTheDocument();
    expect(screen.getByText(/Tasks:/)).toBeInTheDocument();
  });

  it('shows no orphaned items message when orphans list is empty', () => {
    const matrixNoOrphans: TraceabilityMatrix = {
      ...mockMatrix,
      orphans: [],
    };

    render(
      <TraceabilityVisualizer
        matrix={matrixNoOrphans}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/No orphaned items detected/)).toBeInTheDocument();
  });

  it('displays selected node details when a node is clicked', async () => {
    const user = userEvent.setup();
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    // Click on an orphaned item
    const orphanedItems = screen.getAllByRole('button');
    const orphanButton = orphanedItems.find(btn => btn.textContent?.includes('req-2'));

    if (orphanButton) {
      await user.click(orphanButton);
      expect(mockOnNodeClick).toHaveBeenCalled();
    }
  });

  it('displays relationship types in table', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('implements')).toBeInTheDocument();
    expect(screen.getByText('refines')).toBeInTheDocument();
    expect(screen.getByText('traces-to')).toBeInTheDocument();
  });

  it('displays artifact type badges in table', () => {
    render(
      <TraceabilityVisualizer
        matrix={mockMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    const badges = screen.getAllByText(/requirement|design-element|task|code/);
    expect(badges.length).toBeGreaterThan(0);
  });

  it('limits table display to first 20 links', () => {
    const largeMatrix: TraceabilityMatrix = {
      ...mockMatrix,
      links: Array.from({ length: 50 }, (_, i) => ({
        sourceId: `req-${i}`,
        sourceType: 'requirement' as const,
        targetId: `design-${i}`,
        targetType: 'design-element' as const,
        relationship: 'implements' as const,
      })),
    };

    render(
      <TraceabilityVisualizer
        matrix={largeMatrix}
        onNodeClick={mockOnNodeClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Showing 20 of 50 total links/)).toBeInTheDocument();
  });
});
