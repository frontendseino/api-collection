'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MethodBadge } from '../MethodBadge';
import { HTTP_METHODS } from '@/lib/constants';
import type { HTTPMethod } from '@/types/api';

interface MethodSelectorProps {
  method: HTTPMethod;
  onChange: (method: HTTPMethod) => void;
}

export function MethodSelector({ method, onChange }: MethodSelectorProps) {
  return (
    <Select value={method} onValueChange={(v) => onChange(v as HTTPMethod)}>
      <SelectTrigger className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {HTTP_METHODS.map((m) => (
          <SelectItem key={m} value={m}>
            <MethodBadge method={m} size="sm" />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
