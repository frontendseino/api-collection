import { getStatusColor } from '@/lib/constants';

interface StatusBadgeProps {
  status: number;
  statusText?: string;
}

export function StatusBadge({ status, statusText }: StatusBadgeProps) {
  const colorClass = getStatusColor(status);

  return (
    <div className={`px-3 py-1.5 rounded font-mono text-sm font-semibold ${colorClass}`}>
      {status} {statusText && `(${statusText})`}
    </div>
  );
}
