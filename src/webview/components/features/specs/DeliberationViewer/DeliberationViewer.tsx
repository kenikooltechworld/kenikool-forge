import { Approach, Risk } from '@/core/intelligent-spec-system-v2/types';
import { AlertTriangle, CheckCircle, ChevronDown, TrendingUp, Zap } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  AlternativeApproachesProps,
  ApproachCardProps,
  DecisionSummaryProps,
  DeliberationViewerProps,
  RiskAssessmentProps,
  ThinkingStepProps,
} from './DeliberationViewer.types';

/**
 * ThinkingStep - Expandable chain-of-thought reasoning step
 */
const ThinkingStep: React.FC<ThinkingStepProps> = React.memo(
  ({ step, index, isExpanded, onToggle }) => {
    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <button
          onClick={onToggle}
          className="w-full p-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
          aria-expanded={isExpanded}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-xs font-semibold text-blue-700">{index + 1}</span>
            </div>
            <p className="text-sm font-medium text-gray-900 truncate">{step.substring(0, 60)}...</p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-gray-500 transition-transform flex-shrink-0 ${
              isExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isExpanded && (
          <div className="px-3 py-3 bg-gray-50 border-t border-gray-200">
            <p className="text-sm text-gray-700 leading-relaxed">{step}</p>
          </div>
        )}
      </div>
    );
  }
);

ThinkingStep.displayName = 'ThinkingStep';

/**
 * RiskAssessment - Visualizes risks and mitigations
 */
