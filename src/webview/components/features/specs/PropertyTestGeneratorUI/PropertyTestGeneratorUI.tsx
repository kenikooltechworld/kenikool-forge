/**
 * PropertyTestGeneratorUI Component
 * Displays property test generation results and generated test code
 */

import { ChevronDown, ChevronUp, Code2, Zap } from 'lucide-react';
import React from 'react';
import { Button } from '../../../ui/Button';
import { CorrectnessProperty, PropertyTestGeneratorUIProps } from './PropertyTestGeneratorUI.types';

export class PropertyTestGeneratorUI extends React.Component<PropertyTestGeneratorUIProps> {
  private _expandedProperties: Set<string> = new Set();

  constructor(props: PropertyTestGeneratorUIProps) {
    super(props);
    this.state = {
      expandedProperties: new Set(),
    };
  }

  private _toggleProperty = (propertyId: string): void => {
    const expanded = new Set(this._expandedProperties);
    if (expanded.has(propertyId)) {
      expanded.delete(propertyId);
    } else {
      expanded.add(propertyId);
    }
    this._expandedProperties = expanded;
    this.forceUpdate();
  };

  private _renderProperty = (property: CorrectnessProperty): React.ReactNode => {
    const isExpanded = this._expandedProperties.has(property.id);

    return (
      <div key={property.id} className="border border-vscode-border rounded overflow-hidden">
        <button
          onClick={() => this._toggleProperty(property.id)}
          className="w-full px-4 py-3 flex items-center justify-between hover:bg-vscode-hover transition-colors"
        >
          <div className="flex items-center gap-2 flex-1 text-left">
            <Code2 className="w-4 h-4 text-kf-primary shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-vscode-foreground truncate">
                {property.name}
              </h3>
              <p className="text-xs text-vscode-foreground-secondary truncate">
                {property.description}
              </p>
            </div>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-vscode-foreground shrink-0 ml-2" />
          ) : (
            <ChevronDown className="w-4 h-4 text-vscode-foreground shrink-0 ml-2" />
          )}
        </button>

        {isExpanded && (
          <div className="px-4 py-3 bg-vscode-background-secondary border-t border-vscode-border space-y-3">
            {/* Specification */}
            <div>
              <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide">
                Specification
              </p>
              <p className="text-sm text-vscode-foreground mt-1 font-mono bg-vscode-background px-2 py-1 rounded">
                {property.specification}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  render(): React.ReactNode {
    const { specId, isLoading, properties, testFileContent, onGenerate, onClose } = this.props;

    return (
      <div className="flex flex-col h-full bg-vscode-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-kf-primary" />
            <h2 className="text-lg font-semibold text-vscode-foreground">
              Generate Property Tests
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-vscode-foreground-secondary hover:text-vscode-foreground transition-colors"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="inline-block animate-spin mb-3">
                  <Zap className="w-6 h-6 text-kf-primary" />
                </div>
                <p className="text-vscode-foreground-secondary">Generating property tests...</p>
              </div>
            </div>
          ) : properties && properties.length > 0 ? (
            <div className="space-y-2 p-4">
              {/* Summary */}
              <div className="mb-4 p-3 bg-vscode-background-secondary rounded border border-vscode-border">
                <p className="text-sm font-medium text-vscode-foreground">
                  Generated {properties.length} correctness propert
                  {properties.length !== 1 ? 'ies' : 'y'}
                </p>
              </div>

              {/* Properties List */}
              <div className="space-y-2">
                {properties.map((property, idx) => (
                  <div key={idx}>{this._renderProperty(property)}</div>
                ))}
              </div>

              {/* Test File Content */}
              {testFileContent && (
                <div className="mt-4 p-3 bg-vscode-background-secondary rounded border border-vscode-border">
                  <p className="text-xs font-semibold text-vscode-foreground-secondary uppercase tracking-wide mb-2">
                    Generated Test File
                  </p>
                  <pre className="text-xs text-vscode-foreground overflow-x-auto max-h-48 bg-vscode-background p-2 rounded">
                    {testFileContent}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Code2 className="w-12 h-12 text-vscode-foreground-secondary/30 mx-auto mb-3" />
                <p className="text-vscode-foreground-secondary">No properties generated</p>
                <p className="text-xs text-vscode-foreground-secondary/70 mt-1">
                  Click "Generate" to create property tests from requirements
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-vscode-border flex gap-2">
          <Button
            onClick={() => onGenerate(specId, 'requirements.md')}
            disabled={isLoading}
            className="flex-1"
            variant="primary"
          >
            {isLoading ? 'Generating...' : 'Generate Tests'}
          </Button>
          <Button onClick={onClose} variant="secondary" className="flex-1">
            Close
          </Button>
        </div>
      </div>
    );
  }
}
