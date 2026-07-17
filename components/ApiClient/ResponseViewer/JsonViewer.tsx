'use client';

import { isValidJson, formatJson } from '@/lib/api-client';

interface JsonViewerProps {
  content: string;
  isRaw?: boolean;
}

export function JsonViewer({ content, isRaw = false }: JsonViewerProps) {
  const formatted = isRaw ? content : formatJson(content);
  const isJson = isValidJson(content);

  return (
    <pre className="w-full h-full bg-input border border-border rounded p-4 text-sm font-mono text-foreground overflow-auto whitespace-pre-wrap break-words">
      <code>{formatted}</code>
    </pre>
  );
}
