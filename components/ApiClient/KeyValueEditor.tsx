'use client';

import { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { KeyValuePair } from '@/types/api';

interface KeyValueEditorProps {
  items: KeyValuePair[];
  onItemsChange: (items: KeyValuePair[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

export function KeyValueEditor({
  items,
  onItemsChange,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
}: KeyValueEditorProps) {
  const handleAddRow = () => {
    const newItem: KeyValuePair = {
      id: Math.random().toString(36).substring(7),
      key: '',
      value: '',
      enabled: true,
    };
    onItemsChange([...items, newItem]);
  };

  const handleRemoveRow = (id: string) => {
    onItemsChange(items.filter((item) => item.id !== id));
  };

  const handleToggleEnabled = (id: string) => {
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  };

  const handleKeyChange = (id: string, newKey: string) => {
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, key: newKey } : item
      )
    );
  };

  const handleValueChange = (id: string, newValue: string) => {
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, value: newValue } : item
      )
    );
  };

  return (
    <div className="space-y-0">
      {/* Header Row */}
      <div className="flex items-center h-9 px-3 border-b border-zinc-700 bg-zinc-800/30">
        <div className="w-6 flex-shrink-0" />
        <div className="flex-1 text-xs text-zinc-500 font-semibold uppercase px-3">{keyPlaceholder}</div>
        <div className="flex-1 text-xs text-zinc-500 font-semibold uppercase px-3">{valuePlaceholder}</div>
        <div className="text-xs text-zinc-500 font-semibold uppercase px-3">Description</div>
        <div className="w-6 flex-shrink-0" />
      </div>

      {/* Rows */}
      <div className="space-y-0">
        {items.map((item) => (
          <div
            key={item.id}
            className="group flex items-center h-11 px-3 border-b border-zinc-800 hover:bg-zinc-800/30 transition-colors"
          >
            {/* Checkbox */}
            <input
              type="checkbox"
              checked={item.enabled}
              onChange={() => handleToggleEnabled(item.id)}
              className="w-4 h-4 cursor-pointer flex-shrink-0 rounded border-zinc-600 bg-zinc-700"
            />

            {/* Key Column */}
            <div className="flex-1 px-3">
              <input
                type="text"
                value={item.key}
                onChange={(e) => handleKeyChange(item.id, e.target.value)}
                placeholder={keyPlaceholder}
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-600 outline-none"
              />
              <div className="text-xs text-zinc-500 mt-0.5">string</div>
            </div>

            {/* Value Column */}
            <div className="flex-1 px-3">
              <input
                type="text"
                value={item.value}
                onChange={(e) => handleValueChange(item.id, e.target.value)}
                placeholder={valuePlaceholder}
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-600 outline-none"
              />
            </div>

            {/* Description Column */}
            <div className="text-xs text-zinc-600 px-3 flex-shrink-0">-</div>

            {/* Delete Button */}
            <button
              onClick={() => handleRemoveRow(item.id)}
              className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-red-400 transition-all ml-2 flex-shrink-0"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Add Row Button */}
      <button
        onClick={handleAddRow}
        className="w-full px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-900 hover:bg-zinc-800 transition-colors border-t border-zinc-800 flex items-center justify-center gap-1.5"
      >
        <Plus size={14} />
        Add
      </button>
    </div>
  );
}
