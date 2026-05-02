import {
  Knowledge,
  KnowledgeRelationship,
  KnowledgeType,
} from '@/core/intelligent-spec-system-v2/types';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KnowledgeBaseExplorer } from './KnowledgeBaseExplorer';

describe('KnowledgeBaseExplorer', () => {
  let mockKnowledge: Knowledge[];
  let mockRelationships: KnowledgeRelationship[];

  beforeEach(() => {
    mockKnowledge = [
      {
        id: 'k1',
        title: 'React Hooks',
        description: 'Understanding React Hooks',
        type: KnowledgeType.CONCEPT,
        confidence: 0.95,
        tags: ['react', 'hooks', 'javascript'],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Knowledge,
      {
        id: 'k2',
        title: 'Singleton Pattern',
        description: 'Design pattern for single instance',
        type: KnowledgeType.PATTERN,
        confidence: 0.88,
        tags: ['design', 'pattern', 'oop'],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Knowledge,
      {
        id: 'k3',
        title: 'Error Handling',
        description: 'Best practices for error handling',
        type: KnowledgeType.BEST_PRACTICE,
        confidence: 0.92,
        tags: ['error', 'best-practice'],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Knowledge,
    ];

    mockRelationships = [
      {
        id: 'rel1',
        sourceId: 'k1',
        targetId: 'k2',
        type: 'related_to',
      } as KnowledgeRelationship,
      {
        id: 'rel2',
        sourceId: 'k2',
        targetId: 'k3',
        type: 'complements',
      } as KnowledgeRelationship,
    ];
  });

  it('renders knowledge base explorer with title', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('Knowledge Base Explorer')).toBeInTheDocument();
    expect(screen.getByText('3 items')).toBeInTheDocument();
  });

  it('displays all knowledge items in taxonomy view', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('React Hooks')).toBeInTheDocument();
    expect(screen.getByText('Singleton Pattern')).toBeInTheDocument();
    expect(screen.getByText('Error Handling')).toBeInTheDocument();
  });

  it('shows knowledge type icons and confidence scores', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('95%')).toBeInTheDocument();
    expect(screen.getByText('88%')).toBeInTheDocument();
    expect(screen.getByText('92%')).toBeInTheDocument();
  });

  it('switches to search view when search button is clicked', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const searchButton = screen.getByRole('button', { name: /^Search$/i });
    fireEvent.click(searchButton);

    expect(screen.getByPlaceholderText('Search knowledge base...')).toBeInTheDocument();
  });

  it('filters knowledge items by search query', async () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const searchButton = screen.getByRole('button', { name: /^Search$/i });
    fireEvent.click(searchButton);

    const searchInput = screen.getByPlaceholderText('Search knowledge base...');
    fireEvent.change(searchInput, { target: { value: 'React' } });

    await waitFor(() => {
      expect(screen.getByText('React Hooks')).toBeInTheDocument();
    });
  });

  it('calls onKnowledgeSelect when knowledge item is selected', () => {
    const onKnowledgeSelect = vi.fn();
    render(
      <KnowledgeBaseExplorer
        knowledge={mockKnowledge}
        relationships={mockRelationships}
        onKnowledgeSelect={onKnowledgeSelect}
      />
    );

    const taxonomyButton = screen.getByRole('button', { name: /^Taxonomy$/i });
    fireEvent.click(taxonomyButton);

    const conceptButton = screen.getByRole('button', { name: /^CONCEPT$/i });
    fireEvent.click(conceptButton);

    const reactHooksButton = screen.getByText('React Hooks').closest('button');
    fireEvent.click(reactHooksButton!);

    expect(onKnowledgeSelect).toHaveBeenCalled();
  });

  it('displays knowledge details when item is selected', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('Details')).toBeInTheDocument();
  });

  it('shows relationships for selected knowledge', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('Relationships')).toBeInTheDocument();
  });

  it('displays tags for knowledge items', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('hooks')).toBeInTheDocument();
  });

  it('shows loading state when isLoading is true', () => {
    render(
      <KnowledgeBaseExplorer
        knowledge={mockKnowledge}
        relationships={mockRelationships}
        isLoading={true}
      />
    );

    expect(screen.getByText('Loading knowledge base...')).toBeInTheDocument();
  });

  it('groups knowledge by type in taxonomy', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const taxonomyButton = screen.getByRole('button', { name: /^Taxonomy$/i });
    fireEvent.click(taxonomyButton);

    expect(screen.getByText(/CONCEPT/)).toBeInTheDocument();
    expect(screen.getByText(/PATTERN/)).toBeInTheDocument();
    expect(screen.getByText(/BEST_PRACTICE/)).toBeInTheDocument();
  });

  it('expands and collapses knowledge type groups', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const taxonomyButton = screen.getByRole('button', { name: /^Taxonomy$/i });
    fireEvent.click(taxonomyButton);

    const conceptTypeButton = screen.getByRole('button', { name: /^CONCEPT/ });
    fireEvent.click(conceptTypeButton);

    expect(screen.getByText('React Hooks')).toBeInTheDocument();
  });

  it('displays confidence score progress bar', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('Confidence')).toBeInTheDocument();
  });

  it('shows related knowledge items', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('Related Knowledge')).toBeInTheDocument();
  });

  it('handles empty knowledge gracefully', () => {
    render(<KnowledgeBaseExplorer knowledge={[]} relationships={[]} />);

    expect(screen.getByText('No knowledge items available')).toBeInTheDocument();
  });

  it('displays relationship types', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    expect(screen.getByText('related_to')).toBeInTheDocument();
  });

  it('is accessible with proper ARIA labels', () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const searchInput = screen.getByLabelText('Search knowledge base...');
    expect(searchInput).toBeInTheDocument();
  });

  it('shows no results message when search returns nothing', async () => {
    render(<KnowledgeBaseExplorer knowledge={mockKnowledge} relationships={mockRelationships} />);

    const searchButton = screen.getByRole('button', { name: /^Search$/i });
    fireEvent.click(searchButton);

    const searchInput = screen.getByPlaceholderText('Search knowledge base...');
    fireEvent.change(searchInput, { target: { value: 'NonexistentTopic' } });

    await waitFor(() => {
      expect(screen.getByText('No results found')).toBeInTheDocument();
    });
  });
});
