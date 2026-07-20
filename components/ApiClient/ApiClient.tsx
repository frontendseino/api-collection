'use client';

import { SavedRequest } from '@/types/api';
import { Sidebar } from './Sidebar';
import { RequestBuilder } from './RequestBuilder/RequestBuilder';
import { ResponseViewer } from './ResponseViewer/ResponseViewer';
import { Splitter } from './Splitter';
import { EnvironmentSelector } from './Environments/EnvironmentSelector';
import { useRequest } from '@/context/RequestContext';

function normalizeOpenedRequest(request: SavedRequest): SavedRequest {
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

export function ApiClient() {
  const { addTab } = useRequest();

  const handleOpenRequest = (request: SavedRequest, collectionId?: string) => {
    const newTabId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const normalizedRequest = normalizeOpenedRequest(request);
    addTab({
      id: newTabId,
      name: normalizedRequest.name,
      request: {
        ...normalizedRequest,
      },
      response: null,
      isLoading: false,
      isSaved: false,
      linkedRequestId: normalizedRequest.id,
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
          <Splitter orientation="horizontal" initialSize={58}>
            <RequestBuilder />
            <ResponseViewer />
          </Splitter>
        </div>
      </div>
    </div>
  );
}
