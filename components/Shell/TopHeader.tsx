'use client';

import { Search, RefreshCw, Bell, UserPlus, ChevronDown, GitBranch, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function TopHeader() {
  return (
    <div className="fixed top-0 left-0 right-0 h-16 bg-zinc-900 border-b border-zinc-800 px-6 flex items-center justify-between z-40">
      {/* Left: Logo, Breadcrumb, Branch */}
      <div className="flex items-center gap-6 min-w-0">
        <div className="w-8 h-8 bg-api-orange rounded flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">A</span>
        </div>

        <div className="flex items-center gap-2 text-sm text-zinc-300">
          <span className="truncate">My Workspace</span>
          <span className="text-zinc-600">/</span>
          <span className="truncate">API Project</span>
          <ChevronDown className="w-4 h-4 text-zinc-500 flex-shrink-0" />
        </div>

        <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800 rounded-full">
          <GitBranch className="w-3 h-3 text-zinc-400" />
          <span className="text-xs text-zinc-400 font-medium">main</span>
        </div>
      </div>

      {/* Center-left: Action Buttons */}
      <div className="flex items-center gap-2 ml-6">
        <Button variant="outline" size="sm" className="text-xs h-8 gap-1.5">
          <Plus className="w-4 h-4" />
          New Project
        </Button>
        <Button variant="outline" size="sm" className="text-xs h-8">
          Gen Doc & Share
        </Button>
      </div>

      {/* Right: Search, Icons, User, Invite */}
      <div className="flex items-center gap-3 ml-auto">
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Global Search"
            className="bg-zinc-800 border border-zinc-700 rounded-full pl-9 pr-4 py-1.5 text-sm text-zinc-300 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-api-orange w-40"
          />
        </div>

        <button className="p-2 hover:bg-zinc-800 rounded transition-colors" title="Refresh">
          <RefreshCw className="w-4 h-4 text-zinc-400 hover:text-zinc-200" />
        </button>

        <button className="p-2 hover:bg-zinc-800 rounded transition-colors relative" title="Notifications">
          <Bell className="w-4 h-4 text-zinc-400 hover:text-zinc-200" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-api-orange rounded-full" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-api-orange flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">U</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0 border border-zinc-600">
            <span className="text-xs font-bold text-zinc-300">T</span>
          </div>
        </div>

        <Button size="sm" className="bg-api-orange hover:bg-api-orange/80 text-white h-8 ml-2">
          <UserPlus className="w-4 h-4 mr-1" />
          Invite
        </Button>
      </div>
    </div>
  );
}
