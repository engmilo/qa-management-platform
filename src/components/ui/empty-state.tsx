'use client';

import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import type { LucideIcon } from 'lucide-react';

/* =========================================================================
   Shared empty state component
   Shows an icon, title, optional explanation, and optional CTA button.
   CTA is only rendered when the user can actually perform that action.
   ========================================================================= */

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  /** If false, the CTA button is hidden entirely */
  canAction?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  canAction = true,
  className,
}: EmptyStateProps) {
  const { tx } = useTranslation();
  return (
    <div
      className={cn(
        'qmp-card p-8 sm:p-10 flex flex-col items-center justify-center text-center',
        className,
      )}
      role="status"
    >
      <div className="w-12 h-12 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0 mb-4">
        <Icon className="w-6 h-6 text-[var(--app-accent-text)]" />
      </div>
      <h3 className="text-[0.9375rem] font-semibold text-[var(--app-text)]">{tx(title)}</h3>
      {description && (
        <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-[var(--app-muted)] max-w-sm">
          {tx(description)}
        </p>
      )}
      {actionLabel && actionHref && canAction && (
        <Link
          href={actionHref}
          className="qmp-btn qmp-btn-primary mt-5 inline-flex items-center gap-1.5"
        >
          {tx(actionLabel)}
        </Link>
      )}
    </div>
  );
}
