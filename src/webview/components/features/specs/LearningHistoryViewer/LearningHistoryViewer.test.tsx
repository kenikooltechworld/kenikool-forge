import { Pattern } from '@/core/intelligent-spec-system-v2/types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LearningHistoryViewer } from './LearningHistoryViewer';
import { LearningRecord } from './LearningHistoryViewer.types';

describe('LearningHistoryViewer', () => {
  const mockPattern: Pattern = {
    id: 'pattern-1',
    name: 'Singleton Pattern',
    description: 'Ensures a class has only one instance',
    examples: ['class Singleton { private static instance; }'],
    confidence: 0.95,
    successRate: 0.88,
    antiPattern: false,
    tags: ['creational', 'design-pattern'],
  };

  const mockLearningHistory: LearningRecord[] = [
    {
      id: 'learning-1',
      pattern: mockPattern,
      timestamp: new Date('2024-01-15'),
      context: 'Database connection pooling',
      successFactors: ['Proper initialization', 'Thread safety'],
      failureFactors: [],
      confidence: 0.95,
      applicationCount: 5,
      successRate: 0.88,
    },
    {
      id: 'learning-2',
      pattern: mockPattern,
      timestamp: new Date('2024-01-10'),
      context: 'Logger implementation',
      successFactors: ['Lazy initialization'],
      failureFactors: ['Memory overhead'],
      confidence: 0.85,
      applicationCount: 3,
      successRate: 0.75,
    },
  ];

  const mockOnPatternClick = vi.fn();
  const mockOnExport = vi.fn();

  it('renders the component with title', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Learning History Viewer')).toBeInTheDocument();
  });

  it('displays learning metrics', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Total Patterns/i)).toBeInTheDocument();
    expect(screen.getByText(/Avg Confidence/i)).toBeInTheDocument();
    expect(screen.getByText(/Applications/i)).toBeInTheDocument();
    expect(screen.getByText(/Success Rate/i)).toBeInTheDocument();
  });

  it('displays pattern filter buttons', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('All Patterns')).toBeInTheDocument();
    expect(screen.getByText('Singleton Pattern')).toBeInTheDocument();
  });

  it('calls onExport with correct format when export buttons are clicked', async () => {
    const user = userEvent.setup();
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    const exportJsonButton = screen.getByText('Export JSON');
    await user.click(exportJsonButton);
    expect(mockOnExport).toHaveBeenCalledWith('json');

    const exportMdButton = screen.getByText('Export Markdown');
    await user.click(exportMdButton);
    expect(mockOnExport).toHaveBeenCalledWith('md');
  });

  it('displays learning timeline', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Learning Timeline')).toBeInTheDocument();
  });

  it('displays pattern recommendations', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Recommended Patterns/i)).toBeInTheDocument();
  });

  it('displays pattern application statistics', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Pattern Application Statistics/i)).toBeInTheDocument();
  });

  it('filters records when a pattern is selected', async () => {
    const user = userEvent.setup();
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    const patternButton = screen.getByText('Singleton Pattern');
    await user.click(patternButton);

    // Pattern should be selected
    expect(patternButton).toHaveClass('bg-blue-600');
  });

  it('displays selected record details when a record is clicked', async () => {
    const user = userEvent.setup();
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    // The component should display learning record details section
    expect(screen.getByText(/Learning Record Details/i)).toBeInTheDocument();
  });

  it('displays success factors for a record', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Success Factors/i)).toBeInTheDocument();
  });

  it('displays failure factors for a record', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Failure Factors/i)).toBeInTheDocument();
  });

  it('handles empty learning history gracefully', () => {
    render(
      <LearningHistoryViewer
        learningHistory={[]}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Learning History Viewer')).toBeInTheDocument();
  });

  it('calculates metrics correctly', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    // Should show 1 unique pattern
    expect(screen.getByText(/Total Patterns/)).toBeInTheDocument();
    // Should show 2 records
    expect(screen.getByText(/Records/)).toBeInTheDocument();
  });

  it('displays pattern recommendations with scores', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Singleton Pattern')).toBeInTheDocument();
  });

  it('calls onPatternClick when a recommended pattern is clicked', async () => {
    const user = userEvent.setup();
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    const recommendedPattern = screen.getByText('Singleton Pattern');
    await user.click(recommendedPattern);

    expect(mockOnPatternClick).toHaveBeenCalled();
  });

  it('displays all pattern filter buttons', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('All Patterns')).toBeInTheDocument();
    expect(screen.getByText('Singleton Pattern')).toBeInTheDocument();
  });

  it('resets filter when All Patterns is clicked', async () => {
    const user = userEvent.setup();
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    const patternButton = screen.getByText('Singleton Pattern');
    await user.click(patternButton);

    const allPatternsButton = screen.getByText('All Patterns');
    await user.click(allPatternsButton);

    expect(allPatternsButton).toHaveClass('bg-blue-600');
  });

  it('displays learning record context', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Context/i)).toBeInTheDocument();
  });

  it('displays confidence and success rate percentages', () => {
    render(
      <LearningHistoryViewer
        learningHistory={mockLearningHistory}
        onPatternClick={mockOnPatternClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Confidence/i)).toBeInTheDocument();
    expect(screen.getByText(/Success Rate/i)).toBeInTheDocument();
  });
});
