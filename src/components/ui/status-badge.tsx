'use client';
import type { ReactNode } from 'react';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type BadgeTone = 'slate' | 'green' | 'red' | 'blue' | 'orange' | 'yellow' | 'amber' | 'teal' | 'violet' | 'purple' | 'cyan' | 'pink' | 'indigo' | 'emerald' | 'fuchsia' | 'rose';

const TONE_SLATE = 'bg-[var(--app-surface-3)] text-[var(--app-text-2)]';
const TONE_ACCENT = 'bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]';
const TONE_SUCCESS = 'bg-[var(--app-success-soft)] text-[var(--app-success-text)]';
const TONE_WARNING = 'bg-[var(--app-warning-soft)] text-[var(--app-warning-text)]';
const TONE_DANGER = 'bg-[var(--app-danger-soft)] text-[var(--app-danger-text)]';

const toneClasses: Record<BadgeTone, string> = {
  slate: TONE_SLATE,
  green: TONE_SUCCESS,
  red: TONE_DANGER,
  blue: TONE_ACCENT,
  orange: TONE_WARNING,
  yellow: TONE_WARNING,
  amber: TONE_WARNING,
  teal: TONE_ACCENT,
  violet: TONE_ACCENT,
  purple: TONE_ACCENT,
  cyan: TONE_ACCENT,
  pink: TONE_ACCENT,
  indigo: TONE_ACCENT,
  emerald: TONE_SUCCESS,
  fuchsia: TONE_ACCENT,
  rose: TONE_DANGER,
};

export function getToneClass(tone: BadgeTone): string {
  return toneClasses[tone];
}

export function StatusBadge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  const { tx } = useTranslation();
  const label = typeof children === 'string' ? tx(formatBadgeLabel(children)) : children;
  return <span className={cn('inline-flex items-center whitespace-nowrap shrink-0 px-2 py-0.5 rounded-md text-[0.71875rem] font-medium leading-[1.55] capitalize', toneClasses[tone], className)}>{label}</span>;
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
