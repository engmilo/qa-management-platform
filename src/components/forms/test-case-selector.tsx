'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';

export type TestCaseOption = { id: string; case_key?: string; title?: string };

export function TestCaseSelector({ projectId, value, onChange, disabled = false }: { projectId: string; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { tx } = useTranslation();
  const [cases, setCases] = useState<TestCaseOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsNarrow(mq.matches && !window.CSS?.supports('appearance: base-select'));
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!projectId) { setCases([]); setLoading(false); return; }
    let ignore = false;
    setLoading(true);
    fetch(`/api/test-cases?projectId=${encodeURIComponent(projectId)}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!ignore && r.ok) setCases(Array.isArray(d.testCases) ? d.testCases : []);
      })
      .catch(() => { if (!ignore) setCases([]); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [projectId]);

  const hasValue = !value || cases.some((c) => c.id === value);

  // iOS Safari anchors the native select popover to the selected option text.
  // A long selected label drags the popover off the right edge of the screen,
  // so shorten option labels on narrow screens only. The base-select
  // picker is width constrained and wraps, so it keeps full labels.
  const optionLabel = (c: TestCaseOption) => {
    const full = c.case_key ? `${c.case_key}, ${c.title ?? ''}` : (c.title ?? c.id);
    return isNarrow && full.length > 44 ? `${full.slice(0, 43).trimEnd()}…` : full;
  };

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={!projectId || loading || disabled}
      className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded font-normal px-3 py-2 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] disabled:opacity-60 dark:[color-scheme:dark]"
    >
      <option value="">{!projectId ? tx('Select a project first') : loading ? tx('Loading test cases...') : tx('No linked test case')}</option>
      {!hasValue && <option value={value}>{tx('Linked test case (not in project list)')}</option>}
      {cases.map((c) => (
        <option key={c.id} value={c.id}>{optionLabel(c)}</option>
      ))}
    </select>
  );
}
