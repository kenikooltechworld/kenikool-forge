/**
 * Model selector dropdown component
 *
 * Displays available AI models with status and allows selection
 * Implements Requirement 5.1: Display available models with descriptive labels
 * Implements Requirement 5.3: Show model status indicators with real-time health
 * Implements Requirement 5.5: Display model capabilities and recommended use cases
 */

import {
  AlertCircle,
  Check,
  ChevronDown,
  Code2,
  Cpu,
  ExternalLink,
  HelpCircle,
  Info,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { ModelSelectorProps } from './ModelSelector.types';

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models = [],
  activeModel,
  onModelSelect,
  onToggleFavorite,
  onReorderModels,
  onRefreshHealth,
  onModelHover,
  disabled = false,
  showHealthStatus = true,
  showPerformanceMetrics = false, // Changed to false by default
  showResourceUsage = false, // Changed to false by default
  allowReordering = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedModelId, setExpandedModelId] = useState<string | null>(null);
  const [showLimitations, setShowLimitations] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<'bottom' | 'top'>('bottom');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Calculate dropdown position based on available space
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;
      const dropdownHeight = 400; // Approximate max height of dropdown

      // Open upward if not enough space below
      setDropdownPosition(
        spaceBelow < dropdownHeight && spaceAbove > spaceBelow ? 'top' : 'bottom'
      );
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setExpandedModelId(null);
        setShowLimitations(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sort models: favorites first, then by custom order, then alphabetically
  const sortedModels = [...models].sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    if (a.customOrder !== undefined && b.customOrder !== undefined) {
      return a.customOrder - b.customOrder;
    }
    return a.name.localeCompare(b.name);
  });

  const currentModel = models.find(m => m.id === activeModel);

  /**
   * Get status color based on model availability
   */
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'available':
        return 'bg-status-success';
      case 'loading':
        return 'bg-status-loading animate-pulse';
      case 'error':
        return 'bg-status-error';
      case 'offline':
        return 'bg-status-offline';
      default:
        return 'bg-status-offline opacity-60';
    }
  };

  /**
   * Get status text for accessibility and display
   */
  const getStatusText = (status: string): string => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'loading':
        return 'Loading...';
      case 'error':
        return 'Error';
      case 'offline':
        return 'Offline';
      default:
        return 'Unknown';
    }
  };

  /**
   * Get icon for capability type
   */
  const getCapabilityIcon = (type: string): React.ReactNode => {
    switch (type) {
      case 'code-generation':
        return <Code2 size={12} className="text-capability-code" />;
      case 'reasoning':
        return <Lightbulb size={12} className="text-capability-reasoning" />;
      case 'analysis':
        return <Sparkles size={12} className="text-capability-analysis" />;
      case 'debugging':
        return <Zap size={12} className="text-capability-debugging" />;
      default:
        return <Cpu size={12} className="text-icon-muted" />;
    }
  };

  /**
   * Get capability level badge color
   */
  const getCapabilityLevelColor = (level: string): string => {
    switch (level) {
      case 'advanced':
        return 'badge-advanced';
      case 'intermediate':
        return 'badge-intermediate';
      case 'basic':
        return 'badge-basic';
      default:
        return 'badge-basic';
    }
  };

  /**
   * Handle model selection with confirmation
   */
  const handleModelSelection = (modelId: string): void => {
    if (modelId === activeModel) {
      setIsOpen(false);
      return;
    }

    onModelSelect(modelId);
    setIsOpen(false);
    setExpandedModelId(null);
  };

  /**
   * Toggle expanded view for model details
   */
  const toggleModelDetails = (modelId: string, event: React.MouseEvent): void => {
    event.stopPropagation();
    setExpandedModelId(expandedModelId === modelId ? null : modelId);
  };

  /**
   * Toggle limitations view
   */
  const toggleLimitations = (modelId: string, event: React.MouseEvent): void => {
    event.stopPropagation();
    setShowLimitations(showLimitations === modelId ? null : modelId);
  };

  /**
   * Handle favorite toggle
   */
  const handleToggleFavorite = (modelId: string, event: React.MouseEvent): void => {
    event.stopPropagation();
    onToggleFavorite?.(modelId);
  };

  /**
   * Handle refresh health check
   */
  const handleRefreshHealth = (modelId: string, event: React.MouseEvent): void => {
    event.stopPropagation();
    onRefreshHealth?.(modelId);
  };

  /**
   * Render performance rating stars
   */
  const renderPerformanceRating = (rating: number): React.ReactNode => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            size={10}
            className={star <= rating ? 'fill-icon-favorite text-icon-favorite' : 'text-icon-muted'}
          />
        ))}
      </div>
    );
  };

  /**
   * Render loading progress bar
   */
  const renderLoadingProgress = (progress: number, estimatedTime?: number): React.ReactNode => {
    return (
      <div className="mt-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-vscode opacity-60">Loading model...</span>
          {estimatedTime && (
            <span className="text-xs text-vscode opacity-50">~{estimatedTime}s remaining</span>
          )}
        </div>
        <div className="w-full h-1.5 bg-progress-track rounded-full overflow-hidden">
          <div
            className="h-full bg-progress transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-vscode opacity-50 mt-1">{progress}%</span>
      </div>
    );
  };

  /**
   * Render resource usage meters
   */
  const renderResourceUsage = (memory?: number, gpu?: number): React.ReactNode => {
    if (!memory && !gpu) return null;

    return (
      <div className="mt-2 space-y-1">
        {memory !== undefined && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-vscode opacity-60 w-16">Memory:</span>
            <div className="flex-1 h-1.5 bg-progress-track rounded-full overflow-hidden">
              <div
                className="h-full bg-capability-code transition-all duration-300"
                style={{ width: `${Math.min((memory / 1024) * 100, 100)}%` }}
              />
            </div>
            <span className="text-xs text-vscode opacity-50 w-16 text-right">{memory}MB</span>
          </div>
        )}
        {gpu !== undefined && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-vscode opacity-60 w-16">GPU:</span>
            <div className="flex-1 h-1.5 bg-progress-track rounded-full overflow-hidden">
              <div
                className="h-full bg-status-success transition-all duration-300"
                style={{ width: `${gpu}%` }}
              />
            </div>
            <span className="text-xs text-vscode opacity-50 w-16 text-right">{gpu}%</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        ref={buttonRef}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-vscode bg-vscode hover:bg-vscode-hover transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-kf-primary focus:ring-opacity-50"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Select AI Model"
      >
        {disabled ? (
          <Loader2 size={14} className="animate-spin text-kf-primary" />
        ) : (
          <span
            className={`w-2 h-2 rounded-full ${getStatusColor(currentModel?.status || 'offline')}`}
            aria-label={getStatusText(currentModel?.status || 'offline')}
          />
        )}
        <span className="text-sm text-vscode font-medium">
          {currentModel?.name || 'Select Model'}
        </span>
        <ChevronDown
          size={14}
          className={`text-vscode opacity-60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={`absolute left-0 mt-2 w-96 rounded-lg border border-vscode bg-vscode shadow-xl z-50 overflow-hidden animate-in fade-in duration-200 ${
            dropdownPosition === 'top'
              ? 'bottom-full mb-2 slide-in-from-bottom-2'
              : 'top-full slide-in-from-top-2'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-vscode bg-vscode-hover">
            <div className="flex items-center justify-between">
              <span className="text-xs text-vscode opacity-70 uppercase tracking-wide font-semibold">
                Available Models
              </span>
              {showHealthStatus && (
                <span className="text-xs text-vscode opacity-50">
                  {models.filter(m => m.status === 'available').length} / {models.length} online
                </span>
              )}
            </div>
          </div>

          {/* Model List */}
          <ul className="max-h-96 overflow-y-auto" role="listbox" aria-label="AI Models">
            {sortedModels.length === 0 ? (
              <li className="p-4 text-center text-sm text-vscode opacity-60">
                No models available
              </li>
            ) : (
              sortedModels.map(model => (
                <li
                  key={model.id}
                  onClick={() => handleModelSelection(model.id)}
                  onMouseEnter={() => onModelHover?.(model.id)}
                  className={`border-b border-vscode last:border-b-0 cursor-pointer transition-colors duration-150 ${
                    model.id === activeModel
                      ? 'bg-kf-primary bg-opacity-10'
                      : 'hover:bg-vscode-hover'
                  }`}
                  role="option"
                  aria-selected={model.id === activeModel}
                >
                  {/* Model Header */}
                  <div className="flex items-start gap-3 p-4">
                    {/* Status Indicator & Actions */}
                    <div className="flex flex-col items-center gap-1 pt-1">
                      <span
                        className={`w-3 h-3 rounded-full ${getStatusColor(model.status || 'offline')}`}
                        aria-label={getStatusText(model.status || 'offline')}
                        title={getStatusText(model.status || 'offline')}
                      />
                      {model.status === 'error' && model.errorDetails && (
                        <AlertCircle
                          size={12}
                          className="text-status-error"
                          aria-label="Error"
                          title={model.errorDetails}
                        />
                      )}
                      {/* Favorite Star */}
                      {onToggleFavorite && (
                        <button
                          onClick={e => handleToggleFavorite(model.id, e)}
                          className="mt-1 hover:scale-110 transition-transform focus:outline-none"
                          aria-label={
                            model.isFavorite ? 'Remove from favorites' : 'Add to favorites'
                          }
                          title={model.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          <Star
                            size={12}
                            className={
                              model.isFavorite
                                ? 'fill-icon-favorite text-icon-favorite'
                                : 'text-icon-muted hover:text-icon-favorite'
                            }
                          />
                        </button>
                      )}
                      {/* Refresh Health */}
                      {onRefreshHealth && model.status !== 'loading' && (
                        <button
                          onClick={e => handleRefreshHealth(model.id, e)}
                          className="mt-1 hover:scale-110 transition-transform focus:outline-none"
                          aria-label="Refresh health status"
                          title="Refresh health status"
                        >
                          <RefreshCw size={12} className="text-icon-muted hover:text-kf-primary" />
                        </button>
                      )}
                    </div>

                    {/* Model Info */}
                    <div className="flex-1 min-w-0">
                      {/* Name, Active Indicator */}
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-semibold text-vscode">{model.name}</span>
                        {model.id === activeModel && (
                          <Check size={14} className="text-kf-primary" aria-label="Active model" />
                        )}
                      </div>

                      {/* Description */}
                      <p className="text-xs text-vscode opacity-70 mb-2 line-clamp-2">
                        {model.description}
                      </p>

                      {/* Performance Metrics */}
                      {showPerformanceMetrics && model.performance && (
                        <div className="mb-2 p-2 bg-vscode-hover rounded-md">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-vscode opacity-60">Speed:</span>
                                {renderPerformanceRating(model.performance.speed)}
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-vscode opacity-60">Quality:</span>
                                {renderPerformanceRating(model.performance.quality)}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-vscode opacity-60 mb-1">
                                Avg Response: {model.performance.averageResponseTime}ms
                              </div>
                              <div className="text-xs text-vscode opacity-60">
                                Success: {(model.performance.successRate * 100).toFixed(1)}%
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Loading Progress */}
                      {model.status === 'loading' &&
                        model.loadingProgress !== undefined &&
                        renderLoadingProgress(model.loadingProgress, model.estimatedLoadTime)}

                      {/* Resource Usage */}
                      {showResourceUsage &&
                        model.resourceUsage &&
                        renderResourceUsage(model.resourceUsage.memory, model.resourceUsage.gpu)}

                      {/* Capabilities */}
                      {model.capabilities && model.capabilities.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {model.capabilities.map((capability, index) => (
                            <span
                              key={index}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getCapabilityLevelColor(capability.level)}`}
                              title={`${capability.type}: ${capability.level}`}
                            >
                              {getCapabilityIcon(capability.type)}
                              <span className="capitalize">
                                {capability.type.replace('-', ' ')}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Context Window and Max Tokens */}
                      <div className="flex items-center gap-3 text-xs text-vscode opacity-50 mb-2">
                        <span title="Context Window">
                          Context: {model.contextWindow?.toLocaleString() || 'N/A'}
                        </span>
                        <span className="text-vscode opacity-30">•</span>
                        <span title="Maximum Tokens">
                          Max: {model.maxTokens?.toLocaleString() || 'N/A'}
                        </span>
                      </div>

                      {/* Limitations & Constraints */}
                      {model.limitations && (
                        <div className="mb-2">
                          <button
                            onClick={e => toggleLimitations(model.id, e)}
                            className="text-xs text-status-warning hover:underline focus:outline-none flex items-center gap-1"
                            aria-expanded={showLimitations === model.id}
                          >
                            <AlertCircle size={10} />
                            {showLimitations === model.id ? 'Hide limitations' : 'View limitations'}
                          </button>

                          {showLimitations === model.id && (
                            <div className="mt-2 p-2 bg-vscode-hover border border-status-warning border-opacity-30 rounded-md animate-in fade-in slide-in-from-top-1 duration-150">
                              <p className="text-xs text-vscode opacity-70 font-semibold mb-1">
                                Limitations:
                              </p>
                              <ul className="space-y-1">
                                {model.limitations.constraints.map((constraint, index) => (
                                  <li
                                    key={index}
                                    className="text-xs text-vscode opacity-60 flex items-start gap-1"
                                  >
                                    <span className="text-status-warning mt-0.5">⚠</span>
                                    <span>{constraint}</span>
                                  </li>
                                ))}
                              </ul>
                              {model.limitations.rateLimit && (
                                <p className="text-xs text-vscode opacity-60 mt-2">
                                  Rate Limit: {model.limitations.rateLimit}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Recommended Use Cases (Expandable) */}
                      {model.recommendedUse && model.recommendedUse.length > 0 && (
                        <div className="mt-2">
                          <button
                            onClick={e => toggleModelDetails(model.id, e)}
                            className="text-xs text-kf-primary hover:underline focus:outline-none"
                            aria-expanded={expandedModelId === model.id}
                          >
                            {expandedModelId === model.id
                              ? 'Hide details'
                              : 'Show details & documentation'}
                          </button>

                          {expandedModelId === model.id && (
                            <div className="mt-2 p-2 bg-vscode-hover rounded-md animate-in fade-in slide-in-from-top-1 duration-150">
                              <p className="text-xs text-vscode opacity-70 font-semibold mb-1">
                                Best for:
                              </p>
                              <ul className="space-y-1 mb-3">
                                {model.recommendedUse.map((useCase, index) => (
                                  <li
                                    key={index}
                                    className="text-xs text-vscode opacity-60 flex items-start gap-1"
                                  >
                                    <span className="text-kf-primary mt-0.5">•</span>
                                    <span>{useCase}</span>
                                  </li>
                                ))}
                              </ul>

                              {/* Documentation Links in Expandable Section */}
                              {model.documentation && (
                                <div className="pt-2 border-t border-vscode">
                                  <p className="text-xs text-vscode opacity-70 font-semibold mb-2">
                                    Documentation:
                                  </p>
                                  <div className="flex flex-col gap-1">
                                    {model.documentation.docsUrl && (
                                      <a
                                        href={model.documentation.docsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={e => e.stopPropagation()}
                                        className="text-xs text-kf-primary hover:underline flex items-center gap-1"
                                      >
                                        <ExternalLink size={10} />
                                        View Documentation
                                      </a>
                                    )}
                                    {model.documentation.helpUrl && (
                                      <a
                                        href={model.documentation.helpUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={e => e.stopPropagation()}
                                        className="text-xs text-kf-primary hover:underline flex items-center gap-1"
                                      >
                                        <HelpCircle size={10} />
                                        Get Help & Support
                                      </a>
                                    )}
                                    {model.documentation.benchmarkUrl && (
                                      <a
                                        href={model.documentation.benchmarkUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={e => e.stopPropagation()}
                                        className="text-xs text-kf-primary hover:underline flex items-center gap-1"
                                      >
                                        <Info size={10} />
                                        View Benchmarks
                                      </a>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Error Details */}
                      {model.status === 'error' && model.errorDetails && (
                        <div className="mt-2 p-2 bg-vscode-hover border border-status-error border-opacity-30 rounded-md">
                          <p className="text-xs text-status-error">
                            <strong>Error:</strong> {model.errorDetails}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>

          {/* Footer with Help Text */}
          <div className="px-4 py-2 border-t border-vscode bg-vscode-hover">
            <p className="text-xs text-vscode opacity-50 text-center">
              Click a model to switch • Conversation history will be preserved
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
