import { useState, useCallback, useId } from 'react';
import type { RequestTab, Request, Response, HTTPMethod } from '@/types/api';
import { EMPTY_REQUEST_AUTH, EMPTY_REQUEST_BODY } from '@/types/request';

const createDefaultRequest = (): Request => ({
  id: Math.random().toString(36).substring(7),
  method: 'GET',
  url: '',
  params: [],
  headers: [],
  body: { ...EMPTY_REQUEST_BODY },
  auth: { ...EMPTY_REQUEST_AUTH },
});

const createDefaultTab = (name: string = 'New Request'): RequestTab => ({
  id: Math.random().toString(36).substring(7),
  name,
  request: createDefaultRequest(),
  response: null,
  isLoading: false,
  isSaved: false,
});

export function useRequestTabs(initialTabCount: number = 1) {
  const [tabs, setTabs] = useState<RequestTab[]>(
    Array(initialTabCount)
      .fill(null)
      .map((_, i) => createDefaultTab(`Request ${i + 1}`))
  );
  const [activeTabId, setActiveTabId] = useState<string>(tabs[0]?.id || '');

  const getActiveTab = useCallback(() => {
    return tabs.find((t) => t.id === activeTabId);
  }, [tabs, activeTabId]);

  const updateActiveTab = useCallback(
    (updater: (tab: RequestTab) => RequestTab) => {
      setTabs((prevTabs) =>
        prevTabs.map((tab) => (tab.id === activeTabId ? updater(tab) : tab))
      );
    },
    [activeTabId]
  );

  const updateTabRequest = useCallback(
    (tabId: string, requestUpdater: (req: Request) => Request) => {
      setTabs((prevTabs) =>
        prevTabs.map((tab) =>
          tab.id === tabId
            ? {
                ...tab,
                request: requestUpdater(tab.request),
                isSaved: false,
              }
            : tab
        )
      );
    },
    []
  );

  const updateTabResponse = useCallback((tabId: string, response: Response | null) => {
    setTabs((prevTabs) =>
      prevTabs.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              response,
              isLoading: false,
            }
          : tab
      )
    );
  }, []);

  const setTabLoading = useCallback((tabId: string, isLoading: boolean) => {
    setTabs((prevTabs) =>
      prevTabs.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              isLoading,
            }
          : tab
      )
    );
  }, []);

  const createNewTab = useCallback(() => {
    const newTab = createDefaultTab(`Request ${tabs.length + 1}`);
    setTabs((prevTabs) => [...prevTabs, newTab]);
    setActiveTabId(newTab.id);
    return newTab.id;
  }, [tabs.length]);

  const closeTab = useCallback(
    (tabId: string) => {
      setTabs((prevTabs) => {
        const filtered = prevTabs.filter((t) => t.id !== tabId);
        if (filtered.length === 0) {
          const newTab = createDefaultTab();
          setActiveTabId(newTab.id);
          return [newTab];
        }
        if (activeTabId === tabId) {
          setActiveTabId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeTabId]
  );

  const renameTab = useCallback((tabId: string, newName: string) => {
    setTabs((prevTabs) =>
      prevTabs.map((tab) => (tab.id === tabId ? { ...tab, name: newName } : tab))
    );
  }, []);

  const addTab = useCallback((tab: RequestTab) => {
    setTabs((prevTabs) => [...prevTabs, tab]);
    setActiveTabId(tab.id);
  }, []);

  return {
    tabs,
    activeTabId,
    setActiveTabId,
    getActiveTab,
    updateActiveTab,
    updateTabRequest,
    updateTabResponse,
    setTabLoading,
    createNewTab,
    closeTab,
    renameTab,
    addTab,
  };
}
