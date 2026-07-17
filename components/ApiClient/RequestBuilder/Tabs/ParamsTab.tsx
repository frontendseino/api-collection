'use client';

import { KeyValueEditor } from '../../KeyValueEditor';
import { useRequest } from '@/context/RequestContext';

export function ParamsTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const handleParamsChange = (newParams: typeof activeTab.request.params) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      params: newParams,
    }));
  };

  return (
    <div className="p-4">
      <KeyValueEditor
        items={activeTab.request.params}
        onItemsChange={handleParamsChange}
        keyPlaceholder="Param name"
        valuePlaceholder="Param value"
      />
    </div>
  );
}
