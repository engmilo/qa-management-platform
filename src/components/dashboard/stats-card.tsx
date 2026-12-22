'use client';
import { useTranslation } from '@/lib/i18n';

interface StatsCardProps {
  label: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down';
}

export function StatsCard({ label, value, change, trend = 'up' }: StatsCardProps) {
  const { tx } = useTranslation();
  return (
    <div className="qmp-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.71875rem] font-semibold text-[var(--app-muted)] uppercase tracking-[0.06em]">{tx(label)}</p>
          <p className="text-[1.75rem] font-semibold text-[var(--app-text)] mt-2 leading-none tracking-[-0.03em]">{value}</p>
        </div>
        {change && (
          <span className={`text-[0.71875rem] font-medium px-2 py-0.5 rounded-md ${trend === 'up' ? 'bg-[var(--app-success-soft)] text-[var(--app-success-text)]' : 'bg-[var(--app-danger-soft)] text-[var(--app-danger-text)]'}`}>
            {tx(change)}
          </span>
        )}
      </div>
    </div>
  );
}
