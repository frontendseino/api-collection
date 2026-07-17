'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useHistoryStore } from '@/stores/historyStore';
import { HistoryItem } from './HistoryItem';
import { SaveDialog } from '../Collections/SaveDialog';
import { useRequest } from '@/context/RequestContext';
import { ConfirmDeleteDialog } from '../Collections/ConfirmDeleteDialog';

interface HistoryProps {
  onOpenRequest: (request: any) => void;
}

export function History({ onOpenRequest }: HistoryProps) {
  const { entries, clearHistory } = useHistoryStore();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleOpenHistory = (request: any) => {
    const newTabId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    onOpenRequest(request);
  };

  const handleSaveFromHistory = (request: any) => {
    setSelectedRequest(request);
    setSaveDialogOpen(true);
  };

  const handleConfirmClear = () => {
    clearHistory();
    setConfirmClearOpen(false);
  };

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-4">
        <p className="text-sm text-muted-foreground">No request history yet</p>
        <p className="text-xs text-muted-foreground mt-1">Requests will appear here as you send them</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-zinc-800 p-3 flex justify-between items-center">
        <h3 className="font-semibold text-sm text-foreground">History</h3>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setConfirmClearOpen(true)}
          className="border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-500/30 h-7 px-2"
          title="Clear all history"
        >
          <Trash2 size={14} />
        </Button>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto">
        {entries.map((entry) => (
          <HistoryItem
            key={entry.id}
            entry={entry}
            onClick={() => handleOpenHistory(entry.request)}
            onSave={() => handleSaveFromHistory(entry.request)}
          />
        ))}
      </div>

      {/* Save Dialog */}
      {selectedRequest && (
        <SaveDialog
          isOpen={saveDialogOpen}
          request={selectedRequest}
          onClose={() => setSaveDialogOpen(false)}
          onSave={(collectionId, folderId, requestName) => {
            const { addSavedRequest } = require('@/stores/collectionsStore')
              .useCollectionsStore.getState();
            const savedRequest = {
              ...selectedRequest,
              name: requestName,
              savedAt: new Date().toISOString(),
            };
            addSavedRequest(collectionId, folderId, savedRequest);
            setSaveDialogOpen(false);
          }}
        />
      )}

      {/* Confirm Clear Dialog */}
      <ConfirmDeleteDialog
        isOpen={confirmClearOpen}
        title="Clear History"
        message="Are you sure you want to clear all request history? This cannot be undone."
        confirmText="Clear"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
