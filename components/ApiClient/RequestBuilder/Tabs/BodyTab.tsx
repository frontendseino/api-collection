'use client';

import { useRequest } from '@/context/RequestContext';
import { BodyEditor } from '../BodyEditor';

export function BodyTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  return (
    <div className="p-4">
      <BodyEditor
        body={activeTab.request.body}
        onChange={(body) =>
          updateTabRequest(activeTab.id, (req) => ({
            ...req,
            body,
          }))
        }
      />
    </div>
  );
}
