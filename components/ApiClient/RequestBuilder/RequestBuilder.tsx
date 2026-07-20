'use client';

import { DocumentTabBar } from './DocumentTabBar';
import { SecondaryTabRow } from './SecondaryTabRow';
import { MethodSelector } from './MethodSelector';
import { UrlInput } from './UrlInput';
import { RequestTabs } from './RequestTabs';
import { useRequest } from '@/context/RequestContext';
import { useEnvironmentsStore } from '@/stores/environmentsStore';
import { useHistoryStore } from '@/stores/historyStore';
import { sendRequest } from '@/lib/api-client';
import { resolveVariables } from '@/lib/variables';
import type { HTTPMethod } from '@/types/api';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { OpenApiMarkdown } from './OpenApiMarkdown';
import { OpenApiRouteDetail } from './OpenApiRouteDetail';

export function RequestBuilder() {
  const { getActiveTab, updateTabRequest, updateTabResponse, setTabLoading } = useRequest();
  const { getActiveEnvironment } = useEnvironmentsStore();
  const { addEntry } = useHistoryStore();
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const { request } = activeTab;

  if (request.isDoc) {
    return (
      <div className="flex flex-col h-full bg-zinc-900 text-zinc-100 overflow-hidden">
        {/* Document Tab Bar */}
        <DocumentTabBar />
        
        {/* Document Title Header */}
        <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-950 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-zinc-100">{activeTab.name}</h1>
          <span className="text-xs text-zinc-500 font-mono">Read-Only Documentation</span>
        </div>

        {/* Document Markdown Content */}
        <div className="flex-1 overflow-y-auto p-6 select-text selection:bg-api-orange/30">
          <div className="max-w-3xl mx-auto bg-zinc-950/40 border border-zinc-850 rounded-lg p-8 shadow-md">
            <div className="font-sans text-sm text-zinc-300 leading-relaxed break-words">
              <OpenApiMarkdown content={request.docContent || 'No description provided.'} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (request.openApiDetail) {
    return <OpenApiRouteDetail activeTab={activeTab} />;
  }

  const handleMethodChange = (newMethod: HTTPMethod) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      method: newMethod,
    }));
  };

  const handleUrlChange = (newUrl: string) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      url: newUrl,
    }));
  };

  const handleSendRequest = async () => {
    if (!activeTab.request.url.trim()) return;

    setTabLoading(activeTab.id, true);

    try {
      const requestToSend = { ...activeTab.request };
      const activeEnv = getActiveEnvironment();
      
      if (activeEnv) {
        requestToSend.url = resolveVariables(requestToSend.url, activeEnv.variables);
        requestToSend.params = requestToSend.params.map((p) => ({
          ...p,
          value: resolveVariables(p.value, activeEnv.variables),
        }));
        requestToSend.headers = requestToSend.headers.map((h) => ({
          ...h,
          value: resolveVariables(h.value, activeEnv.variables),
        }));
        if (requestToSend.body.rawContent) {
          requestToSend.body.rawContent = resolveVariables(
            requestToSend.body.rawContent,
            activeEnv.variables
          );
        }
        if (requestToSend.body.formFields) {
          requestToSend.body.formFields = requestToSend.body.formFields.map((field) => ({
            ...field,
            value: resolveVariables(field.value, activeEnv.variables),
          }));
        }
      }

      const response = await sendRequest(requestToSend);
      updateTabResponse(activeTab.id, response);
      
      addEntry(requestToSend.method, requestToSend.url, requestToSend);
    } catch (error) {
      console.error('[v0] Request failed:', error);
    } finally {
      setTabLoading(activeTab.id, false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900">
      {/* Document Tab Bar */}
      <DocumentTabBar />

      {/* Secondary Tab Row */}
      <SecondaryTabRow />

      {/* Request Bar */}
      <div className="flex items-center gap-0 px-3 py-2 bg-zinc-900 border-b border-zinc-800 h-12">
        {/* Method Selector */}
        <div className="mr-0">
          <MethodSelector method={request.method} onChange={handleMethodChange} />
        </div>

        {/* URL Input */}
        <input
          type="text"
          value={request.url}
          onChange={(e) => handleUrlChange(e.target.value)}
          placeholder="https://api.example.com/endpoint"
          className="flex-1 h-full px-3 bg-zinc-800 border-0 text-xs text-zinc-100 placeholder-zinc-500 outline-none"
        />

        {/* Protocol Dropdown */}
        <button className="flex items-center gap-1 px-2 py-1 text-xs text-zinc-400 border-l border-zinc-700 hover:text-zinc-200 transition-colors">
          http/1.1
          <ChevronDown size={14} />
        </button>

        {/* Send Button - Split button */}
        <div className="flex ml-2">
          <button 
            onClick={handleSendRequest}
            disabled={activeTab.isLoading}
            className="px-4 py-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold rounded-l transition-colors"
          >
            {activeTab.isLoading ? 'Sending...' : 'Send'}
          </button>
          <button className="px-1.5 bg-violet-600 hover:bg-violet-700 border-l border-violet-500 rounded-r transition-colors">
            <ChevronDown size={14} className="text-white" />
          </button>
        </div>

        {/* Save Button */}
        <button 
          onClick={() => setIsSaveDialogOpen(true)}
          className="ml-1 px-4 py-1 border border-zinc-600 text-zinc-400 text-xs font-semibold rounded hover:text-zinc-200 hover:border-zinc-500 transition-colors flex items-center gap-1"
        >
          Save
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Request Tabs */}
      <div className="flex-1 overflow-y-auto">
        <RequestTabs />
      </div>

      {/* Old components kept for now but hidden - will remove UrlInput usage once Send/Save are wired up */}
      <div className="hidden">
        <UrlInput value={request.url} onChange={handleUrlChange} />
      </div>
    </div>
  );
}
