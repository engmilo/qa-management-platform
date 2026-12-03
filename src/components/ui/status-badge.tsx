import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';


export type BadgeTone = 'slate' | 'green' | 'red' | 'blue' | 'orange' | 'yellow' | 'amber' | 'teal' | 'violet';

const tones: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  teal: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
};

export function formatBadgeLabel(value: string | null | undefined) {
  if (!value) return '';
  return String(value).replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (['open', 'new', 'reopened', 'failed', 'blocked'].includes(s)) return 'red';
  if (['fixed', 'closed', 'completed', 'active', 'passed', 'done'].includes(s)) return 'green';
  if (['in_progress', 'planning', 'ready_for_retest', 'running', 'in-progress'].includes(s)) return 'blue';
  if (['delayed', 'pending'].includes(s)) return 'orange';
  if (['cancelled', 'canceled', 'rejected'].includes(s)) return 'red';
  if (['released'].includes(s)) return 'teal';
  if (['archived'].includes(s)) return 'violet';
  return 'slate';
}

export function getSeverityTone(severity?: string | null): BadgeTone {
  const s = String(severity ?? '').toLowerCase();
  if (['critical', 'blocker'].includes(s)) return 'red';
  if (['major', 'high'].includes(s)) return 'orange';
  if (['minor', 'medium'].includes(s)) return 'yellow';
  if (['trivial', 'low'].includes(s)) return 'green';
  return 'slate';
}

export function getMilestoneTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'planned') return 'slate';
  if (s === 'planning') return 'amber';
  if (s === 'in_progress') return 'blue';
  if (s === 'delayed') return 'orange';
  if (s === 'completed') return 'green';
  if (s === 'released') return 'teal';
  if (s === 'cancelled') return 'red';
  if (s === 'archived') return 'violet';
  return 'slate';
}

export function StatusBadge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-block px-2 py-0.5 rounded text-xs font-normal capitalize', tones[tone], className)}>
      {children}
    </span>
  );
}