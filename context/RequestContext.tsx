'use client';

import React, { createContext, useContext } from 'react';
import { useRequestTabs } from '@/hooks/useRequestTabs';
import type { RequestTab, Request, Response } from '@/types/api';

interface RequestContextType {
  tabs: RequestTab[];
  activeTabId: string;
  setActiveTabId: (id: string) => void;
  getActiveTab: () => RequestTab | undefined;
  updateActiveTab: (updater: (tab: RequestTab) => RequestTab) => void;
  updateTabRequest: (tabId: string, requestUpdater: (req: Request) => Request) => void;
  updateTabResponse: (tabId: string, response: Response | null) => void;
  setTabLoading: (tabId: string, isLoading: boolean) => void;
  createNewTab: () => string;
  closeTab: (tabId: string) => void;
  renameTab: (tabId: string, newName: string) => void;
  addTab: (tab: RequestTab) => void;
}

const RequestContext = createContext<RequestContextType | undefined>(undefined);

export function RequestProvider({ children }: { children: React.ReactNode }) {
  const requestTabs = useRequestTabs();

  return (
    <RequestContext.Provider value={requestTabs}>
      {children}
    </RequestContext.Provider>
  );
}

export function useRequest() {
  const context = useContext(RequestContext);
  if (!context) {
    throw new Error('useRequest must be used within RequestProvider');
  }
  return context;
}
