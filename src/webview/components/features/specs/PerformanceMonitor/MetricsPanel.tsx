/**
 * Metrics Panel Component
 * Displays detailed metrics in a table format
 */

import React from 'react';

export interface MetricsPanelProps {
  title: string;
  metrics: Record<string, string | number>;
}

/**
 * Metrics Panel - Displays metrics in a table
 */
export const MetricsPanel: React.FC<MetricsPanelProps> = ({ title, metrics }) => {
  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-vscode-fg mb-3">{title}</h3>

      <div className="bg-vscode-bg-secondary rounded border border-vscode-border overflow-hidden">
        <table className="w-full text-sm">
          <tbody>
            {Object.entries(metrics).map(([key, value], index) => (
              <tr
                key={key}
                className={`border-b border-vscode-border last:border-b-0 ${
                  index % 2 === 0 ? 'bg-vscode-bg' : 'bg-vscode-bg-secondary'
                }`}
              >
                <td className="px-4 py-2 text-vscode-fg-muted font-medium">{key}</td>
                <td className="px-4 py-2 text-vscode-fg text-right font-semibold">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