const RiskAssessment: React.FC<RiskAssessmentProps> = React.memo(({ risks, mitigations }) => {
  const risksByLevel = useMemo(() => {
    const grouped = new Map<string, Risk[]>();
    risks.forEach(risk => {
      const level = risk.severity;
      if (!grouped.has(level)) grouped.set(level, []);
      grouped.get(level)!.push(risk);
    });
    return grouped;
  }, [risks]);

  const severityConfig = {
    critical: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-700',
      icon: 'text-red-600',
    },
    high: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      text: 'text-orange-700',
      icon: 'text-orange-600',
    },
    medium: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      text: 'text-yellow-700',
      icon: 'text-yellow-600',
    },
    low: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-700',
      icon: 'text-blue-600',
    },
  };

  return (
    <div className="space-y-3">
      {Array.from(risksByLevel.entries()).map(([level, levelRisks]) => {
        const config = severityConfig[level as keyof typeof severityConfig] || severityConfig.low;

        return (
          <div key={level} className={`p-3 rounded-lg border ${config.bg} ${config.border}`}>
            <h4 className={`font-semibold text-sm mb-2 ${config.text} capitalize`}>
              {level} Severity
            </h4>
            <div className="space-y-2">
              {levelRisks.map((risk, idx) => (
                <div key={idx} className="text-sm">
                  <p className={`font-medium ${config.text}`}>{risk.description}</p>
                  {mitigations.has(risk.id) && (
                    <div className="mt-1 ml-3 space-y-1">
                      {mitigations.get(risk.id)!.map((mitigation, midx) => (
                        <p key={midx} className="text-xs text-gray-600 flex items-start gap-2">
                          <span className="text-green-600 mt-0.5">[CHECK]</span>
                          <span>{mitigation}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {risks.length === 0 && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-sm text-green-700 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            No significant risks identified
          </p>
        </div>
      )}
    </div>
  );
});

RiskAssessment.displayName = 'RiskAssessment';

/**
 * ApproachCard - Individual approach with pros/cons
 */
const ApproachCard: React.FC<ApproachCardProps> = React.memo(
  ({ approach, isSelected, onSelect }) => {
    return (
      <button
        onClick={onSelect}
        className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
          isSelected
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
        }`}
        aria-pressed={isSelected}
      >
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-900">{approach.name}</h3>
          <p className="text-sm text-gray-600">{approach.description}</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-green-700 mb-1">Pros</p>
              <ul className="space-y-1">
                {approach.pros.slice(0, 2).map((pro, idx) => (
                  <li key={idx} className="text-xs text-gray-600 flex items-start gap-1.5">
                    <span className="text-green-600 mt-0.5">+</span>
                    <span>{pro}</span>
                  </li>
                ))}
                {approach.pros.length > 2 && (
                  <li className="text-xs text-gray-500 italic">+{approach.pros.length - 2} more</li>
                )}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-red-700 mb-1">Cons</p>
              <ul className="space-y-1">
                {approach.cons.slice(0, 2).map((con, idx) => (
                  <li key={idx} className="text-xs text-gray-600 flex items-start gap-1.5">
                    <span className="text-red-600 mt-0.5">−</span>
                    <span>{con}</span>
                  </li>
                ))}
                {approach.cons.length > 2 && (
                  <li className="text-xs text-gray-500 italic">−{approach.cons.length - 2} more</li>
                )}
              </ul>
            </div>
          </div>

          {approach.tradeoffs && approach.tradeoffs.length > 0 && (
            <div className="pt-2 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-700 mb-1">Tradeoffs</p>
              <div className="space-y-1">
                {approach.tradeoffs.slice(0, 2).map((tradeoff, idx) => (
                  <p key={idx} className="text-xs text-gray-600">
                    <span className="font-medium">{tradeoff.aspect}:</span> {tradeoff.description}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </button>
    );
  }
);

ApproachCard.displayName = 'ApproachCard';

/**
 * DecisionSummary - Final decision with confidence score
 */
const DecisionSummary: React.FC<DecisionSummaryProps> = React.memo(
  ({ selectedApproach, confidenceScore, reasoning }) => {
    const confidenceColor =
      confidenceScore >= 0.8
        ? 'text-green-600'
        : confidenceScore >= 0.6
          ? 'text-yellow-600'
          : 'text-orange-600';

    return (
      <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-gray-900">Final Decision</h3>
              <p className="text-sm text-gray-600 mt-1">{selectedApproach.name}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-600 mb-1">Confidence</p>
              <p className={`text-2xl font-bold ${confidenceColor}`}>
                {(confidenceScore * 100).toFixed(0)}%
              </p>
            </div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                confidenceScore >= 0.8
                  ? 'bg-green-500'
                  : confidenceScore >= 0.6
                    ? 'bg-yellow-500'
                    : 'bg-orange-500'
              }`}
              style={{ width: `${confidenceScore * 100}%` }}
            />
          </div>

          <div className="pt-2 border-t border-blue-200">
            <p className="text-xs font-semibold text-gray-700 mb-1">Reasoning</p>
            <p className="text-sm text-gray-700 leading-relaxed">{reasoning}</p>
          </div>
        </div>
      </div>
    );
  }
);

DecisionSummary.displayName = 'DecisionSummary';

/**
 * AlternativeApproaches - Comparison of all approaches
 */
const AlternativeApproaches: React.FC<AlternativeApproachesProps> = React.memo(
  ({ approaches, selectedApproachId, onApproachSelect }) => {
    return (
      <div className="space-y-3">
        {approaches.map(approach => (
          <ApproachCard
            key={approach.id}
            approach={approach}
            isSelected={approach.id === selectedApproachId}
            onSelect={() => onApproachSelect(approach)}
          />
        ))}
      </div>
    );
  }
);

AlternativeApproaches.displayName = 'AlternativeApproaches';

/**
 * DeliberationViewer - Main component showing chain-of-thought reasoning
 */
export const DeliberationViewer: React.FC<DeliberationViewerProps> = React.memo(
  ({ deliberation, onApproachSelect, isLoading = false }) => {
    const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set([0]));
    const [selectedApproach, setSelectedApproach] = useState<Approach>(
      deliberation.selectedApproach
    );

    const toggleStep = useCallback((index: number) => {
      setExpandedSteps(prev => {
        const next = new Set(prev);
        if (next.has(index)) {
          next.delete(index);
        } else {
          next.add(index);
        }
        return next;
      });
    }, []);

    const handleApproachSelect = useCallback(
      (approach: Approach) => {
        setSelectedApproach(approach);
        onApproachSelect?.(approach);
      },
      [onApproachSelect]
    );

    const riskMitigationMap = useMemo(() => {
      const map = new Map<string, string[]>();
      deliberation.risks.forEach(risk => {
        const mitigations = deliberation.mitigations
          .filter(m => m.riskId === risk.id)
          .map(m => m.strategy);
        if (mitigations.length > 0) {
          map.set(risk.id, mitigations);
        }
      });
      return map;
    }, [deliberation.risks, deliberation.mitigations]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Zap className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Deliberating approaches...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6 h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Deliberation Analysis</h2>
        </div>

        {/* Chain of Thought */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Chain of Thought</h3>
          <div className="space-y-2">
            {deliberation.thinkingSteps.map((step, idx) => (
              <ThinkingStep
                key={idx}
                step={step}
                index={idx}
                isExpanded={expandedSteps.has(idx)}
                onToggle={() => toggleStep(idx)}
              />
            ))}
          </div>
        </div>

        {/* Alternative Approaches */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Approaches Considered ({deliberation.approaches.length})
          </h3>
          <AlternativeApproaches
            approaches={deliberation.approaches}
            selectedApproachId={selectedApproach.id}
            onApproachSelect={handleApproachSelect}
          />
        </div>

        {/* Risk Assessment */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Risk Assessment
          </h3>
          <RiskAssessment risks={deliberation.risks} mitigations={riskMitigationMap} />
        </div>

        {/* Final Decision */}
        <div>
          <DecisionSummary
            selectedApproach={selectedApproach}
            confidenceScore={deliberation.confidenceScore}
            reasoning={deliberation.reasoning}
          />
        </div>
      </div>
    );
  }
);

DeliberationViewer.displayName = 'DeliberationViewer';
