import { Agent, AgentPerformanceMetrics, AgentTier } from '@/core/intelligent-spec-system-v2/types';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentActivityMonitor } from './AgentActivityMonitor';

describe('AgentActivityMonitor', () => {
  let mockAgents: Agent[];
  let mockMetrics: Map<string, AgentPerformanceMetrics>;

  beforeEach(() => {
    mockAgents = Array.from({ length: 5 }, (_, i) => ({
      id: `agent-${i}`,
      name: `Agent ${i}`,
      tier: AgentTier.TIER_1,
      capabilities: [{ name: 'test', description: 'test capability' }],
      execute: vi.fn(),
      think: vi.fn(),
      getCapabilities: vi.fn(),
    })) as Agent[];

    mockMetrics = new Map(
      mockAgents.map(agent => [
        agent.id,
        {
          agentId: agent.id,
          totalExecutions: 10,
          successfulExecutions: 8,
          failedExecutions: 2,
          averageResponseTime: 150,
          isCurrentlyExecuting: false,
          lastExecutionTime: new Date(Date.now() - 5000),
        } as AgentPerformanceMetrics,
      ])
    );
  });

  it('renders agent activity monitor with correct title', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    expect(screen.getByText('Agent Activity Monitor')).toBeInTheDocument();
    expect(screen.getByText('5 agents')).toBeInTheDocument();
  });

  it('displays all agents in the list', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    mockAgents.forEach(agent => {
      expect(screen.getByText(agent.name)).toBeInTheDocument();
    });
  });

  it('shows loading state when isLoading is true', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
        isLoading={true}
      />
    );

    expect(screen.getByText('Loading agent activity...')).toBeInTheDocument();
  });

  it('calls onAgentSelect when agent is clicked', () => {
    const onAgentSelect = vi.fn();
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
        onAgentSelect={onAgentSelect}
      />
    );

    const firstAgent = screen.getByText('Agent 0');
    fireEvent.click(firstAgent);

    expect(onAgentSelect).toHaveBeenCalledWith('agent-0');
  });

  it('sorts agents by name when name sort is selected', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    const nameButton = screen.getByRole('button', { name: /^Name$/i });
    fireEvent.click(nameButton);

    const agentElements = screen.getAllByText(/Agent \d/);
    expect(agentElements[0]).toHaveTextContent('Agent 0');
  });

  it('displays performance metrics for each agent', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    expect(screen.getAllByText(/Success Rate:/)).toHaveLength(mockAgents.length);
    expect(screen.getAllByText(/Avg Response:/)).toHaveLength(mockAgents.length);
    expect(screen.getAllByText(/Total Tasks:/)).toHaveLength(mockAgents.length);
  });

  it('displays inter-agent communication when provided', () => {
    const communications = [
      {
        sourceAgentId: 'agent-0',
        targetAgentId: 'agent-1',
        messageCount: 5,
        lastCommunicationTime: new Date(),
      },
    ];

    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={communications}
      />
    );

    expect(screen.getByText('Inter-Agent Communication')).toBeInTheDocument();
    expect(screen.getByText(/Agent 0 → Agent 1/)).toBeInTheDocument();
    expect(screen.getByText('5 messages')).toBeInTheDocument();
  });

  it('shows summary statistics', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Errors')).toBeInTheDocument();
    expect(screen.getByText('Avg Response')).toBeInTheDocument();
  });

  it('highlights selected agent', () => {
    const { rerender } = render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    const firstAgent = screen.getByText('Agent 0').closest('button');
    fireEvent.click(firstAgent!);

    rerender(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    expect(firstAgent).toHaveClass('border-blue-500');
  });

  it('handles empty communications gracefully', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    expect(screen.getByText('No inter-agent communication detected')).toBeInTheDocument();
  });

  it('displays agent tier information', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    mockAgents.forEach(agent => {
      expect(screen.getByText(agent.tier)).toBeInTheDocument();
    });
  });

  it('calculates success rate correctly', () => {
    const metricsWithKnownValues = new Map<string, AgentPerformanceMetrics>([
      [
        'agent-0',
        {
          agentId: 'agent-0',
          totalExecutions: 10,
          successfulExecutions: 8,
          failedExecutions: 2,
          averageResponseTime: 150,
          isCurrentlyExecuting: false,
          lastExecutionTime: new Date(),
        } as AgentPerformanceMetrics,
      ],
    ]);

    const singleAgent = [mockAgents[0]];

    render(
      <AgentActivityMonitor
        agents={singleAgent}
        performanceMetrics={metricsWithKnownValues}
        communications={[]}
      />
    );

    expect(screen.getByText('80.0%')).toBeInTheDocument();
  });

  it('shows error status when error rate is high', () => {
    const errorMetrics = new Map<string, AgentPerformanceMetrics>([
      [
        'agent-0',
        {
          agentId: 'agent-0',
          totalExecutions: 10,
          successfulExecutions: 2,
          failedExecutions: 8,
          averageResponseTime: 150,
          isCurrentlyExecuting: false,
          lastExecutionTime: new Date(),
        } as AgentPerformanceMetrics,
      ],
    ]);

    render(
      <AgentActivityMonitor
        agents={[mockAgents[0]]}
        performanceMetrics={errorMetrics}
        communications={[]}
      />
    );

    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('shows executing status when agent is currently executing', () => {
    const executingMetrics = new Map<string, AgentPerformanceMetrics>([
      [
        'agent-0',
        {
          agentId: 'agent-0',
          totalExecutions: 10,
          successfulExecutions: 8,
          failedExecutions: 2,
          averageResponseTime: 150,
          isCurrentlyExecuting: true,
          lastExecutionTime: new Date(),
        } as AgentPerformanceMetrics,
      ],
    ]);

    render(
      <AgentActivityMonitor
        agents={[mockAgents[0]]}
        performanceMetrics={executingMetrics}
        communications={[]}
      />
    );

    expect(screen.getByText('Executing')).toBeInTheDocument();
  });

  it('is accessible with proper ARIA labels', () => {
    render(
      <AgentActivityMonitor
        agents={mockAgents}
        performanceMetrics={mockMetrics}
        communications={[]}
      />
    );

    const list = screen.getByRole('list', { name: /Agent activity list/i });
    expect(list).toBeInTheDocument();
  });
});
