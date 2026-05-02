/**
 * Alerts Panel Component
 * Displays performance alerts and warnings
 */

import React from 'react';

export interface Alert {
  timestamp: Date;
  threshold: {
    name: string;
    severity: 'warning' | 'error' | 'critical';
  };
  currentValue: number;
  message: string;
}

export interface AlertsPanelProps {
  alerts: Alert[];
}

/**
 * Alerts Panel - Displays performance alerts
 */
export const AlertsPanel: React.FC<AlertsPanelProps> = ({ alerts }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-400 bg-red-500/10';
      case 'error':
        return 'text-orange-400 bg-orange-500/10';
      case 'warning':
        return 'text-yellow-400 bg-yellow-500/10';
      default:
        return 'text-blue-400 bg-blue-500/10';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '[WARNING]';
      case 'error':
        return '[X]';
      case 'warning':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  if (alerts.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-4xl mb-2">[OK]</div>
          <div className="text-vscode-fg font-medium">No alerts</div>
          <div className="text-vscode-fg-muted text-sm">
            Performance is within normal parameters
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="space-y-3">
        {alerts.map((alert, index) => (
          <div
            key={index}
            className={`rounded border border-current p-4 ${getSeverityColor(
              alert.threshold.severity
            )}`}
          >
            <div className="flex items-start gap-3">
              <span className="text-lg flex-shrink-0">
                {getSeverityIcon(alert.threshold.severity)}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold">{alert.threshold.name}</div>
                <div className="text-sm opacity-90 mt-1">{alert.message}</div>
                <div className="text-xs opacity-75 mt-2">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
