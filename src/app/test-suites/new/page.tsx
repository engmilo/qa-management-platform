'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRequireWrite } from '@/lib/use-require-write';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { inputCls, FormField, FormSelect } from '@/components/ui/form-fields';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Project = { id: string; name: string };
type Plan = { id: string; name: string };

type Row = Record<string, unknown>;

function normalizeProjects(data: unknown): Project[] {
  const obj = data as Record<string, unknown>;
  const rawList: Row[] = Array.isArray(data) ? (data as Row[]) : Array.isArray(obj?.projects) ? (obj.projects as Row[]) : Array.isArray(obj?.data) ? (obj.data as Row[]) : [];
  return rawList.map((raw: Row) => ({ id: String(raw?.id ?? raw?.project_id ?? ''), name: String(raw?.name ?? raw?.title ?? raw?.key ?? '') })).filter((p) => p.id && p.name);
}

function normalizePlans(data: unknown): Plan[] {
  const obj2 = data as Record<string, unknown>;
  const rawList: Row[] = Array.isArray(data) ? (data as Row[]) : Array.isArray(obj2?.testPlans) ? (obj2.testPlans as Row[]) : Array.isArray(obj2?.test_plans) ? (obj2.test_plans as Row[]) : Array.isArray(obj2?.plans) ? (obj2.plans as Row[]) : Array.isArray(obj2?.items) ? (obj2.items as Row[]) : Array.isArray(obj2?.data) ? (obj2.data as Row[]) : [];
  return rawList.map((raw: Row) => ({ id: String(raw?.id ?? ''), name: String(raw?.name ?? raw?.title ?? '') })).filter((p) => p.id && p.name);
}

function NewTestSuitePageForm() {
  const { tx } = useTranslation();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [projectId, setProjectId] = useState('');
  const [planId, setPlanId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
      const list = normalizeProjects(d); setProjects(list); if (list.length > 0) setProjectId(list[0].id);
    }).catch(() => {});
    fetch('/api/test-plans', { cache: 'no-store' }).then((r) => r.json()).then((d) => setPlans(normalizePlans(d))).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!projectId) { setError('Select a project.'); return; }
    if (!name.trim()) { setError('Suite Name is required.'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/test-suites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, testPlanId: planId || null, name: name.trim(), description: description.trim() }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Could not create test suite.');
      sessionStorage.setItem('testSuiteSaved', '1');
      router.push('/test-suites');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create test suite.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs mb-4">
              <Link href="/test-suites" className="text-[#276fbf] dark:text-[#4da3ff] hover:underline">{tx('← Test Suites')}</Link>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-hidden">
                <div className="px-6 py-4 dark:border-[#28374d] border-b border-[#e2e8f0] dark:border-[#28374d]">
                  <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Add Test Suite')}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">{tx('Group test cases inside a test plan')}</p>
                </div>

                <div className="p-6 space-y-4">
                  {error && (
                    <div className="p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{tx(error)}</div>
                  )}

                  <FormSelect
                    label={tx('PROJECT *')}
                    value={projectId}
                    onChange={setProjectId}
                    options={projects.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder={tx('Select a project')}
                  />

                  <FormSelect
                    label="TEST PLAN (OPTIONAL)"
                    value={planId}
                    onChange={setPlanId}
                    options={plans.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder={tx('No test plan')}
                  />

                  <FormField label={tx('SUITE NAME *')}>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tx('e.g. Login & Authentication')} className={inputCls} />
                  </FormField>

                  <FormField label={tx('DESCRIPTION')}>
                    <AutoGrowTextarea value={description} onChange={(e) => setDescription(e.target.value)} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={3} placeholder={tx('What does this suite cover?')} className={`${inputCls} resize-none overflow-hidden`} />
                  </FormField>
                </div>

              </div>
            <div className="mt-6 flex gap-3">
              <button type="submit" disabled={saving} className="qmp-btn qmp-btn-primary flex-1">{saving ? tx('Adding...') : tx('Add Test Suite')}</button>
              <Link href="/test-suites" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
            </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function NewTestSuitePage() {
  const { blocked } = useRequireWrite('/test-suites');
  if (blocked) return null;
  return <NewTestSuitePageForm />;
}
