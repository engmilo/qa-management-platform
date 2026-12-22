'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';

export type TestCaseOption = { id: string; case_key?: string; title?: string };

export function TestCaseSelector({ projectId, value, onChange, disabled = false }: { projectId: string; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { tx } = useTranslation();
  const [cases, setCases] = useState<TestCaseOption[]>([]);
  const [loading, setLoading] = useState(false);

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

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={!projectId || loading || disabled}
      className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded font-normal px-3 py-2 text-sm bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] disabled:opacity-60 dark:[color-scheme:dark]"
    >
      <option value="">{!projectId ? tx('Select a project first') : loading ? tx('Loading test cases...') : tx('No linked test case')}</option>
      {!hasValue && <option value={value}>{tx('Linked test case (not in project list)')}</option>}
      {cases.map((c) => (
        <option key={c.id} value={c.id}>{c.case_key ? `${c.case_key}, ${c.title ?? ''}` : (c.title ?? c.id)}</option>
      ))}
    </select>
  );
}
