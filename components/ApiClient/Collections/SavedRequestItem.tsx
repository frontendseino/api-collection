'use client';

import { SavedRequest } from '@/types/api';
import { MoreVertical, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { ContextMenu } from './ContextMenu';

const getMethodColor = (method: string): string => {
  switch (method.toUpperCase()) {
    case 'GET':
      return 'text-green-400';
    case 'POST':
      return 'text-amber-400';
    case 'PUT':
      return 'text-blue-400';
    case 'DELETE':
      return 'text-red-400';
    case 'PATCH':
      return 'text-purple-400';
    default:
      return 'text-zinc-400';
  }
};

interface SavedRequestItemProps {
  request: SavedRequest;
  collectionId: string;
  folderId: string | null;
  onOpen: (request: SavedRequest, collectionId: string) => void;
  onDelete: (collectionId: string, requestId: string) => void;
  onRename: (collectionId: string, requestId: string, newName: string) => void;
  onDuplicate: (collectionId: string, requestId: string) => void;
}

export function SavedRequestItem({
  request,
  collectionId,
  folderId,
  onOpen,
  onDelete,
  onRename,
  onDuplicate,
}: SavedRequestItemProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(request.name);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleRename = () => {
    if (newName.trim()) {
      onRename(collectionId, request.id, newName);
    }
    setIsRenaming(false);
  };

  const menuItems = [
    { label: 'Open', onClick: () => onOpen(request, collectionId) },
    { label: 'Rename', onClick: () => setIsRenaming(true) },
    { label: 'Duplicate', onClick: () => onDuplicate(collectionId, request.id) },
    { label: 'Delete', onClick: () => onDelete(collectionId, request.id), variant: 'destructive' as const },
  ];

  return (
    <>
      <div
        className="group flex items-center gap-2 px-3 py-1 rounded hover:bg-zinc-800/50 cursor-pointer text-xs transition-colors"
        onContextMenu={handleContextMenu}
        onDoubleClick={() => onOpen(request, collectionId)}
      >
        {request.isDoc ? (
          <BookOpen className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
        ) : (
          <span className={`font-bold ${getMethodColor(request.method)} flex-shrink-0 w-10 truncate`}>
            {request.method.toUpperCase()}
          </span>
        )}
        {isRenaming ? (
          <input
            autoFocus
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename();
              if (e.key === 'Escape') setIsRenaming(false);
            }}
            className="flex-1 px-2 py-1 bg-zinc-700 rounded text-zinc-100 outline-none text-xs"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate text-zinc-400 group-hover:text-zinc-300">{request.name}</span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleContextMenu(e as any);
          }}
          className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-700 rounded transition-opacity"
        >
          <MoreVertical className="w-3 h-3 text-zinc-400" />
        </button>
      </div>

      {contextMenu && (
        <ContextMenu
          items={menuItems}
          position={contextMenu}
          onClose={() => setContextMenu(null)}
        />
      )}
    </>
  );
}
