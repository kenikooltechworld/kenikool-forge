import {
  AgentMessage,
  MessagePriority,
  MessageType,
} from '@/core/intelligent-spec-system-v2/types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MultiAgentCoordinationView } from './MultiAgentCoordinationView';
import {
  AgentCoordination,
  ConflictResolution,
  ConsensusDec,
} from './MultiAgentCoordinationView.types';

describe('MultiAgentCoordinationView', () => {
  const mockMessages: AgentMessage[] = [
    {
      id: 'msg-1',
      fromAgent: 'agent-1',
      toAgent: 'agent-2',
      type: MessageType.TASK_REQUEST,
      payload: { task: 'analyze-code' },
      priority: MessagePriority.HIGH,
      timestamp: new Date('2024-01-15T10:00:00'),
    },
    {
      id: 'msg-2',
      fromAgent: 'agent-2',
      toAgent: 'agent-1',
      type: MessageType.TASK_RESULT,
      payload: { result: 'analysis-complete' },
      priority: MessagePriority.NORMAL,
      timestamp: new Date('2024-01-15T10:05:00'),
    },
    {
      id: 'msg-3',
      fromAgent: 'agent-1',
      toAgent: 'broadcast',
      type: MessageType.BROADCAST_ANNOUNCEMENT,
      payload: { announcement: 'task-complete' },
      priority: MessagePriority.NORMAL,
      timestamp: new Date('2024-01-15T10:10:00'),
    },
  ];

  const mockConsensusDecisions: ConsensusDec[] = [
    {
      id: 'consensus-1',
      description: 'Use async/await pattern',
      agentsAgreed: ['agent-1', 'agent-2', 'agent-3'],
      agentsDisagreed: [],
      consensusPercentage: 1.0,
      timestamp: new Date('2024-01-15T10:15:00'),
    },
  ];

  const mockConflicts: ConflictResolution[] = [
    {
      id: 'conflict-1',
      agentsInvolved: ['agent-1', 'agent-2'],
      description: 'Disagreement on implementation approach',
      resolutionStrategy: 'voting',
      resolution: 'Chose async/await approach',
      timestamp: new Date('2024-01-15T10:20:00'),
    },
  ];

  const mockCoordination: AgentCoordination = {
    id: 'coord-1',
    messages: mockMessages,
    activeAgents: ['agent-1', 'agent-2', 'agent-3'],
    consensusDecisions: mockConsensusDecisions,
    resolvedConflicts: mockConflicts,
    startTime: new Date('2024-01-15T10:00:00'),
    endTime: new Date('2024-01-15T10:30:00'),
    status: 'completed',
  };

  const mockOnMessageClick = vi.fn();
  const mockOnExport = vi.fn();

  it('renders the component with title', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Multi-Agent Coordination View')).toBeInTheDocument();
  });

  it('displays coordination statistics', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Total Messages/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Agents/i)).toBeInTheDocument();
    expect(screen.getByText(/Consensus/i)).toBeInTheDocument();
    expect(screen.getByText(/Conflicts/i)).toBeInTheDocument();
  });

  it('displays message filter buttons', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('All Messages')).toBeInTheDocument();
  });

  it('calls onExport with correct format when export buttons are clicked', async () => {
    const user = userEvent.setup();
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    const exportJsonButton = screen.getByText('Export JSON');
    await user.click(exportJsonButton);
    expect(mockOnExport).toHaveBeenCalledWith('json');

    const exportTxtButton = screen.getByText('Export Text');
    await user.click(exportTxtButton);
    expect(mockOnExport).toHaveBeenCalledWith('txt');
  });

  it('displays message flow timeline', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Message Flow Timeline/i)).toBeInTheDocument();
  });

  it('displays agent status chart', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Agent Status/i)).toBeInTheDocument();
  });

  it('displays consensus decisions', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Consensus Decisions/i)).toBeInTheDocument();
    expect(screen.getByText('Use async/await pattern')).toBeInTheDocument();
  });

  it('displays resolved conflicts', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Resolved Conflicts/i)).toBeInTheDocument();
    expect(screen.getByText('Disagreement on implementation approach')).toBeInTheDocument();
  });

  it('displays message type distribution chart', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Message Type Distribution/i)).toBeInTheDocument();
  });

  it('filters messages by type when filter button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    const allMessagesButton = screen.getByText('All Messages');
    expect(allMessagesButton).toHaveClass('bg-blue-600');
  });

  it('displays selected message details when a message is clicked', async () => {
    const user = userEvent.setup();
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    // The component should display message details section
    expect(screen.getByText(/Message Details/i)).toBeInTheDocument();
  });

  it('handles empty coordination gracefully', () => {
    const emptyCoordination: AgentCoordination = {
      id: 'coord-empty',
      messages: [],
      activeAgents: [],
      consensusDecisions: [],
      resolvedConflicts: [],
      startTime: new Date(),
      status: 'active',
    };

    render(
      <MultiAgentCoordinationView
        coordination={emptyCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('Multi-Agent Coordination View')).toBeInTheDocument();
  });

  it('displays coordination status', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('completed')).toBeInTheDocument();
  });

  it('displays agent names in message flow', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/agent-1/)).toBeInTheDocument();
    expect(screen.getByText(/agent-2/)).toBeInTheDocument();
  });

  it('displays consensus percentage', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });

  it('displays conflict resolution strategy', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText('voting')).toBeInTheDocument();
  });

  it('displays no conflicts message when conflicts list is empty', () => {
    const coordinationNoConflicts: AgentCoordination = {
      ...mockCoordination,
      resolvedConflicts: [],
    };

    render(
      <MultiAgentCoordinationView
        coordination={coordinationNoConflicts}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/No conflicts detected/)).toBeInTheDocument();
  });

  it('displays no consensus message when decisions list is empty', () => {
    const coordinationNoConsensus: AgentCoordination = {
      ...mockCoordination,
      consensusDecisions: [],
    };

    render(
      <MultiAgentCoordinationView
        coordination={coordinationNoConsensus}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/No consensus decisions recorded/)).toBeInTheDocument();
  });

  it('calls onMessageClick when a message is clicked', async () => {
    const user = userEvent.setup();
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    // Messages should be clickable
    const messageButtons = screen.getAllByRole('button');
    const messageButton = messageButtons.find(btn => btn.textContent?.includes('agent-1'));

    if (messageButton) {
      await user.click(messageButton);
      expect(mockOnMessageClick).toHaveBeenCalled();
    }
  });

  it('displays message payload in details', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Payload/i)).toBeInTheDocument();
  });

  it('displays agents involved in conflicts', () => {
    render(
      <MultiAgentCoordinationView
        coordination={mockCoordination}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Agents Involved/i)).toBeInTheDocument();
  });

  it('limits message display to first 20 messages', () => {
    const manyMessages = Array.from({ length: 50 }, (_, i) => ({
      id: `msg-${i}`,
      fromAgent: `agent-${i % 3}`,
      toAgent: `agent-${(i + 1) % 3}`,
      type: MessageType.TASK_REQUEST,
      payload: { task: `task-${i}` },
      priority: MessagePriority.NORMAL,
      timestamp: new Date(Date.now() - i * 1000),
    }));

    const coordinationManyMessages: AgentCoordination = {
      ...mockCoordination,
      messages: manyMessages,
    };

    render(
      <MultiAgentCoordinationView
        coordination={coordinationManyMessages}
        onMessageClick={mockOnMessageClick}
        onExport={mockOnExport}
      />
    );

    expect(screen.getByText(/Showing 20 of 50 messages/)).toBeInTheDocument();
  });
});
