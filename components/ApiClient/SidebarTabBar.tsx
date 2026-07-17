'use client';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface SidebarTabBarProps {
  activeTab: 'collections' | 'history';
  onTabChange: (tab: 'collections' | 'history') => void;
}

export function SidebarTabBar({ activeTab, onTabChange }: SidebarTabBarProps) {
  return (
    <div className="border-b border-zinc-800 px-2 py-2">
      <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as 'collections' | 'history')}>
        <TabsList className="w-full h-9 grid grid-cols-2 bg-zinc-800/50">
          <TabsTrigger value="collections" className="text-xs font-semibold">
            Collections
          </TabsTrigger>
          <TabsTrigger value="history" className="text-xs font-semibold">
            History
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}
