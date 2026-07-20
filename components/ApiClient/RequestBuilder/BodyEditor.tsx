'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { KeyValueEditor } from '@/components/ApiClient/KeyValueEditor';
import { BODY_TYPES, RAW_BODY_TYPES } from '@/lib/constants';
import type { RequestBody, BodyMode, RawSubType } from '@/types/request';

interface BodyEditorProps {
  body: RequestBody;
  onChange: (body: RequestBody) => void;
}

const getRawPlaceholder = (rawType?: RawSubType) => {
  switch (rawType) {
    case 'json':
      return '{\n  "key": "value"\n}';
    case 'xml':
      return '<?xml version="1.0"?>\n<root></root>';
    case 'html':
      return '<div>Hello</div>';
    case 'javascript':
      return 'query Example {\n  field\n}';
    default:
      return 'Request body content';
  }
};

export function BodyEditor({ body, onChange }: BodyEditorProps) {
  const handleModeChange = (mode: BodyMode) => {
    onChange({
      ...body,
      mode,
      rawType: mode === 'raw' ? body.rawType || 'json' : undefined,
      formFields: mode === 'form-data' || mode === 'urlencoded' ? body.formFields || [] : undefined,
      rawContent: mode === 'none' ? '' : body.rawContent || '',
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">Body Type</label>
          <Select value={body.mode} onValueChange={(value) => handleModeChange(value as BodyMode)}>
            <SelectTrigger className="w-full md:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BODY_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {body.mode === 'raw' ? (
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Raw Type</label>
            <Select
              value={body.rawType || 'json'}
              onValueChange={(value) =>
                onChange({
                  ...body,
                  rawType: value as RawSubType,
                })
              }
            >
              <SelectTrigger className="w-full md:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RAW_BODY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {(body.mode === 'form-data' || body.mode === 'urlencoded') && (
        <KeyValueEditor
          items={body.formFields || []}
          onItemsChange={(items) =>
            onChange({
              ...body,
              formFields: items,
            })
          }
          keyPlaceholder="Field name"
          valuePlaceholder="Field value"
        />
      )}

      {body.mode !== 'none' && body.mode !== 'form-data' && body.mode !== 'urlencoded' && (
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">Body Content</label>
          <textarea
            value={body.rawContent || ''}
            onChange={(event) =>
              onChange({
                ...body,
                rawContent: event.target.value,
              })
            }
            placeholder={getRawPlaceholder(body.rawType)}
            className="h-64 w-full resize-none rounded border border-border bg-input px-4 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-api-orange/30"
          />
        </div>
      )}
    </div>
  );
}
