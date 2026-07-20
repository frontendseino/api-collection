'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Collection, SavedRequest, Folder, CollectionsStore } from '@/types/api';
import { v4 as uuidv4 } from 'crypto-js';

// Generate a simple UUID
const generateId = () => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

function sanitizeSavedRequest(request: SavedRequest): SavedRequest {
  if (request.isDoc) return request;

  return {
    ...request,
    openApiDetail: undefined,
    openApiEnvironments: undefined,
    selectedOpenApiEnvironmentId: undefined,
    openApiEnvironmentValues: undefined,
    openApiBaseUrl: undefined,
  };
}

function sanitizeFolder(folder: Folder): Folder {
  return {
    ...folder,
    requests: folder.requests.map(sanitizeSavedRequest),
    folders: folder.folders ? folder.folders.map(sanitizeFolder) : [],
  };
}

function sanitizeCollection(collection: Collection): Collection {
  return {
    ...collection,
    requests: collection.requests.map(sanitizeSavedRequest),
    folders: collection.folders.map(sanitizeFolder),
  };
}

interface CollectionsStoreState extends CollectionsStore {
  // Collections operations
  addCollection: (name: string) => Collection;
  importCollection: (collection: Collection) => void;
  updateCollection: (id: string, name: string) => void;
  deleteCollection: (id: string) => void;
  duplicateCollection: (id: string) => Collection | null;

  // Folder operations
  addFolder: (collectionId: string, parentFolderId: string | null, name: string) => Folder;
  updateFolder: (collectionId: string, folderId: string, name: string) => void;
  deleteFolder: (collectionId: string, folderId: string) => void;
  duplicateFolder: (collectionId: string, folderId: string, parentFolderId?: string | null) => Folder | null;

  // Saved request operations
  addSavedRequest: (collectionId: string, folderId: string | null, request: SavedRequest) => SavedRequest;
  updateSavedRequest: (collectionId: string, requestId: string, updates: Partial<SavedRequest>) => void;
  deleteSavedRequest: (collectionId: string, requestId: string) => void;
  getSavedRequest: (collectionId: string, requestId: string) => SavedRequest | null;
  moveSavedRequest: (collectionId: string, requestId: string, targetFolderId: string | null) => void;
  duplicateSavedRequest: (collectionId: string, requestId: string, targetFolderId?: string | null) => SavedRequest | null;

  // UI operations
  toggleCollectionExpanded: (collectionId: string) => void;
  toggleFolderExpanded: (folderId: string) => void;
  isCollectionExpanded: (collectionId: string) => boolean;
  isFolderExpanded: (folderId: string) => boolean;

  // Reordering
  moveRequest: (fromCollectionId: string, fromFolderId: string | null, requestId: string, toCollectionId: string, toFolderId: string | null, toIndex: number) => void;
  moveFolder: (fromCollectionId: string, folderId: string, parentFolderId: string | null, toIndex: number) => void;
}

