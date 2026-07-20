'use client';

import { Search, Plus, RotateCw, Focus, Maximize2, ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface CollectionsSidebarHeaderProps {
  onFilterChange?: (filter: string) => void;
  onCreateCollection?: () => void;
  onImportCollection?: () => void;
}

export function CollectionsSidebarHeader({
  onFilterChange,
  onCreateCollection,
  onImportCollection,
}: CollectionsSidebarHeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('All');

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onFilterChange?.(value);
  };

  return (
    <div className="border-b border-zinc-800 bg-zinc-900">
      {/* Search Row */}
      <div className="px-2 py-2 flex items-center gap-1">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            placeholder="Keyword/URL"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-7 pr-8 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-api-orange focus:ring-1 focus:ring-api-orange/20"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="relative">
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-xs font-medium text-zinc-300 hover:bg-zinc-700 transition-colors flex items-center gap-1"
          >
            {selectedFilter}
            <ChevronDown className="w-3 h-3" />
          </button>
          {filterOpen && (
            <div className="absolute top-full mt-1 right-0 bg-zinc-800 border border-zinc-700 rounded shadow-lg z-50">
              {['All', 'Collections', 'Requests'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => {
                    setSelectedFilter(filter);
                    setFilterOpen(false);
                  }}
                  className={`w-full px-3 py-1.5 text-xs text-left hover:bg-zinc-700 transition-colors ${
                    selectedFilter === filter ? 'text-api-orange font-medium' : 'text-zinc-300'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Add Button */}
        <button
          onClick={onCreateCollection}
          className="p-1.5 bg-zinc-800 border border-zinc-700 rounded hover:bg-zinc-700 transition-colors text-zinc-400 hover:text-zinc-200"
          title="Create collection"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="px-2 pb-2 flex gap-2">
        <button
          onClick={onCreateCollection}
          className="flex-1 rounded border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
        >
          New
        </button>
        <button
          onClick={onImportCollection}
          className="flex-1 rounded border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
        >
          Import
        </button>
      </div>

      {/* All APIs Row */}
      <div className="px-2 py-1.5 flex items-center justify-between border-t border-zinc-800 bg-zinc-850">
        <span className="text-xs font-semibold text-zinc-300">All APIs</span>
        <div className="flex items-center gap-0.5">
          <button
            className="p-1 hover:bg-zinc-700 rounded transition-colors text-zinc-400 hover:text-zinc-200"
            title="Refresh"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            className="p-1 hover:bg-zinc-700 rounded transition-colors text-zinc-400 hover:text-zinc-200"
            title="Focus"
          >
            <Focus className="w-3.5 h-3.5" />
          </button>
          <button
            className="p-1 hover:bg-zinc-700 rounded transition-colors text-zinc-400 hover:text-zinc-200"
            title="Expand all"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
