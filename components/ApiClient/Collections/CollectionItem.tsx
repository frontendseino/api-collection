'use client';

import { Collection, SavedRequest } from '@/types/api';
import { ChevronRight, FolderOpen, MoreVertical } from 'lucide-react';
import { useState } from 'react';
import { SavedRequestItem } from './SavedRequestItem';
import { FolderItem } from './FolderItem';
import { ContextMenu } from './ContextMenu';
import { convertInternalToPostman } from '@/lib/postman-converter';
import { exportToOpenAPI3 } from '@/lib/openapi-exporter';
import { useEnvironmentsStore } from '@/stores/environmentsStore';

interface CollectionItemProps {
  collection: Collection;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOpen: (request: SavedRequest, collectionId: string) => void;
  onDelete: (collectionId: string, requestId: string) => void;
  onRename: (collectionId: string, requestId: string, newName: string) => void;
  onDuplicate: (collectionId: string, requestId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onRenameCollection: (collectionId: string, newName: string) => void;
  onDeleteFolder: (collectionId: string, folderId: string) => void;
  onRenameFolder: (collectionId: string, folderId: string, newName: string) => void;
  onAddRequest: (collectionId: string, folderId: string | null) => void;
  onAddFolder: (collectionId: string, parentFolderId: string | null) => void;
  onDuplicateFolder: (collectionId: string, folderId: string) => void;
  onToggleFolderExpand: (folderId: string) => void;
  expandedFolders: string[];
}

export function CollectionItem({
  collection,
  isExpanded,
  onToggleExpand,
  onOpen,
  onDelete,
  onRename,
  onDuplicate,
  onDeleteCollection,
  onRenameCollection,
  onDeleteFolder,
  onRenameFolder,
  onAddRequest,
  onAddFolder,
  onDuplicateFolder,
  onToggleFolderExpand,
  expandedFolders,
}: CollectionItemProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(collection.name);
  
  const environments = useEnvironmentsStore((state) => state.environments);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleRenameCollection = () => {
    if (newName.trim()) {
      onRenameCollection(collection.id, newName);
    }
    setIsRenaming(false);
  };

  const handleExportPostman = () => {
    try {
      const postmanFormat = convertInternalToPostman(collection);
      const json = JSON.stringify(postmanFormat, null, 2);
      JSON.parse(json); // Validate round-trip
      
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collection.name}.postman_collection.json`;
      a.click();
      URL.revokeObjectURL(url);
      setContextMenu(null);
    } catch (err) {
      alert(`Serialization failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleExportOpenAPI = () => {
    try {
      const openapiFormat = exportToOpenAPI3(collection, environments);
      const json = JSON.stringify(openapiFormat, null, 2);
      JSON.parse(json); // Validate round-trip
      
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collection.name}.openapi.json`;
      a.click();
      URL.revokeObjectURL(url);
      setContextMenu(null);
    } catch (err) {
      alert(`Export Serialization failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const menuItems = [
    { label: 'Add Request', onClick: () => onAddRequest(collection.id, null) },
    { label: 'Add Folder', onClick: () => onAddFolder(collection.id, null) },
    { label: 'Rename', onClick: () => setIsRenaming(true) },
    { label: 'Duplicate', onClick: () => onDuplicate(collection.id, collection.id) },
    { label: 'Export (Postman)', onClick: handleExportPostman },
    { label: 'Export (EchoAPI / OpenAPI 3.0)', onClick: handleExportOpenAPI },
    { label: 'Delete', onClick: () => onDeleteCollection(collection.id), variant: 'destructive' as const },
  ];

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

          <FolderOpen className="w-3.5 h-3.5 text-api-orange flex-shrink-0" />

          {isRenaming ? (
            <input
              autoFocus
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={handleRenameCollection}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameCollection();
                if (e.key === 'Escape') setIsRenaming(false);
              }}
              className="flex-1 px-2 py-1 bg-zinc-700 rounded text-zinc-100 outline-none text-xs"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="flex-1 truncate text-zinc-200 group-hover:text-white font-semibold">{collection.name}</span>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onAddRequest(collection.id, null);
            }}
            className="rounded p-0.5 text-zinc-500 transition-colors hover:bg-zinc-700 hover:text-zinc-200"
            title="Add request"
          >
            <ChevronRight className="w-0 h-0 hidden" />
            <span className="block text-sm leading-none">+</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleContextMenu(e as any);
            }}
            className="p-0.5 hover:bg-zinc-700 rounded transition-colors text-zinc-400 hover:text-zinc-200"
            title="Collection actions"
          >
            <MoreVertical className="w-3 h-3 text-zinc-400" />
          </button>
        </div>

        {isExpanded && (
          <div className="pl-2 space-y-0">
            {collection.requests.map((request) => (
              <SavedRequestItem
                key={request.id}
                request={request}
                collectionId={collection.id}
                folderId={null}
                onOpen={onOpen}
                onDelete={onDelete}
                onRename={onRename}
                onDuplicate={onDuplicate}
              />
            ))}
            {collection.folders.map((folder) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                collectionId={collection.id}
                isExpanded={expandedFolders.includes(folder.id)}
                onToggleExpand={() => onToggleFolderExpand(folder.id)}
                onOpen={onOpen}
                onDelete={onDelete}
                onRename={onRename}
                onDuplicate={onDuplicate}
                onDeleteFolder={onDeleteFolder}
                onRenameFolder={onRenameFolder}
                onAddRequest={onAddRequest}
                onAddFolder={onAddFolder}
                onDuplicateFolder={onDuplicateFolder}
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
