'use client';

import { KeyValueEditor } from '../../KeyValueEditor';
import { useRequest } from '@/context/RequestContext';

export function HeadersTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const handleHeadersChange = (newHeaders: typeof activeTab.request.headers) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      headers: newHeaders,
    }));
  };

  return (
    <div className="p-4">
      <KeyValueEditor
        items={activeTab.request.headers}
        onItemsChange={handleHeadersChange}
        keyPlaceholder="Header name"
        valuePlaceholder="Header value"
      />
    </div>
  );
}