export const useCollectionsStore = create<CollectionsStoreState>()(
  persist(
    (set, get) => ({
      collections: [],
      ui: {
        expandedCollections: [],
        expandedFolders: [],
      },

      // Collections operations
      addCollection: (name: string) => {
        const collection: Collection = {
          id: generateId(),
          name,
          createdAt: new Date().toISOString(),
          requests: [],
          folders: [],
        };
        set((state) => ({
          collections: [...state.collections, collection],
          ui: {
            ...state.ui,
            expandedCollections: [...state.ui.expandedCollections, collection.id],
          },
        }));
        return collection;
      },

      importCollection: (collection: Collection) => {
        const sanitizedCollection = sanitizeCollection(collection);
        set((state) => ({
          collections: [...state.collections, sanitizedCollection],
          ui: {
            ...state.ui,
            expandedCollections: [...state.ui.expandedCollections, sanitizedCollection.id],
          },
        }));
      },

      updateCollection: (id: string, name: string) => {
        set((state) => ({
          collections: state.collections.map((col) =>
            col.id === id ? { ...col, name } : col
          ),
        }));
      },

      deleteCollection: (id: string) => {
        set((state) => ({
          collections: state.collections.filter((col) => col.id !== id),
          ui: {
            ...state.ui,
            expandedCollections: state.ui.expandedCollections.filter((cid) => cid !== id),
          },
        }));
      },

      duplicateCollection: (id: string) => {
        const state = get();
        const collection = state.collections.find((col) => col.id === id);
        if (!collection) return null;

        const newCollection: Collection = {
          id: generateId(),
          name: `${collection.name} (copy)`,
          createdAt: new Date().toISOString(),
          requests: collection.requests.map((req) => ({
            ...req,
            id: generateId(),
          })),
          folders: JSON.parse(JSON.stringify(collection.folders)),
        };

        // Deep copy folders with new IDs
        const deepCopyFolders = (folders: Folder[]): Folder[] => {
          return folders.map((folder) => ({
            ...folder,
            id: generateId(),
            requests: folder.requests.map((req) => ({ ...req, id: generateId() })),
            folders: folder.folders ? deepCopyFolders(folder.folders) : [],
          }));
        };

        newCollection.folders = deepCopyFolders(collection.folders);

        set((state) => ({
          collections: [...state.collections, newCollection],
        }));

        return newCollection;
      },

      // Folder operations
      addFolder: (collectionId: string, parentFolderId: string | null, name: string) => {
        const folder: Folder = {
          id: generateId(),
          name,
          requests: [],
          folders: [],
        };

        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            if (parentFolderId === null) {
              return { ...col, folders: [...col.folders, folder] };
            }

            const addFolderRecursive = (folders: Folder[]): Folder[] => {
              return folders.map((f) => {
                if (f.id === parentFolderId) {
                  return { ...f, folders: [...(f.folders || []), folder] };
                }
                return { ...f, folders: f.folders ? addFolderRecursive(f.folders) : [] };
              });
            };

            return { ...col, folders: addFolderRecursive(col.folders) };
          }),
          ui: {
            ...state.ui,
            expandedFolders: [...state.ui.expandedFolders, folder.id],
          },
        }));

        return folder;
      },

      updateFolder: (collectionId: string, folderId: string, name: string) => {
        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            const updateFolderRecursive = (folders: Folder[]): Folder[] => {
              return folders.map((f) =>
                f.id === folderId
                  ? { ...f, name }
                  : { ...f, folders: f.folders ? updateFolderRecursive(f.folders) : [] }
              );
            };

            return { ...col, folders: updateFolderRecursive(col.folders) };
          }),
        }));
      },

      deleteFolder: (collectionId: string, folderId: string) => {
        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            const deleteFolderRecursive = (folders: Folder[]): Folder[] => {
              return folders
                .filter((f) => f.id !== folderId)
                .map((f) => ({
                  ...f,
                  folders: f.folders ? deleteFolderRecursive(f.folders) : [],
                }));
            };

            return { ...col, folders: deleteFolderRecursive(col.folders) };
          }),
          ui: {
            ...state.ui,
            expandedFolders: state.ui.expandedFolders.filter((fid) => fid !== folderId),
          },
        }));
      },

      duplicateFolder: (collectionId: string, folderId: string, parentFolderId?: string | null) => {
        const state = get();
        const findFolder = (folders: Folder[]): Folder | null => {
          for (const folder of folders) {
            if (folder.id === folderId) return folder;
            const found = folder.folders ? findFolder(folder.folders) : null;
            if (found) return found;
          }
          return null;
        };

        const collection = state.collections.find((col) => col.id === collectionId);
        if (!collection) return null;

        const folderToDuplicate = findFolder(collection.folders);
        if (!folderToDuplicate) return null;

        const deepCopyFolder = (folder: Folder): Folder => ({
          ...folder,
          id: generateId(),
          requests: folder.requests.map((req) => ({ ...req, id: generateId() })),
          folders: folder.folders ? folder.folders.map((f) => deepCopyFolder(f)) : [],
        });

        const newFolder = deepCopyFolder(folderToDuplicate);

        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            if (parentFolderId === null || parentFolderId === undefined) {
              return { ...col, folders: [...col.folders, newFolder] };
            }

            const addFolderRecursive = (folders: Folder[]): Folder[] => {
              return folders.map((f) => {
                if (f.id === parentFolderId) {
                  return { ...f, folders: [...(f.folders || []), newFolder] };
                }
                return { ...f, folders: f.folders ? addFolderRecursive(f.folders) : [] };
              });
            };

            return { ...col, folders: addFolderRecursive(col.folders) };
          }),
        }));

        return newFolder;
      },

      // Saved request operations
      addSavedRequest: (collectionId: string, folderId: string | null, request: SavedRequest) => {
        const sanitizedRequest = sanitizeSavedRequest(request);
        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            if (folderId === null) {
              return { ...col, requests: [...col.requests, sanitizedRequest] };
            }

            const addRequestRecursive = (folders: Folder[]): Folder[] => {
              return folders.map((f) => {
                if (f.id === folderId) {
                  return { ...f, requests: [...f.requests, sanitizedRequest] };
                }
                return { ...f, folders: f.folders ? addRequestRecursive(f.folders) : [] };
              });
            };

            return { ...col, folders: addRequestRecursive(col.folders) };
          }),
        }));

        return sanitizedRequest;
      },

      updateSavedRequest: (collectionId: string, requestId: string, updates: Partial<SavedRequest>) => {
        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            const updateInRequests = (requests: SavedRequest[]): SavedRequest[] =>
              requests.map((req) =>
                req.id === requestId ? { ...req, ...updates, savedAt: new Date().toISOString() } : req
              );

            const updateInFolders = (folders: Folder[]): Folder[] =>
              folders.map((f) => ({
                ...f,
                requests: updateInRequests(f.requests),
                folders: f.folders ? updateInFolders(f.folders) : [],
              }));

            return {
              ...col,
              requests: updateInRequests(col.requests),
              folders: updateInFolders(col.folders),
            };
          }),
        }));
      },

      deleteSavedRequest: (collectionId: string, requestId: string) => {
        set((state) => ({
          collections: state.collections.map((col) => {
            if (col.id !== collectionId) return col;

            const deleteFromRequests = (requests: SavedRequest[]): SavedRequest[] =>
              requests.filter((req) => req.id !== requestId);

            const deleteFromFolders = (folders: Folder[]): Folder[] =>
              folders.map((f) => ({
                ...f,
                requests: deleteFromRequests(f.requests),
                folders: f.folders ? deleteFromFolders(f.folders) : [],
              }));

            return {
              ...col,
              requests: deleteFromRequests(col.requests),
              folders: deleteFromFolders(col.folders),
            };
          }),
        }));
      },

      getSavedRequest: (collectionId: string, requestId: string) => {
        const state = get();
        const collection = state.collections.find((col) => col.id === collectionId);
        if (!collection) return null;

        const findInRequests = (requests: SavedRequest[]): SavedRequest | null =>
          requests.find((req) => req.id === requestId) || null;

        const findInFolders = (folders: Folder[]): SavedRequest | null => {
          for (const folder of folders) {
            const found = findInRequests(folder.requests);
            if (found) return found;
            if (folder.folders) {
              const foundInSubfolders = findInFolders(folder.folders);
              if (foundInSubfolders) return foundInSubfolders;
            }
          }
          return null;
        };

        return findInRequests(collection.requests) || findInFolders(collection.folders);
      },

      moveSavedRequest: (collectionId: string, requestId: string, targetFolderId: string | null) => {
        const state = get();
        const request = state.getSavedRequest(collectionId, requestId);
        if (!request) return;

        state.deleteSavedRequest(collectionId, requestId);
        state.addSavedRequest(collectionId, targetFolderId, request);
      },

      duplicateSavedRequest: (collectionId: string, requestId: string, targetFolderId?: string | null) => {
        const state = get();
        const request = state.getSavedRequest(collectionId, requestId);
        if (!request) return null;

        const newRequest: SavedRequest = {
          ...request,
          id: generateId(),
          name: `${request.name} (copy)`,
          savedAt: new Date().toISOString(),
        };

        state.addSavedRequest(collectionId, targetFolderId ?? null, newRequest);
        return newRequest;
      },

      // UI operations
      toggleCollectionExpanded: (collectionId: string) => {
        set((state) => ({
          ui: {
            ...state.ui,
            expandedCollections: state.ui.expandedCollections.includes(collectionId)
              ? state.ui.expandedCollections.filter((id) => id !== collectionId)
              : [...state.ui.expandedCollections, collectionId],
          },
        }));
      },

      toggleFolderExpanded: (folderId: string) => {
        set((state) => ({
          ui: {
            ...state.ui,
            expandedFolders: state.ui.expandedFolders.includes(folderId)
              ? state.ui.expandedFolders.filter((id) => id !== folderId)
              : [...state.ui.expandedFolders, folderId],
          },
        }));
      },

      isCollectionExpanded: (collectionId: string) => {
        return get().ui.expandedCollections.includes(collectionId);
      },

      isFolderExpanded: (folderId: string) => {
        return get().ui.expandedFolders.includes(folderId);
      },

      // Reordering
      moveRequest: (fromCollectionId: string, fromFolderId: string | null, requestId: string, toCollectionId: string, toFolderId: string | null, toIndex: number) => {
        const state = get();
        const request = state.getSavedRequest(fromCollectionId, requestId);
        if (!request) return;

        state.deleteSavedRequest(fromCollectionId, requestId);
        state.addSavedRequest(toCollectionId, toFolderId, request);
      },

      moveFolder: (fromCollectionId: string, folderId: string, parentFolderId: string | null, toIndex: number) => {
        // Simplified - can be expanded to support full reordering
      },
    }),
    {
      name: 'api-client-collections',
      version: 1,
    }
  )
);

export const useCollections = () => {
  const collections = useCollectionsStore((state) => state.collections);
  return collections;
};

export const useUIState = () => {
  const ui = useCollectionsStore((state) => state.ui);
  return ui;
};
