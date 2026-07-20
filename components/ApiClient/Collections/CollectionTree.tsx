'use client';

import { SavedRequest } from '@/types/api';
import { Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { useCollectionsStore } from '@/stores/collectionsStore';
import { CollectionItem } from './CollectionItem';
import { ConfirmDeleteDialog } from './ConfirmDeleteDialog';
import { ImportDialog } from './ImportDialog';
import { CollectionsSidebarHeader } from './CollectionsSidebarHeader';
import type { SavedRequest } from '@/types/api';
import { EMPTY_REQUEST_AUTH, EMPTY_REQUEST_BODY } from '@/types/request';

interface CollectionTreeProps {
  onOpenRequest: (request: SavedRequest, collectionId: string) => void;
}

export function CollectionTree({ onOpenRequest }: CollectionTreeProps) {
  const collections = useCollectionsStore((state) => state.collections);
  const expandedCollections = useCollectionsStore((state) => state.ui.expandedCollections);
  const expandedFolders = useCollectionsStore((state) => state.ui.expandedFolders);
  
  const addCollection = useCollectionsStore((state) => state.addCollection);
  const addFolder = useCollectionsStore((state) => state.addFolder);
  const deleteCollection = useCollectionsStore((state) => state.deleteCollection);
  const updateCollection = useCollectionsStore((state) => state.updateCollection);
  const duplicateCollection = useCollectionsStore((state) => state.duplicateCollection);
  const duplicateFolder = useCollectionsStore((state) => state.duplicateFolder);
  const toggleCollectionExpanded = useCollectionsStore((state) => state.toggleCollectionExpanded);
  const toggleFolderExpanded = useCollectionsStore((state) => state.toggleFolderExpanded);
  
  const addSavedRequest = useCollectionsStore((state) => state.addSavedRequest);
  const deleteSavedRequest = useCollectionsStore((state) => state.deleteSavedRequest);
  const updateSavedRequest = useCollectionsStore((state) => state.updateSavedRequest);
  const duplicateSavedRequest = useCollectionsStore((state) => state.duplicateSavedRequest);
  
  const deleteFolder = useCollectionsStore((state) => state.deleteFolder);
  const updateFolder = useCollectionsStore((state) => state.updateFolder);

  const [newCollectionName, setNewCollectionName] = useState('');
  const [isAddingCollection, setIsAddingCollection] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'collection' | 'request'; id: string; collectionId?: string } | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  const handleCreateCollection = () => {
    if (newCollectionName.trim()) {
      addCollection(newCollectionName);
      setNewCollectionName('');
      setIsAddingCollection(false);
    }
  };

  const handleDeleteRequest = (collectionId: string, requestId: string) => {
    setDeleteConfirm({ type: 'request', id: requestId, collectionId });
  };

  const handleDeleteCollection = (collectionId: string) => {
    setDeleteConfirm({ type: 'collection', id: collectionId });
  };

  const createBlankRequest = (name: string): SavedRequest => ({
    id: Math.random().toString(36).substring(2) + Date.now().toString(36),
    name,
    method: 'GET',
    url: '',
    params: [],
    headers: [],
    body: { ...EMPTY_REQUEST_BODY },
    auth: { ...EMPTY_REQUEST_AUTH },
    savedAt: new Date().toISOString(),
  });

  const handleAddRequest = (collectionId: string, folderId: string | null) => {
    const requestName = window.prompt('Request name', 'New Request');
    if (!requestName?.trim()) return;

    const request = addSavedRequest(collectionId, folderId, createBlankRequest(requestName.trim()));
    onOpenRequest(request, collectionId);
  };

  const handleAddFolder = (collectionId: string, parentFolderId: string | null) => {
    const folderName = window.prompt('Folder name', 'New Folder');
    if (!folderName?.trim()) return;
    addFolder(collectionId, parentFolderId, folderName.trim());
  };

  const handleDuplicateFolder = (collectionId: string, folderId: string) => {
    duplicateFolder(collectionId, folderId, null);
  };

  const confirmDelete = () => {
    if (!deleteConfirm) return;
    
    if (deleteConfirm.type === 'collection') {
      deleteCollection(deleteConfirm.id);
    } else if (deleteConfirm.type === 'request' && deleteConfirm.collectionId) {
      deleteSavedRequest(deleteConfirm.collectionId, deleteConfirm.id);
    }
    
    setDeleteConfirm(null);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Search and Filter Header */}
      <CollectionsSidebarHeader
        onCreateCollection={() => setIsAddingCollection(true)}
        onImportCollection={() => setIsImportDialogOpen(true)}
      />

      {/* Collections List */}
      <div className="flex-1 overflow-y-auto space-y-0">
        {collections.length === 0 ? (
          <div className="p-4 text-center text-zinc-500 text-sm">
            No collections yet.{' '}
            {!isAddingCollection && (
              <button
                onClick={() => setIsAddingCollection(true)}
                className="text-api-orange hover:text-api-orange/80 transition-colors"
              >
                Create one
              </button>
            )}
          </div>
        ) : (
          collections.map((collection) => (
            <CollectionItem
              key={collection.id}
              collection={collection}
              isExpanded={expandedCollections.includes(collection.id)}
              onToggleExpand={() => toggleCollectionExpanded(collection.id)}
              onOpen={onOpenRequest}
              onDelete={handleDeleteRequest}
              onRename={(collectionId, requestId, newName) =>
                updateSavedRequest(collectionId, requestId, { name: newName })
              }
              onDuplicate={(collectionId, requestId) => {
                if (requestId === collectionId) {
                  // Duplicate collection
                  duplicateCollection(collectionId);
                } else {
                  // Duplicate request
                  duplicateSavedRequest(collectionId, requestId);
                }
              }}
              onDeleteCollection={handleDeleteCollection}
              onRenameCollection={(collectionId, newName) =>
                updateCollection(collectionId, newName)
              }
              onDeleteFolder={(collectionId, folderId) =>
                deleteFolder(collectionId, folderId)
              }
              onRenameFolder={(collectionId, folderId, newName) =>
                updateFolder(collectionId, folderId, newName)
              }
              onAddRequest={handleAddRequest}
              onAddFolder={handleAddFolder}
              onDuplicateFolder={handleDuplicateFolder}
              onToggleFolderExpand={toggleFolderExpanded}
              expandedFolders={expandedFolders}
            />
          ))
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <ConfirmDeleteDialog
          type={deleteConfirm.type}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* Import Dialog */}
      <ImportDialog
        isOpen={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
      />

      {/* Footer - Create & Import Buttons */}
      <div className="border-t border-zinc-800 p-2 bg-zinc-900 flex gap-2">
        <button
          onClick={() => setIsAddingCollection(true)}
          className="flex-1 px-3 py-2 border border-zinc-700 rounded text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-xs font-medium flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Create
        </button>
        <button
          onClick={() => setIsImportDialogOpen(true)}
          className="flex-1 px-3 py-2 border border-zinc-700 rounded text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors text-xs font-medium flex items-center justify-center gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          Import
        </button>
      </div>

      {/* Create Collection Modal */}
      {isAddingCollection && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-sm font-semibold text-zinc-100 mb-4">Create Collection</h3>
            <input
              autoFocus
              type="text"
              placeholder="Collection name..."
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateCollection();
                if (e.key === 'Escape') {
                  setIsAddingCollection(false);
                  setNewCollectionName('');
                }
              }}
              className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-zinc-100 text-sm placeholder-zinc-500 outline-none focus:border-api-orange focus:ring-1 focus:ring-api-orange/20 mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setIsAddingCollection(false);
                  setNewCollectionName('');
                }}
                className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCollection}
                className="px-3 py-1.5 bg-api-orange hover:bg-api-orange/80 text-white text-xs font-medium rounded transition-colors"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
