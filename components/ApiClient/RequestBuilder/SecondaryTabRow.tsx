'use client';

import { Edit, Share2, Lock, Copy, Download, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useRequest } from '@/context/RequestContext';
import { useCollectionsStore } from '@/stores/collectionsStore';

export function SecondaryTabRow() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const [activeViewMode, setActiveViewMode] = useState('Debug');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const collections = useCollectionsStore((state) => state.collections);
  const updateSavedRequest = useCollectionsStore((state) => state.updateSavedRequest);

  const activeTab = getActiveTab();
  if (!activeTab) return null;

  const activeCollection = collections.find((c) => c.id === activeTab.collectionId);
  const statusOptions = activeCollection?.statusOptions || [
    { mark_id: 'in_progress', name: 'In Progress', color: '#fbbf24' },
    { mark_id: 'completed', name: 'Completed', color: '#34d399' },
  ];

  const currentMarkId = activeTab.request.xMarkId;
  const currentOption =
    statusOptions.find((opt) => opt.mark_id === currentMarkId) || statusOptions[0];

  const handleSelectStatus = (option: { mark_id: string; name: string; color: string }) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      xMarkId: option.mark_id,
    }));

    if (activeTab.collectionId && activeTab.linkedRequestId) {
      updateSavedRequest(activeTab.collectionId, activeTab.linkedRequestId, {
        xMarkId: option.mark_id,
      });
    }
    setDropdownOpen(false);
  };

  const viewModes = ['Design', 'Debug', 'Cases', 'Load Testing', 'Mock'];

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2 bg-zinc-900 border-b border-zinc-800 h-10">
      {/* Left side: View mode tabs */}
      <div className="flex items-center gap-4 border-b border-zinc-800 h-full -mb-2">
        {viewModes.map((mode) => (
          <button
            key={mode}
            onClick={() => setActiveViewMode(mode)}
            className={`text-xs font-medium pb-2 border-b-2 transition-colors whitespace-nowrap ${
              activeViewMode === mode
                ? 'text-zinc-100 border-b-api-orange'
                : 'text-zinc-500 border-b-transparent hover:text-zinc-300'
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      {/* Center: Status and name */}
      <div className="flex items-center gap-3 relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-800/50 hover:bg-zinc-800 transition-colors group"
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: currentOption?.color || '#fbbf24' }}
          />
          <span className="text-xs text-zinc-300">{currentOption?.name || 'In Progress'}</span>
          <ChevronDown size={14} className="text-zinc-400 group-hover:text-zinc-300" />
        </button>
        <span className="text-xs text-zinc-400">{activeTab.name}</span>

        {dropdownOpen && (
          <div className="absolute top-full left-0 mt-1 bg-zinc-800 border border-zinc-700 rounded shadow-lg z-50 py-1 min-w-[120px]">
            {statusOptions.map((opt) => (
              <button
                key={opt.mark_id}
                onClick={() => handleSelectStatus(opt)}
                className="w-full px-3 py-1.5 text-xs text-left hover:bg-zinc-700 transition-colors text-zinc-300 flex items-center gap-2"
              >
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: opt.color }}
                />
                <span>{opt.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right side: Action buttons */}
      <div className="flex items-center gap-2">
        <button className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 rounded transition-colors" title="Edit">
          <Edit size={16} />
        </button>
        <button className="flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 rounded transition-colors" title="Share">
          <Share2 size={14} />
          Share
        </button>
        <button className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 rounded transition-colors" title="Lock">
          <Lock size={16} />
        </button>
        <button className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 rounded transition-colors" title="Copy">
          <Copy size={16} />
        </button>
        <button className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 rounded transition-colors" title="Export">
          <Download size={16} />
        </button>
      </div>
    </div>
  );
}
