'use client';

interface ConfirmDeleteDialogProps {
  type: 'collection' | 'request' | 'folder';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteDialog({ type, onConfirm, onCancel }: ConfirmDeleteDialogProps) {
  const messages = {
    collection: {
      title: 'Delete Collection?',
      description: 'This will delete the collection and all requests within it. This action cannot be undone.',
    },
    request: {
      title: 'Delete Request?',
      description: 'This request will be permanently deleted. This action cannot be undone.',
    },
    folder: {
      title: 'Delete Folder?',
      description: 'This will delete the folder and all requests within it. This action cannot be undone.',
    },
  };

  const message = messages[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl p-6 max-w-sm">
        <h2 className="text-lg font-semibold text-zinc-100 mb-2">{message.title}</h2>
        <p className="text-sm text-zinc-400 mb-6">{message.description}</p>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
