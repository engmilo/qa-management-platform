'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { Play, Sparkles } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { isSandboxEmail } from '@/lib/demo-account';
import { SANDBOX_TOUR_EVENT } from '@/components/dashboard/sandbox-cursor-tour';

export function SandboxDemoFlow({ variant = 'full' }: { variant?: 'full' | 'compact' }) {
  const { tx } = useTranslation();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    supabase.auth.getUser().then(({ data }) => {
      const userEmail = data.user?.email ?? null;
      if (isSandboxEmail(userEmail)) setEmail(userEmail);
    });
  }, []);

  if (!email) return null;

  if (variant === 'compact') {
    return (
      <section className="qmp-card px-4 py-3 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Sparkles className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
          <p className="text-[0.8125rem] text-[var(--app-muted)] min-w-0">
            <span className="font-semibold text-[var(--app-text)]">{tx('Sandbox demo')}</span>{' '}
            {tx('Explore the data, watch the guided demo, or reset from the header.')}
          </p>
        </div>
        <button
          type="button"
          onClick={(event) => window.dispatchEvent(new CustomEvent(SANDBOX_TOUR_EVENT, {
            detail: { x: event.clientX, y: event.clientY },
          }))}
          className="qmp-btn qmp-btn-secondary shrink-0"
        >
          <Play className="w-4 h-4" />
          {tx('Watch guided demo')}
        </button>
      </section>
    );
  }

  return (
    <section className="qmp-card p-4 sm:p-5 mb-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-[var(--app-accent-text)]" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-semibold text-[var(--app-text)]">{tx('Private sandbox demo')}</h2>
          <p className="text-[0.8125rem] leading-relaxed text-[var(--app-muted)] mt-1">
            {tx('This sandbox starts empty and is yours alone. Watch a guided demo: a cursor creates an organization, project, milestone, requirement, test plan, test suite, test case, test run, and defect in the real UI. Or explore on your own and reset anytime from the header.')}
          </p>
        </div>
        <div className="col-span-2 flex flex-wrap gap-2 sm:col-start-2">
          <button
            type="button"
            onClick={(event) => window.dispatchEvent(new CustomEvent(SANDBOX_TOUR_EVENT, {
              detail: { x: event.clientX, y: event.clientY },
            }))}
            className="qmp-btn qmp-btn-primary"
          >
            <Play className="w-4 h-4" />
            {tx('Watch guided demo')}
          </button>
        </div>
      </div>
    </section>
  );
}
