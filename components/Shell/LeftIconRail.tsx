'use client';

import { Clock, Zap, TestTube2, Share2, BookOpen, Settings, Trash2 } from 'lucide-react';

export function LeftIconRail() {
  const navItems = [
    { icon: Clock, label: 'History', id: 'history' },
    { icon: Zap, label: 'APIs', id: 'apis', active: true },
    { icon: TestTube2, label: 'Tests', id: 'tests' },
    { icon: Share2, label: 'Share Docs', id: 'share' },
    { icon: BookOpen, label: 'Data Dictionary', id: 'dictionary' },
    { icon: Settings, label: 'Advanced', id: 'advanced' },
  ];

  return (
    <div className="fixed left-0 top-16 bottom-12 w-16 bg-zinc-900 border-r border-zinc-800 flex flex-col items-center py-4 z-30">
      {/* Main Nav Items */}
      <nav className="flex-1 flex flex-col items-center gap-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.active;
          return (
            <button
              key={item.id}
              className={`flex flex-col items-center gap-1 p-2 rounded transition-all ${
                isActive
                  ? 'text-api-orange bg-zinc-800/50'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30'
              }`}
              title={item.label}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium text-center leading-none">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="w-8 h-px bg-zinc-700 mb-2" />

      {/* Trash at Bottom */}
      <button className="flex flex-col items-center gap-1 p-2 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-all" title="Trash">
        <Trash2 className="w-6 h-6" />
        <span className="text-xs font-medium leading-none">Trash</span>
      </button>
    </div>
  );
}
