'use client';

import { useState } from 'react';
import { Send, AlertCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRequest } from '@/context/RequestContext';
import { sendRequest } from '@/lib/api-client';
import { SaveDialog } from '../Collections/SaveDialog';
import { useEnvironmentsStore } from '@/stores/environmentsStore';
import { VariableHighlighter } from '../Environments/VariableHighlighter';
import { resolveVariables, findVariableMatches } from '@/lib/variables';
import { useHistoryStore } from '@/stores/historyStore';

interface UrlInputProps {
  value: string;
  onChange: (value: string) => void;
}

export function UrlInput({ value, onChange }: UrlInputProps) {
  const { getActiveTab, updateTabResponse, setTabLoading } = useRequest();
  const { getActiveEnvironment } = useEnvironmentsStore();
  const { addEntry } = useHistoryStore();
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);

  const activeEnv = getActiveEnvironment();
  const hasVariables = findVariableMatches(value).length > 0;
  const resolvedUrl = activeEnv ? resolveVariables(value, activeEnv.variables) : value;

  const handleSendRequest = async () => {
    const activeTab = getActiveTab();
    if (!activeTab || !value.trim()) {
      setIsInvalid(true);
      return;
    }

    setIsInvalid(false);
    setTabLoading(activeTab.id, true);

    try {
      const requestToSend = { ...activeTab.request };
      
      // Resolve variables if an environment is active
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
      
      // Add to history
      addEntry(requestToSend.method, requestToSend.url, requestToSend);
    } catch (error) {
      console.error('[v0] Request failed:', error);
    } finally {
      setTabLoading(activeTab.id, false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) {
      handleSendRequest();
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-1 p-4 bg-card border-b border-border">
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setIsInvalid(false);
            }}
            onKeyPress={handleKeyPress}
            placeholder="https://api.example.com/endpoint?query=params"
            className={`w-full bg-input border rounded px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${
              isInvalid
                ? 'border-red-500/50 focus:ring-red-500/30'
                : 'border-border focus:ring-api-orange/30'
            }`}
          />
          {isInvalid && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500">
              <AlertCircle size={18} />
            </div>
        )}
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsSaveDialogOpen(true)}
            variant="outline"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 font-semibold flex items-center gap-2"
            title="Save request to collection"
          >
            <Save size={16} />
            Save
          </Button>
          <Button
            onClick={handleSendRequest}
            className="bg-api-orange hover:bg-api-orange/80 text-white font-semibold flex items-center gap-2"
          >
            <Send size={16} />
            Send
          </Button>
        </div>
      </div>

      {/* Resolved URL Helper */}
      {hasVariables && activeEnv && resolvedUrl !== value && (
        <div className="px-4 py-2 bg-zinc-800/50 border-l-2 border-api-orange rounded text-xs text-zinc-400">
          <div className="mb-1 font-semibold text-zinc-300">Resolved URL:</div>
          <VariableHighlighter text={resolvedUrl} variables={activeEnv.variables} />
        </div>
      )}

      {getActiveTab() && (
        <SaveDialog
          isOpen={isSaveDialogOpen}
          request={getActiveTab()!.request}
          onClose={() => setIsSaveDialogOpen(false)}
          onSave={(collectionId, folderId, requestName) => {
            const activeTab = getActiveTab();
            if (!activeTab) return;

            const { addSavedRequest } = require('@/stores/collectionsStore').useCollectionsStore.getState();
            const savedRequest = {
              ...activeTab.request,
              name: requestName,
              savedAt: new Date().toISOString(),
            };
            addSavedRequest(collectionId, folderId, savedRequest);
            setIsSaveDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}
