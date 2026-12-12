import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'slate' | 'green' | 'red' | 'blue' | 'orange' | 'yellow' | 'amber' | 'teal' | 'violet' | 'purple' | 'cyan' | 'pink' | 'indigo' | 'emerald' | 'fuchsia' | 'rose';

const toneClasses: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  teal: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  cyan: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  fuchsia: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/40 dark:text-fuchsia-300',
  rose: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

export function getToneClass(tone: BadgeTone): string {
  return toneClasses[tone];
}

export function StatusBadge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={cn('inline-block lg:text-xs whitespace-nowrap shrink-0 px-2 py-0.5 rounded capitalize font-normal', toneClasses[tone], className)}>{children}</span>;
}

export function formatBadgeLabel(value?: string | null): string {
  if (!value) return '';
  if (String(value).toLowerCase() === 'e2e') return 'E2E';
  return String(value).replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getSeverityTone(severity?: string | null): BadgeTone {
  const s = String(severity ?? '').toLowerCase();
  if (['critical', 'blocker'].includes(s)) return 'red';
  if (['major', 'high'].includes(s)) return 'orange';
  if (['minor', 'medium'].includes(s)) return 'yellow';
  if (['trivial', 'low'].includes(s)) return 'green';
  return 'slate';
}

export function getStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (['open', 'new'].includes(s)) return 'red';
  if (s === 'in_progress') return 'blue';
  if (s === 'fixed') return 'green';
  if (s === 'closed') return 'slate';
  if (s === 'rejected') return 'red';
  return 'slate';
}

export function getMilestoneTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'planning') return 'amber';
  if (s === 'in_progress') return 'blue';
  if (s === 'delayed') return 'orange';
  if (s === 'completed') return 'green';
  if (s === 'released') return 'teal';
  if (s === 'cancelled') return 'red';
  if (s === 'archived') return 'violet';
  return 'slate';
}

export function getRequirementTypeTone(type?: string | null): BadgeTone {
  const s = String(type ?? '').toLowerCase();
  if (s === 'functional') return 'blue';
  if (s === 'business') return 'teal';
  if (s === 'performance') return 'orange';
  if (s === 'security') return 'purple';
  if (s === 'technical') return 'cyan';
  if (s === 'user_story') return 'amber';
  if (s === 'automation') return 'green';
  if (s === 'regression') return 'pink';
  if (s === 'e2e') return 'indigo';
  return 'slate';
}

export function getPriorityTone(priority?: string | null): BadgeTone {
  const s = String(priority ?? '').toLowerCase();
  if (s === 'critical') return 'red';
  if (s === 'high') return 'orange';
  if (s === 'medium') return 'amber';
  if (s === 'low') return 'green';
  return 'slate';
}

export function getRequirementStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'under_review') return 'violet';
  if (s === 'in_review') return 'blue';
  if (s === 'approved') return 'green';
  if (s === 'implemented') return 'teal';
  if (s === 'verified') return 'emerald';
  if (s === 'rejected') return 'red';
  return 'slate';
}

export function getTestPlanStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'active') return 'blue';
  if (s === 'draft') return 'amber';
  if (s === 'planning') return 'slate';
  if (s === 'in_progress') return 'teal';
  if (s === 'completed') return 'green';
  if (s === 'archived') return 'violet';
  if (s === 'cancelled') return 'red';
  return 'slate';
}

export function getTestCaseStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'approved') return 'green';
  if (s === 'ready') return 'blue';
  if (s === 'in_review' || s === 'review') return 'violet';
  if (s === 'draft') return 'amber';
  return 'slate';
}

export function getTestCaseTypeTone(type?: string | null): BadgeTone {
  const s = String(type ?? '').toLowerCase();
  if (s === 'functional') return 'blue';
  if (s === 'regression') return 'pink';
  if (s === 'smoke') return 'amber';
  if (s === 'usability') return 'violet';
  if (s === 'security') return 'purple';
  if (s === 'performance') return 'orange';
  if (s === 'integration') return 'teal';
  if (s === 'exploratory') return 'emerald';
  if (s === 'ui') return 'cyan';
  if (s === 'api') return 'indigo';
  if (s === 'automation') return 'green';
  if (s === 'e2e') return 'fuchsia';
  if (s === 'uat') return 'rose';
  return 'slate';
}

export function getAutomationTone(status?: string | null): BadgeTone {
  const s = String(status ?? 'manual').toLowerCase();
  if (s === 'automated') return 'green';
  if (s === 'to_automate') return 'amber';
  return 'slate';
}

export function getTestRunStatusTone(status?: string | null): BadgeTone {
  const s = String(status ?? '').toLowerCase();
  if (s === 'completed' || s === 'passed') return 'green';
  if (s === 'in_progress' || s === 'running') return 'blue';
  if (s === 'failed') return 'red';
  if (s === 'blocked') return 'orange';
  return 'slate';
}