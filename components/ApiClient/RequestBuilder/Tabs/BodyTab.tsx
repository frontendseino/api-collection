'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRequest } from '@/context/RequestContext';
import { BODY_TYPES } from '@/lib/constants';
import type { BodyType } from '@/types/api';

export function BodyTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const { body } = activeTab.request;

  const handleBodyTypeChange = (newType: BodyType) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      body: {
        ...req.body,
        type: newType,
        content: newType === 'none' ? '' : req.body.content,
      },
    }));
  };

  const handleContentChange = (newContent: string) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      body: {
        ...req.body,
        content: newContent,
      },
    }));
  };

  return (
    <div className="p-4 space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground block mb-2">Body Type</label>
        <Select value={body.type} onValueChange={(v) => handleBodyTypeChange(v as BodyType)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BODY_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type === 'none' ? 'None' : type.charAt(0).toUpperCase() + type.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {body.type !== 'none' && (
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Body Content</label>
          <textarea
            value={body.content}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder={
              body.type === 'json'
                ? '{\n  "key": "value"\n}'
                : body.type === 'xml'
                  ? '<?xml version="1.0"?>\n<root></root>'
                  : 'key1=value1&key2=value2'
            }
            className="w-full h-64 bg-input border border-border rounded px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-api-orange/30 resize-none"
          />
        </div>
      )}
    </div>
  );
}
