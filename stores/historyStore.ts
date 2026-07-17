import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HistoryEntry, HistoryStore, Request, HTTPMethod } from '@/types/api';

export const useHistoryStore = create<
  HistoryStore & {
    addEntry: (method: HTTPMethod, url: string, request: Request) => void;
    removeEntry: (id: string) => void;
    clearHistory: () => void;
    getEntries: () => HistoryEntry[];
  }
>(
  persist(
    (set, get) => ({
      entries: [],

      addEntry: (method: HTTPMethod, url: string, request: Request) => {
        const newEntry: HistoryEntry = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          method,
          url,
          timestamp: new Date().toISOString(),
          request: { ...request },
        };

        set((state) => ({
          entries: [newEntry, ...state.entries].slice(0, 100), // Keep last 100 entries
        }));
      },

      removeEntry: (id: string) => {
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
        }));
      },

      clearHistory: () => {
        set({ entries: [] });
      },

      getEntries: () => {
        return get().entries;
      },
    }),
    {
      name: 'api-client-history',
      version: 1,
    }
  )
);
