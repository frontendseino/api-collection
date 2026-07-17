'use client';

import { HistoryEntry } from '@/types/api';
import { MethodBadge } from '../MethodBadge';
import { formatDistanceToNow } from 'date-fns';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';

interface HistoryItemProps {
  entry: HistoryEntry;
  onClick: () => void;
  onSave: () => void;
}

export function HistoryItem({ entry, onClick, onSave }: HistoryItemProps) {
  const [showMenu, setShowMenu] = useState(false);

  const timestamp = formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true });

  return (
    <div className="border-b border-zinc-800 hover:bg-zinc-800/50 transition-colors group">
      <div className="flex items-center gap-3 p-3 cursor-pointer" onClick={onClick}>
        <MethodBadge method={entry.method} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-mono text-zinc-300 truncate">{entry.url}</p>
          <p className="text-xs text-zinc-500">{timestamp}</p>
        </div>
        <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 text-zinc-400 hover:text-zinc-300 hover:bg-zinc-700 rounded"
            title="Options"
          >
            <MoreVertical size={16} />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-1 w-40 bg-zinc-800 border border-zinc-700 rounded shadow-lg z-10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSave();
                  setShowMenu(false);
                }}
                className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
              >
                Save to Collection
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
