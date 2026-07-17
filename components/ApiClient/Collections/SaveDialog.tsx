'use client';

import { useEffect, useRef, useState } from 'react';
import { Request } from '@/types/api';
import { useCollectionsStore } from '@/stores/collectionsStore';
import { ChevronRight } from 'lucide-react';

interface SaveDialogProps {
  isOpen: boolean;
  request: Request;
  onClose: () => void;
  onSave: (collectionId: string, folderId: string | null, requestName: string) => void;
}

function getDefaultRequestName(request: Request) {
  const rawUrl = request.url.trim();

  if (!rawUrl) {
    return `${request.method} Request`;
  }

  try {
    const normalizedUrl = rawUrl.match(/^https?:\/\//) ? rawUrl : `https://${rawUrl}`;
    const pathname = new URL(normalizedUrl).pathname;
    const label = pathname && pathname !== '/' ? pathname : rawUrl;

    return `${request.method} ${label}`;
  } catch {
    return `${request.method} ${rawUrl}`;
  }
}

export function SaveDialog({ isOpen, request, onClose, onSave }: SaveDialogProps) {
  const collections = useCollectionsStore((state) => state.collections);
  const addCollection = useCollectionsStore((state) => state.addCollection);

  const [requestName, setRequestName] = useState(() => getDefaultRequestName(request));
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [isCreatingNewCollection, setIsCreatingNewCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [expandedCollections, setExpandedCollections] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setRequestName(getDefaultRequestName(request));
    }
  }, [isOpen, request]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!requestName.trim()) return;

    if (isCreatingNewCollection) {
      if (!newCollectionName.trim()) return;
      const newCollection = addCollection(newCollectionName);
      onSave(newCollection.id, null, requestName);
    } else {
      if (!selectedCollectionId) return;
      onSave(selectedCollectionId, selectedFolderId, requestName);
    }

    // Reset state
    setRequestName('');
    setSelectedCollectionId(null);
    setSelectedFolderId(null);
    setIsCreatingNewCollection(false);
    setNewCollectionName('');
    setExpandedCollections([]);
    onClose();
  };

  const toggleCollectionExpanded = (collectionId: string) => {
    setExpandedCollections((prev) =>
      prev.includes(collectionId)
        ? prev.filter((id) => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-zinc-100 mb-4">Save Request</h2>

        {/* Request Name Input */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-zinc-300 mb-2">Request Name</label>
          <input
            ref={inputRef}
            type="text"
            value={requestName}
            onChange={(e) => setRequestName(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-zinc-100 text-sm placeholder-zinc-500 outline-none focus:border-api-orange"
            placeholder="e.g., Get All Posts"
          />
        </div>

        {/* Collection Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-zinc-300 mb-2">Collection</label>
          <div className="space-y-2">
            {/* Create New Collection Option */}
            <button
              onClick={() => {
                setIsCreatingNewCollection(true);
                setSelectedCollectionId(null);
                setNewCollectionName('');
              }}
              className={`w-full px-3 py-2 rounded text-left text-sm transition-colors ${
                isCreatingNewCollection
                  ? 'bg-api-orange text-zinc-900'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              + New Collection
            </button>

            {/* New Collection Input */}
            {isCreatingNewCollection && (
              <input
                autoFocus
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="Collection name..."
                className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-zinc-100 text-sm placeholder-zinc-500 outline-none focus:border-api-orange"
              />
            )}

            {/* Existing Collections */}
            {!isCreatingNewCollection && (
              <div className="max-h-48 overflow-y-auto space-y-1 border border-zinc-700 rounded bg-zinc-850">
                {collections.map((collection) => (
                  <div key={collection.id}>
                    <button
                      onClick={() => {
                        setSelectedCollectionId(collection.id);
                        setSelectedFolderId(null);
                        toggleCollectionExpanded(collection.id);
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                        selectedCollectionId === collection.id
                          ? 'bg-zinc-700 text-zinc-100'
                          : 'text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <ChevronRight
                        className={`w-3 h-3 transition-transform ${
                          expandedCollections.includes(collection.id) ? 'rotate-90' : ''
                        }`}
                      />
                      {collection.name}
                    </button>

                    {/* Folders in Collection */}
                    {expandedCollections.includes(collection.id) && selectedCollectionId === collection.id && (
                      <div className="pl-6 space-y-1">
                        {collection.requests.length > 0 && (
                          <button
                            onClick={() => setSelectedFolderId(null)}
                            className={`w-full text-left px-3 py-1 text-xs rounded transition-colors ${
                              selectedFolderId === null
                                ? 'bg-zinc-700 text-zinc-100'
                                : 'text-zinc-400 hover:bg-zinc-800'
                            }`}
                          >
                            Root ({collection.requests.length})
                          </button>
                        )}
                        {collection.folders.map((folder) => (
                          <button
                            key={folder.id}
                            onClick={() => setSelectedFolderId(folder.id)}
                            className={`w-full text-left px-3 py-1 text-xs rounded transition-colors ${
                              selectedFolderId === folder.id
                                ? 'bg-zinc-700 text-zinc-100'
                                : 'text-zinc-400 hover:bg-zinc-800'
                            }`}
                          >
                            {folder.name} ({folder.requests.length})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!requestName.trim() || (!isCreatingNewCollection && !selectedCollectionId) || (isCreatingNewCollection && !newCollectionName.trim())}
            className="px-4 py-2 rounded bg-api-orange hover:bg-api-orange/90 disabled:bg-zinc-700 disabled:text-zinc-500 text-zinc-900 text-sm font-medium transition-colors disabled:cursor-not-allowed"
          >
            Save Request
          </button>
        </div>
      </div>
    </div>
  );
}
