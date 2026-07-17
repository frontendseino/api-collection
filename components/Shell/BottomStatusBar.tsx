'use client';

import { ChevronLeft, Sliders, Cookie, Settings, MessageSquare } from 'lucide-react';

interface BottomStatusBarProps {
  onCollapseSidebar?: () => void;
}

export function BottomStatusBar({ onCollapseSidebar }: BottomStatusBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-12 bg-zinc-900 border-t border-zinc-800 px-4 flex items-center justify-between z-40">
      {/* Left: Collapse Button */}
      <button
        onClick={onCollapseSidebar}
        className="flex items-center gap-2 px-2 py-1.5 rounded text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors"
        title="Collapse Sidebar"
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="text-xs font-medium">Collapse</span>
      </button>

      {/* Right: Status Links */}
      <div className="flex items-center gap-4">
        <button className="flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 rounded hover:bg-zinc-800/50 transition-colors" title="Global Parameters">
          <Sliders className="w-3 h-3" />
          <span>Global Params</span>
        </button>

        <button className="flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 rounded hover:bg-zinc-800/50 transition-colors" title="Cookies">
          <Cookie className="w-3 h-3" />
          <span>Cookie</span>
        </button>

        <button className="flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 rounded hover:bg-zinc-800/50 transition-colors" title="Settings">
          <Settings className="w-3 h-3" />
          <span>Settings</span>
        </button>

        <button className="flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 rounded hover:bg-zinc-800/50 transition-colors" title="Feedback">
          <MessageSquare className="w-3 h-3" />
          <span>Feedback</span>
        </button>
      </div>
    </div>
  );
}
