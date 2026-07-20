'use client';

import { Plus, X, MoreVertical, BookOpen } from 'lucide-react';
import { useRequest } from '@/context/RequestContext';
import { METHOD_COLORS } from '@/lib/constants';
import type { HTTPMethod } from '@/types/api';

export function DocumentTabBar() {
  const { tabs, activeTabId, setActiveTabId, createNewTab, closeTab } = useRequest();

  const getMethodColor = (method: string) => {
    const colors = METHOD_COLORS[method as HTTPMethod];
    return colors?.text || 'text-zinc-400';
  };

  return (
    <div className="flex items-center gap-0 bg-zinc-900 border-b border-zinc-800 h-10 overflow-x-auto">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`flex items-center gap-2 px-3 h-full border-b-2 cursor-pointer transition-colors group whitespace-nowrap ${
            activeTabId === tab.id
              ? 'border-b-api-orange bg-zinc-800/50'
              : 'border-b-transparent hover:bg-zinc-800/30'
          }`}
          onClick={() => setActiveTabId(tab.id)}
        >
          {tab.request.isDoc ? (
            <BookOpen size={14} className="text-sky-400 flex-shrink-0" />
          ) : (
            <span className={`text-xs font-bold ${getMethodColor(tab.request.method)}`}>
              {tab.request.method}
            </span>
          )}
          <span className="text-xs text-zinc-300">{tab.name}</span>
          
          {!tab.isSaved && (
            <div className="w-1 h-1 rounded-full bg-amber-400 flex-shrink-0" />
          )}
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-zinc-700 rounded"
          >
            <X size={12} className="text-zinc-400" />
          </button>
        </div>
      ))}

      <button
        onClick={createNewTab}
        className="ml-auto px-2 py-1 text-zinc-400 hover:text-zinc-200 transition-colors flex-shrink-0"
        title="New Tab"
      >
        <Plus size={16} />
      </button>

      <button
        className="px-2 py-1 text-zinc-400 hover:text-zinc-200 transition-colors flex-shrink-0"
        title="More"
      >
        <MoreVertical size={16} />
      </button>
    </div>
  );
}
