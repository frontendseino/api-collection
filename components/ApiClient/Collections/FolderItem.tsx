'use client';

import { Folder, SavedRequest } from '@/types/api';
import { ChevronRight, Folder as FolderIcon, MoreVertical } from 'lucide-react';
import { useState } from 'react';
import { SavedRequestItem } from './SavedRequestItem';
import { ContextMenu } from './ContextMenu';

interface FolderItemProps {
  folder: Folder;
  collectionId: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOpen: (request: SavedRequest, collectionId: string) => void;
  onDelete: (collectionId: string, requestId: string) => void;
  onRename: (collectionId: string, requestId: string, newName: string) => void;
  onDuplicate: (collectionId: string, requestId: string) => void;
  onDeleteFolder: (collectionId: string, folderId: string) => void;
  onRenameFolder: (collectionId: string, folderId: string, newName: string) => void;
  onToggleFolderExpand: (folderId: string) => void;
  expandedFolders: string[];
}

export function FolderItem({
  folder,
  collectionId,
  isExpanded,
  onToggleExpand,
  onOpen,
  onDelete,
  onRename,
  onDuplicate,
  onDeleteFolder,
  onRenameFolder,
  onToggleFolderExpand,
  expandedFolders,
}: FolderItemProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(folder.name);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleRenameFolder = () => {
    if (newName.trim()) {
      onRenameFolder(collectionId, folder.id, newName);
    }
    setIsRenaming(false);
  };

  const menuItems = [
    { label: 'Rename', onClick: () => setIsRenaming(true) },
    { label: 'Delete', onClick: () => onDeleteFolder(collectionId, folder.id), variant: 'destructive' as const },
  ];

  const totalItems = folder.requests.length + (folder.folders?.length || 0);

  return (
    <>
      <div className="space-y-0">
        <div
          className="group flex items-center gap-1.5 px-3 py-1 rounded hover:bg-zinc-800/50 cursor-pointer text-xs transition-colors"
          onContextMenu={handleContextMenu}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="p-0 hover:bg-zinc-700 rounded transition-colors flex-shrink-0"
          >
            <ChevronRight
              className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            />
          </button>

          <FolderIcon className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />

          {isRenaming ? (
            <input
              autoFocus
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={handleRenameFolder}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameFolder();
                if (e.key === 'Escape') setIsRenaming(false);
              }}
              className="flex-1 px-2 py-1 bg-zinc-700 rounded text-zinc-100 outline-none text-xs"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="flex-1 flex items-baseline gap-1 truncate">
              <span className="truncate text-zinc-300 group-hover:text-zinc-100 font-medium">{folder.name}</span>
              <span className="text-zinc-600 text-xs whitespace-nowrap flex-shrink-0">({totalItems})</span>
            </div>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleContextMenu(e as any);
            }}
            className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-700 rounded transition-opacity"
          >
            <MoreVertical className="w-4 h-4 text-zinc-400" />
          </button>
        </div>

        {isExpanded && (
          <div className="pl-4 space-y-0 border-l border-zinc-700">
            {folder.requests.map((request) => (
              <SavedRequestItem
                key={request.id}
                request={request}
                collectionId={collectionId}
                folderId={folder.id}
                onOpen={onOpen}
                onDelete={onDelete}
                onRename={onRename}
                onDuplicate={onDuplicate}
              />
            ))}
            {folder.folders?.map((subfolder) => (
              <FolderItem
                key={subfolder.id}
                folder={subfolder}
                collectionId={collectionId}
                isExpanded={expandedFolders.includes(subfolder.id)}
                onToggleExpand={() => onToggleFolderExpand(subfolder.id)}
                onOpen={onOpen}
                onDelete={onDelete}
                onRename={onRename}
                onDuplicate={onDuplicate}
                onDeleteFolder={onDeleteFolder}
                onRenameFolder={onRenameFolder}
                onToggleFolderExpand={onToggleFolderExpand}
                expandedFolders={expandedFolders}
              />
            ))}
          </div>
        )}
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
