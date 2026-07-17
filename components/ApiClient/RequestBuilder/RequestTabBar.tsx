'use client';

import { Plus, X } from 'lucide-react';
import { useRequest } from '@/context/RequestContext';
import type { RequestTab } from '@/types/api';

export function RequestTabBar() {
  const { tabs, activeTabId, setActiveTabId, createNewTab, closeTab } = useRequest();

  return (
    <div className="flex items-center gap-1 bg-background border-b border-border overflow-x-auto px-4 py-2">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-t border-b-2 cursor-pointer transition-all whitespace-nowrap ${
            activeTabId === tab.id
              ? 'border-api-orange bg-card text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
          onClick={() => setActiveTabId(tab.id)}
        >
          <span className="text-sm font-medium">{tab.name}</span>
          {!tab.isSaved && <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
          <button
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
            className="hover:text-foreground transition-colors p-0.5"
          >
            <X size={14} />
          </button>
        </div>
      ))}
      <button
        onClick={createNewTab}
        className="ml-auto p-1 text-muted-foreground hover:text-foreground transition-colors"
        title="New Tab"
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
