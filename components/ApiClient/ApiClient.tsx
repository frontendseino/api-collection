'use client';

import { SavedRequest } from '@/types/api';
import { Sidebar } from './Sidebar';
import { RequestBuilder } from './RequestBuilder/RequestBuilder';
import { ResponseViewer } from './ResponseViewer/ResponseViewer';
import { Splitter } from './Splitter';
import { EnvironmentSelector } from './Environments/EnvironmentSelector';
import { useRequest } from '@/context/RequestContext';

export function ApiClient() {
  const { addTab } = useRequest();

  const handleOpenRequest = (request: SavedRequest, collectionId: string) => {
    const newTabId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    addTab({
      id: newTabId,
      name: request.name,
      request: {
        id: request.id,
        method: request.method,
        url: request.url,
        params: request.params,
        headers: request.headers,
        body: request.body,
        auth: request.auth,
        xMarkId: request.xMarkId,
        isDoc: request.isDoc,
        docContent: request.docContent,
      },
      response: null,
      isLoading: false,
      isSaved: false,
      linkedRequestId: request.id,
      collectionId,
    });
  };

  return (
    <div className="flex h-full bg-background">
      {/* Sidebar */}
      <Sidebar onOpenRequest={handleOpenRequest} />

      {/* Main Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header with Environment Selector */}
        <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-2 flex justify-end">
          <EnvironmentSelector />
        </div>

        {/* Split View */}
        <div className="flex-1 overflow-hidden">
          <Splitter orientation="vertical" initialSize={40}>
            <RequestBuilder />
            <ResponseViewer />
          </Splitter>
        </div>
      </div>
    </div>
  );
}
