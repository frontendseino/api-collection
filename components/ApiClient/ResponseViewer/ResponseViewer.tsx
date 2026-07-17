'use client';

import { Loader2 } from 'lucide-react';
import { ResponseStatusBar } from './ResponseStatusBar';
import { ResponseTabs } from './ResponseTabs';
import { useRequest } from '@/context/RequestContext';

export function ResponseViewer() {
  const { getActiveTab } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const { response, isLoading } = activeTab;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-card p-8">
        <Loader2 className="w-8 h-8 animate-spin text-api-orange mb-3" />
        <p className="text-muted-foreground">Sending request...</p>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-card p-8">
        <p className="text-lg font-semibold text-foreground mb-2">Ready to test</p>
        <p className="text-muted-foreground text-sm text-center max-w-sm">
          Enter a URL and click Send to see the response here. You can customize your request with
          params, headers, body, and auth.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-card">
      <ResponseStatusBar response={response} />
      <div className="flex-1 overflow-hidden">
        <ResponseTabs response={response} />
      </div>
    </div>
  );
}
