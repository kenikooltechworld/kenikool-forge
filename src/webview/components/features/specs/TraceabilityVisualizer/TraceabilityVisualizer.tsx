import { TraceabilityMatrix } from '@/core/intelligent-spec-system-v2/types';
import { Download, Grid3x3, Maximize2, Minimize2, Zap } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CoverageStatsProps,
  DependencyGraphProps,
  OrphanedItemsProps,
  TraceabilityGraph,
  TraceabilityNode,
  TraceabilityVisualizerProps,
} from './TraceabilityVisualizer.types';

/**
 * CoverageStats - Display requirement coverage statistics
 */
const CoverageStats: React.FC<CoverageStatsProps> = React.memo(({ matrix, graph }) => {
  const stats = useMemo(() => {
    const totalRequirements = matrix.requirements.size;
    const linkedRequirements = graph.nodes.filter(
      n => n.type === 'requirement' && !n.isOrphaned
    ).length;
    const coverage = totalRequirements > 0 ? (linkedRequirements / totalRequirements) * 100 : 0;

    const designElements = graph.nodes.filter(n => n.type === 'design-element').length;
    const tasks = graph.nodes.filter(n => n.type === 'task').length;
    const codeItems = graph.nodes.filter(n => n.type === 'code').length;

    return {
      totalRequirements,
      linkedRequirements,
      coverage: coverage.toFixed(1),
      designElements,
      tasks,
      codeItems,
      orphanCount: matrix.orphans.length,
    };
  }, [matrix, graph]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-linear-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Requirement Coverage</p>
        <p className="text-2xl font-bold text-blue-600">{stats.coverage}%</p>
        <p className="text-xs text-gray-500">
          {stats.linkedRequirements}/{stats.totalRequirements}
        </p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Design Elements</p>
        <p className="text-2xl font-bold text-indigo-600">{stats.designElements}</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Tasks</p>
        <p className="text-2xl font-bold text-purple-600">{stats.tasks}</p>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-gray-600 mb-1">Orphaned Items</p>
        <p
          className={`text-2xl font-bold ${stats.orphanCount > 0 ? 'text-red-600' : 'text-green-600'}`}
        >
          {stats.orphanCount}
        </p>
      </div>
    </div>
  );
});

CoverageStats.displayName = 'CoverageStats';

/**
 * OrphanedItems - Display items with no traceability links
 */
const OrphanedItems: React.FC<OrphanedItemsProps> = React.memo(({ orphans, onItemClick }) => {
  if (orphans.length === 0) {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
        <p className="text-sm font-semibold text-green-700">[CHECK] No orphaned items detected</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
      <h3 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
        <Zap className="w-4 h-4" />
        Orphaned Items ({orphans.length})
      </h3>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {orphans.map(itemId => (
          <button
            key={itemId}
            onClick={() => onItemClick(itemId)}
            className="w-full text-left px-3 py-2 bg-white border border-red-300 rounded hover:bg-red-100 transition-colors text-sm text-red-700 font-medium"
          >
            {itemId}
          </button>
        ))}
      </div>
    </div>
  );
});

OrphanedItems.displayName = 'OrphanedItems';

/**
 * DependencyGraph - Interactive visualization of traceability relationships
 */
