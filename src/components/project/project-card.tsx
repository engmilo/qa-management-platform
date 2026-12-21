'use client';
import { useTranslation } from '@/lib/i18n';
import { formatBadgeLabel } from '@/components/ui/status-badge';

interface ProjectCardProps {
  id: string;
  key: string;
  name: string;
  description: string;
  status: string;
  requirements: number;
  testCases: number;
  passRate: number;
}

export function ProjectCard({ key, name, description, status, requirements, testCases, passRate }: ProjectCardProps) {
  const { tx } = useTranslation();
  return (
    <div className="qmp-card p-5 hover:border-[var(--app-border-strong)] transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[var(--app-muted)]">{key}</span>
            <span className={`text-[0.71875rem] font-medium px-2 py-0.5 rounded-md ${
              status === 'active'
                ? 'bg-[var(--app-success-soft)] text-[var(--app-success-text)]'
                : 'bg-[var(--app-surface-3)] text-[var(--app-text-2)]'
            }`}>
              {tx(formatBadgeLabel(status))}
            </span>
          </div>
          <h3 className="text-base font-semibold text-[var(--app-text)] mt-2">{name}</h3>
        </div>
      </div>

      <p className="text-[0.8125rem] text-[var(--app-muted)] mb-4">{description}</p>

      <div className="space-y-2 text-[0.8125rem]">
        <div className="flex justify-between">
          <span className="text-[var(--app-muted)]">{tx('Requirements')}</span>
          <span className="text-[var(--app-text)] font-medium">{requirements}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--app-muted)]">{tx('Test Cases')}</span>
          <span className="text-[var(--app-text)] font-medium">{testCases}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--app-muted)]">{tx('Pass Rate')}</span>
          <span className="text-[var(--app-text)] font-medium">{passRate}%</span>
        </div>
      </div>
    </div>
  );
}
