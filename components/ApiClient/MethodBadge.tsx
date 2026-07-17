import type { HTTPMethod } from '@/types/api';
import { METHOD_COLORS } from '@/lib/constants';

interface MethodBadgeProps {
  method: HTTPMethod;
  size?: 'sm' | 'md' | 'lg';
}

export function MethodBadge({ method, size = 'md' }: MethodBadgeProps) {
  const colors = METHOD_COLORS[method];
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-1' : size === 'lg' ? 'text-base px-3 py-2' : 'text-sm px-2.5 py-1.5';

  return (
    <div
      className={`${sizeClass} font-semibold ${colors.bg} ${colors.text} border ${colors.border} rounded inline-block font-mono`}
    >
      {method}
    </div>
  );
}