const DependencyGraph: React.FC<DependencyGraphProps> = React.memo(({ graph, onNodeClick }) => {
  const typeColors = {
    requirement: '#3b82f6',
    'design-element': '#8b5cf6',
    task: '#ec4899',
    code: '#10b981',
  };

  // Create chart data showing relationship counts by type
  const chartData = useMemo(() => {
    const counts = {
      requirement: 0,
      'design-element': 0,
      task: 0,
      code: 0,
    };

    graph.nodes.forEach(node => {
      counts[node.type]++;
    });

    return [
      { name: 'Requirements', value: counts.requirement, fill: typeColors.requirement },
      { name: 'Design', value: counts['design-element'], fill: typeColors['design-element'] },
      { name: 'Tasks', value: counts.task, fill: typeColors.task },
      { name: 'Code', value: counts.code, fill: typeColors.code },
    ];
  }, [graph]);

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Grid3x3 className="w-4 h-4" />
        Artifact Distribution
      </h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            dot={{ fill: '#3b82f6', r: 5 }}
            name="Count"
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {chartData.map(item => (
          <div key={item.name} className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.fill }} />
            <span className="text-gray-700">
              {item.name}: <span className="font-semibold">{item.value}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});

DependencyGraph.displayName = 'DependencyGraph';

/**
 * TraceabilityMatrix Table - Detailed view of all traceability links
 */
const TraceabilityMatrixTable: React.FC<{
  matrix: TraceabilityMatrix;
  onNodeClick: (node: TraceabilityNode) => void;
}> = React.memo(({ matrix, onNodeClick }) => {
  const tableData = useMemo(() => {
    return matrix.links.slice(0, 20).map(link => ({
      source: matrix.requirements.get(link.sourceId) || link.sourceId,
      sourceId: link.sourceId,
      sourceType: link.sourceType,
      target: matrix.requirements.get(link.targetId) || link.targetId,
      targetId: link.targetId,
      targetType: link.targetType,
      relationship: link.relationship,
    }));
  }, [matrix]);

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg overflow-x-auto">
      <h3 className="font-semibold text-gray-900 mb-4">Traceability Links (showing first 20)</h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-300 bg-gray-50">
            <th className="text-left px-3 py-2 font-semibold text-gray-700">Source</th>
            <th className="text-left px-3 py-2 font-semibold text-gray-700">Type</th>
            <th className="text-center px-3 py-2 font-semibold text-gray-700">Relationship</th>
            <th className="text-left px-3 py-2 font-semibold text-gray-700">Target</th>
            <th className="text-left px-3 py-2 font-semibold text-gray-700">Type</th>
          </tr>
        </thead>
        <tbody>
          {tableData.map((row, idx) => (
            <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
              <td className="px-3 py-2 text-gray-900 font-medium truncate max-w-xs">
                {row.source}
              </td>
              <td className="px-3 py-2">
                <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                  {row.sourceType}
                </span>
              </td>
              <td className="px-3 py-2 text-center">
                <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                  {row.relationship}
                </span>
              </td>
              <td className="px-3 py-2 text-gray-900 font-medium truncate max-w-xs">
                {row.target}
              </td>
              <td className="px-3 py-2">
                <span className="inline-block px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                  {row.targetType}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {matrix.links.length > 20 && (
        <p className="text-xs text-gray-500 mt-3">
          Showing 20 of {matrix.links.length} total links
        </p>
      )}
    </div>
  );
});

TraceabilityMatrixTable.displayName = 'TraceabilityMatrixTable';

/**
 * TraceabilityVisualizer - Main component for interactive traceability visualization
 */
export const TraceabilityVisualizer: React.FC<TraceabilityVisualizerProps> = React.memo(
  ({ matrix, onNodeClick, onExport }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [selectedNode, setSelectedNode] = useState<TraceabilityNode | null>(null);

    // Build graph from matrix
    const graph = useMemo<TraceabilityGraph>(() => {
      const nodes: TraceabilityNode[] = [];
      const nodeMap = new Map<string, TraceabilityNode>();

      // Add requirement nodes
      matrix.requirements.forEach((desc, id) => {
        const node: TraceabilityNode = {
          id,
          label: desc,
          type: 'requirement',
          level: 0,
          isOrphaned: matrix.orphans.includes(id),
        };
        nodes.push(node);
        nodeMap.set(id, node);
      });

      // Add design element nodes
      matrix.designElements.forEach((desc, id) => {
        const node: TraceabilityNode = {
          id,
          label: desc,
          type: 'design-element',
          level: 1,
          isOrphaned: matrix.orphans.includes(id),
        };
        nodes.push(node);
        nodeMap.set(id, node);
      });

      // Add task nodes
      matrix.tasks.forEach((desc, id) => {
        const node: TraceabilityNode = {
          id,
          label: desc,
          type: 'task',
          level: 2,
          isOrphaned: matrix.orphans.includes(id),
        };
        nodes.push(node);
        nodeMap.set(id, node);
      });

      // Convert links to edges
      const edges = matrix.links.map(link => ({
        source: link.sourceId,
        target: link.targetId,
        relationship: link.relationship,
      }));

      return { nodes, edges };
    }, [matrix]);

    const handleNodeClick = useCallback(
      (node: TraceabilityNode) => {
        setSelectedNode(node);
        onNodeClick(node);
      },
      [onNodeClick]
    );

    const handleExport = useCallback(
      (format: 'svg' | 'json') => {
        onExport(format);
      },
      [onExport]
    );

    return (
      <div className="space-y-4">
        {/* Header with controls */}
        <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
          <h2 className="text-lg font-bold text-gray-900">Traceability Visualizer</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExport('json')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
            <button
              onClick={() => handleExport('svg')}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Export SVG
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-900 rounded text-sm font-medium transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Coverage statistics */}
        <CoverageStats matrix={matrix} graph={graph} />

        {/* Main content */}
        <div className={`grid gap-4 ${isExpanded ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
          {/* Dependency graph */}
          <DependencyGraph graph={graph} onNodeClick={handleNodeClick} />

          {/* Orphaned items */}
          <OrphanedItems orphans={matrix.orphans} onItemClick={handleNodeClick} />
        </div>

        {/* Traceability matrix table */}
        <TraceabilityMatrixTable matrix={matrix} onNodeClick={handleNodeClick} />

        {/* Selected node details */}
        {selectedNode && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Selected Node</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">ID</p>
                <p className="font-mono text-gray-900">{selectedNode.id}</p>
              </div>
              <div>
                <p className="text-gray-600">Type</p>
                <p className="font-semibold text-gray-900">{selectedNode.type}</p>
              </div>
              <div>
                <p className="text-gray-600">Label</p>
                <p className="font-semibold text-gray-900">{selectedNode.label}</p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
                <p
                  className={`font-semibold ${selectedNode.isOrphaned ? 'text-red-600' : 'text-green-600'}`}
                >
                  {selectedNode.isOrphaned ? 'Orphaned' : 'Linked'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

TraceabilityVisualizer.displayName = 'TraceabilityVisualizer';
