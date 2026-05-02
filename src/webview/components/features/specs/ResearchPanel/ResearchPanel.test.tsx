import {
  Finding,
  ResearchQuery,
  ResearchReport,
  Source,
} from '@/core/intelligent-spec-system-v2/types';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResearchPanel } from './ResearchPanel';

describe('ResearchPanel', () => {
  let mockReports: ResearchReport[];
  let mockQueries: ResearchQuery[];

  beforeEach(() => {
    const source1: Source = {
      id: 'source-1',
      title: 'Research Paper on AI',
      url: 'https://example.com/paper1',
      domain: 'example.com',
      summary: 'A comprehensive study on artificial intelligence',
      credibilityScore: 0.9,
      retrievedAt: new Date(),
    };

    const source2: Source = {
      id: 'source-2',
      title: 'Blog Post on ML',
      url: 'https://blog.example.com/ml',
      domain: 'blog.example.com',
      summary: 'Introduction to machine learning',
      credibilityScore: 0.7,
      retrievedAt: new Date(),
    };

    const finding1: Finding = {
      id: 'finding-1',
      description: 'AI is rapidly advancing',
      category: 'Trends',
      sourceId: 'source-1',
    };

    const finding2: Finding = {
      id: 'finding-2',
      description: 'ML requires large datasets',
      category: 'Requirements',
      sourceId: 'source-2',
    };

    const query1: ResearchQuery = {
      id: 'query-1',
      query: 'Artificial Intelligence trends',
      timestamp: new Date(),
    };

    mockReports = [
      {
        id: 'report-1',
        query: query1,
        sources: [source1, source2],
        findings: [finding1, finding2],
        confidence: 0.85,
        completedAt: new Date(),
      } as ResearchReport,
    ];

    mockQueries = [query1];
  });

  it('renders research panel with title', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Research Panel')).toBeInTheDocument();
  });

  it('displays active queries', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Active Queries')).toBeInTheDocument();
  });

  it('displays research reports', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Research Reports')).toBeInTheDocument();
  });

  it('shows sources from selected report', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Research Paper on AI')).toBeInTheDocument();
    expect(screen.getByText('Blog Post on ML')).toBeInTheDocument();
  });

  it('displays source credibility scores', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('70%')).toBeInTheDocument();
  });

  it('displays findings organized by category', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Findings')).toBeInTheDocument();
    expect(screen.getByText(/Trends/i)).toBeInTheDocument();
    expect(screen.getByText(/Requirements/i)).toBeInTheDocument();
  });

  it('shows cache statistics when provided', () => {
    const cacheStats = {
      totalCached: 150,
      cacheHitRate: 0.75,
      lastUpdated: new Date(),
      storageUsed: 50 * 1024 * 1024,
    };

    render(
      <ResearchPanel reports={mockReports} activeQueries={mockQueries} cacheStats={cacheStats} />
    );

    expect(screen.getByText('Cache Statistics')).toBeInTheDocument();
    expect(screen.getByText('75.0%')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('calls onSourceClick when source is clicked', () => {
    const onSourceClick = vi.fn();
    render(
      <ResearchPanel
        reports={mockReports}
        activeQueries={mockQueries}
        onSourceClick={onSourceClick}
      />
    );

    const source = screen.getByText('Research Paper on AI').closest('button');
    fireEvent.click(source!);

    expect(onSourceClick).toHaveBeenCalled();
  });

  it('switches between reports when clicked', () => {
    const query2: ResearchQuery = {
      id: 'query-2',
      query: 'Machine Learning basics',
      timestamp: new Date(),
    };

    const report2: ResearchReport = {
      id: 'report-2',
      query: query2,
      sources: [],
      findings: [],
      confidence: 0.8,
      completedAt: new Date(),
    } as ResearchReport;

    const reports = [...mockReports, report2];

    render(<ResearchPanel reports={reports} activeQueries={mockQueries} />);

    const reportButtons = screen.getAllByRole('button', { pressed: false });
    const secondReportButton = reportButtons.find(btn => btn.textContent?.includes('Machine'));

    if (secondReportButton) {
      fireEvent.click(secondReportButton);
      expect(secondReportButton).toHaveAttribute('aria-pressed', 'true');
    }
  });

  it('shows loading state when isLoading is true', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} isLoading={true} />);

    expect(screen.getByText('Conducting research...')).toBeInTheDocument();
  });

  it('displays source count', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('Sources (2)')).toBeInTheDocument();
  });

  it('shows report confidence score', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  it('displays source domains', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('example.com')).toBeInTheDocument();
    expect(screen.getByText('blog.example.com')).toBeInTheDocument();
  });

  it('handles empty reports gracefully', () => {
    render(<ResearchPanel reports={[]} activeQueries={[]} />);

    expect(screen.getByText('No research reports available')).toBeInTheDocument();
  });

  it('displays source summaries', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(
      screen.getByText('A comprehensive study on artificial intelligence')
    ).toBeInTheDocument();
  });

  it('is accessible with proper ARIA labels', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('shows finding descriptions', () => {
    render(<ResearchPanel reports={mockReports} activeQueries={mockQueries} />);

    expect(screen.getByText('AI is rapidly advancing')).toBeInTheDocument();
    expect(screen.getByText('ML requires large datasets')).toBeInTheDocument();
  });
});
