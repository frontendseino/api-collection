'use client';

import { useState } from 'react';
import { SavedRequest } from '@/types/api';
import { CollectionExplorer } from './Collections/CollectionExplorer';
import { SidebarTabBar } from './SidebarTabBar';
import { History } from './History/History';

interface SidebarProps {
  onOpenRequest: (request: SavedRequest | any, collectionId?: string) => void;
}

export function Sidebar({ onOpenRequest }: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'collections' | 'history'>('collections');

  return (
    <div className="w-64 bg-zinc-950 border-r border-zinc-800 flex flex-col h-full">
      <SidebarTabBar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 overflow-hidden">
        {activeTab === 'collections' && (
          <CollectionExplorer onOpenRequest={onOpenRequest} />
        )}
        {activeTab === 'history' && (
          <History onOpenRequest={onOpenRequest} />
        )}
      </div>
    </div>
  );
}
