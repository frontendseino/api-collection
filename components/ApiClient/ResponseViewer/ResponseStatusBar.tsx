'use client';

import { Clock, Database } from 'lucide-react';
import { StatusBadge } from '../StatusBadge';
import type { Response } from '@/types/api';

interface ResponseStatusBarProps {
  response: Response;
}

export function ResponseStatusBar({ response }: ResponseStatusBarProps) {
  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="flex items-center gap-4 p-4 bg-background border-b border-border">
      <StatusBadge status={response.status} statusText={response.statusText} />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock size={16} />
        <span>{response.time}ms</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Database size={16} />
        <span>{formatSize(response.size)}</span>
      </div>
    </div>
  );
}
