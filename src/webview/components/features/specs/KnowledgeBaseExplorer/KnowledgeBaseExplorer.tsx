import { Knowledge, KnowledgeType } from '@/core/intelligent-spec-system-v2/types';
import { BookOpen, ChevronRight, Network, Search } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';
import {
  KnowledgeBaseExplorerProps,
  KnowledgeDetailsProps,
  KnowledgeItemProps,
  KnowledgeRelationshipsProps,
  SemanticSearchProps,
  TaxonomyTreeProps,
} from './KnowledgeBaseExplorer.types';

/**
 * KnowledgeItem - Individual knowledge entry
 */
const KnowledgeItem: React.FC<KnowledgeItemProps> = React.memo(
  ({ knowledge, isSelected, onSelect }) => {
    const typeConfig: Record<KnowledgeType, { icon: React.ReactNode; color: string }> = {
      [KnowledgeType.CONCEPT]: { icon: '💡', color: 'bg-blue-100 text-blue-700' },
      [KnowledgeType.PATTERN]: { icon: '🔄', color: 'bg-purple-100 text-purple-700' },
      [KnowledgeType.BEST_PRACTICE]: { icon: '⭐', color: 'bg-green-100 text-green-700' },
      [KnowledgeType.ANTI_PATTERN]: { icon: '[WARNING]', color: 'bg-red-100 text-red-700' },
      [KnowledgeType.TOOL]: { icon: '🔧', color: 'bg-orange-100 text-orange-700' },
      [KnowledgeType.FRAMEWORK]: { icon: '📦', color: 'bg-indigo-100 text-indigo-700' },
    };

    const config = typeConfig[knowledge.type];

    return (
      <button
        onClick={onSelect}
        className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
          isSelected
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
        }`}
        aria-pressed={isSelected}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <span className="text-lg flex-shrink-0">{config.icon}</span>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900 truncate">{knowledge.title}</h4>
                <p className="text-xs text-gray-500 truncate">{knowledge.type}</p>
              </div>
            </div>
            <div className={`px-2 py-1 rounded text-xs font-medium flex-shrink-0 ${config.color}`}>
              {(knowledge.confidence * 100).toFixed(0)}%
            </div>
          </div>

          <p className="text-sm text-gray-600 line-clamp-2">{knowledge.description}</p>

          {knowledge.tags && knowledge.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {knowledge.tags.slice(0, 3).map((tag, idx) => (
                <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">
                  {tag}
                </span>
              ))}
              {knowledge.tags.length > 3 && (
                <span className="px-2 py-0.5 text-gray-600 text-xs">
                  +{knowledge.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </button>
    );
  }
);

KnowledgeItem.displayName = 'KnowledgeItem';

/**
 * TaxonomyTree - Hierarchical knowledge organization
 */
const TaxonomyTree: React.FC<TaxonomyTreeProps> = React.memo(
  ({ knowledge, selectedId, onSelect }) => {
    const [expandedTypes, setExpandedTypes] = useState<Set<KnowledgeType>>(
      new Set(Object.values(KnowledgeType))
    );

    const toggleType = useCallback((type: KnowledgeType) => {
      setExpandedTypes(prev => {
        const next = new Set(prev);
        if (next.has(type)) {
          next.delete(type);
        } else {
          next.add(type);
        }
        return next;
      });
    }, []);

    const groupedByType = useMemo(() => {
      const grouped = new Map<KnowledgeType, Knowledge[]>();
      knowledge.forEach(k => {
        if (!grouped.has(k.type)) grouped.set(k.type, []);
        grouped.get(k.type)!.push(k);
      });
      return grouped;
    }, [knowledge]);

    return (
      <div className="space-y-2">
        {Array.from(groupedByType.entries()).map(([type, items]) => (
          <div key={type}>
            <button
              onClick={() => toggleType(type)}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded transition-colors"
            >
              <ChevronRight
                className={`w-4 h-4 transition-transform ${expandedTypes.has(type) ? 'rotate-90' : ''}`}
              />
              <span className="text-sm font-medium text-gray-900">{type}</span>
              <span className="ml-auto text-xs text-gray-500">{items.length}</span>
            </button>

            {expandedTypes.has(type) && (
              <div className="ml-4 space-y-1">
                {items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item)}
                    className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors ${
                      selectedId === item.id
                        ? 'bg-blue-100 text-blue-900 font-medium'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }
);

TaxonomyTree.displayName = 'TaxonomyTree';

/**
 * KnowledgeRelationships - Shows connections between knowledge items
 */
const KnowledgeRelationships: React.FC<KnowledgeRelationshipsProps> = React.memo(
  ({ relationships, selectedKnowledgeId, knowledgeMap }) => {
    const relatedRelationships = useMemo(
      () =>
        relationships.filter(
          r => r.sourceId === selectedKnowledgeId || r.targetId === selectedKnowledgeId
        ),
      [relationships, selectedKnowledgeId]
    );

    if (relatedRelationships.length === 0) {
      return <div className="p-3 text-center text-gray-500 text-sm">No relationships found</div>;
    }

    return (
      <div className="space-y-2">
        {relatedRelationships.map((rel, idx) => {
          const otherKnowledgeId =
            rel.sourceId === selectedKnowledgeId ? rel.targetId : rel.sourceId;
          const otherKnowledge = knowledgeMap.get(otherKnowledgeId);

          if (!otherKnowledge) return null;

          return (
            <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-200 text-xs">
              <p className="font-medium text-gray-900 mb-1">{rel.type}</p>
              <p className="text-gray-600 truncate">{otherKnowledge.title}</p>
            </div>
          );
        })}
      </div>
    );
  }
);

KnowledgeRelationships.displayName = 'KnowledgeRelationships';

/**
 * SemanticSearch - Search interface for knowledge base
 */
const SemanticSearch: React.FC<SemanticSearchProps> = React.memo(
  ({ onSearch, results, isSearching }) => {
    const [query, setQuery] = useState('');

    const handleSearch = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setQuery(value);
        onSearch(value);
      },
      [onSearch]
    );

    return (
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={handleSearch}
            placeholder="Search knowledge base..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Search knowledge base"
          />
        </div>

        {isSearching && <div className="p-2 text-center text-gray-500 text-sm">Searching...</div>}

        {!isSearching && query && results.length === 0 && (
          <div className="p-2 text-center text-gray-500 text-sm">No results found</div>
        )}

        {!isSearching && results.length > 0 && (
          <div className="space-y-1">
            {results.slice(0, 5).map(result => (
              <div
                key={result.id}
                className="p-2 bg-blue-50 rounded border border-blue-200 text-xs"
              >
                <p className="font-medium text-gray-900">{result.title}</p>
                <p className="text-gray-600 truncate">{result.description}</p>
              </div>
            ))}
            {results.length > 5 && (
              <p className="text-xs text-gray-500 text-center">
                +{results.length - 5} more results
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
);

SemanticSearch.displayName = 'SemanticSearch';

/**
 * KnowledgeDetails - Detailed view of selected knowledge
 */
const KnowledgeDetails: React.FC<KnowledgeDetailsProps> = React.memo(
  ({ knowledge, relationships, relatedKnowledge }) => {
    return (
      <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">{knowledge.title}</h3>
          <p className="text-sm text-gray-700">{knowledge.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-semibold text-gray-700 mb-1">Confidence</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-gray-300 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${knowledge.confidence * 100}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-gray-900">
                {(knowledge.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-700 mb-1">Type</p>
            <p className="text-xs text-gray-900">{knowledge.type}</p>
          </div>
        </div>

        {knowledge.tags && knowledge.tags.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-700 mb-2">Tags</p>
            <div className="flex flex-wrap gap-1">
              {knowledge.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 bg-white border border-gray-300 text-gray-700 text-xs rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {relatedKnowledge.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-700 mb-2">Related Knowledge</p>
            <div className="space-y-1">
              {relatedKnowledge.slice(0, 3).map(related => (
                <p key={related.id} className="text-xs text-gray-600">
                  • {related.title}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

KnowledgeDetails.displayName = 'KnowledgeDetails';

/**
 * KnowledgeBaseExplorer - Main component for exploring knowledge base
 */
export const KnowledgeBaseExplorer: React.FC<KnowledgeBaseExplorerProps> = React.memo(
  ({ knowledge, relationships, onKnowledgeSelect, isLoading = false }) => {
    const [selectedKnowledgeId, setSelectedKnowledgeId] = useState<string | null>(
      knowledge[0]?.id || null
    );
    const [searchResults, setSearchResults] = useState<Knowledge[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [viewMode, setViewMode] = useState<'taxonomy' | 'search'>('taxonomy');

    const knowledgeMap = useMemo(() => {
      const map = new Map<string, Knowledge>();
      knowledge.forEach(k => map.set(k.id, k));
      return map;
    }, [knowledge]);

    const selectedKnowledge = useMemo(
      () => knowledgeMap.get(selectedKnowledgeId || ''),
      [knowledgeMap, selectedKnowledgeId]
    );

    const relatedKnowledge = useMemo(() => {
      if (!selectedKnowledgeId) return [];
      return relationships
        .filter(r => r.sourceId === selectedKnowledgeId || r.targetId === selectedKnowledgeId)
        .map(r => {
          const otherId = r.sourceId === selectedKnowledgeId ? r.targetId : r.sourceId;
          return knowledgeMap.get(otherId);
        })
        .filter((k): k is Knowledge => k !== undefined);
    }, [selectedKnowledgeId, relationships, knowledgeMap]);

    const handleKnowledgeSelect = useCallback(
      (k: Knowledge) => {
        setSelectedKnowledgeId(k.id);
        onKnowledgeSelect?.(k);
      },
      [onKnowledgeSelect]
    );

    const handleSearch = useCallback(
      (query: string) => {
        setIsSearching(true);
        setTimeout(() => {
          if (query.trim()) {
            const results = knowledge.filter(
              k =>
                k.title.toLowerCase().includes(query.toLowerCase()) ||
                k.description.toLowerCase().includes(query.toLowerCase()) ||
                k.tags?.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
            );
            setSearchResults(results);
          } else {
            setSearchResults([]);
          }
          setIsSearching(false);
        }, 300);
      },
      [knowledge]
    );

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <BookOpen className="w-8 h-8 text-blue-500 animate-pulse mx-auto mb-2" />
            <p className="text-sm text-gray-600">Loading knowledge base...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4 h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Knowledge Base Explorer</h2>
          <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
            {knowledge.length} items
          </span>
        </div>

        {/* View Mode Toggle */}
        <div className="flex gap-2">
          {(['taxonomy', 'search'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              aria-pressed={viewMode === mode}
            >
              {mode === 'taxonomy' ? 'Taxonomy' : 'Search'}
            </button>
          ))}
        </div>

        {/* Search or Taxonomy View */}
        {viewMode === 'search' ? (
          <SemanticSearch
            onSearch={handleSearch}
            results={searchResults}
            isSearching={isSearching}
          />
        ) : (
          <div className="border border-gray-200 rounded-lg p-3 bg-white max-h-64 overflow-y-auto">
            <TaxonomyTree
              knowledge={knowledge}
              selectedId={selectedKnowledgeId}
              onSelect={handleKnowledgeSelect}
            />
          </div>
        )}

        {/* Knowledge Details */}
        {selectedKnowledge && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Details</h3>
            <KnowledgeDetails
              knowledge={selectedKnowledge}
              relationships={relationships}
              relatedKnowledge={relatedKnowledge}
            />
          </div>
        )}

        {/* Relationships */}
        {selectedKnowledgeId && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm flex items-center gap-2">
              <Network className="w-4 h-4" />
              Relationships
            </h3>
            <div className="border border-gray-200 rounded-lg p-3 bg-white">
              <KnowledgeRelationships
                relationships={relationships}
                selectedKnowledgeId={selectedKnowledgeId}
                knowledgeMap={knowledgeMap}
              />
            </div>
          </div>
        )}

        {knowledge.length === 0 && (
          <div className="p-4 text-center text-gray-500 text-sm">No knowledge items available</div>
        )}
      </div>
    );
  }
);

KnowledgeBaseExplorer.displayName = 'KnowledgeBaseExplorer';
