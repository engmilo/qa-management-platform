'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRequireWrite } from '@/lib/use-require-write';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { inputCls, labelCls, FormField, FormSelect } from '@/components/ui/form-fields';
import { AlertTriangle, X } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Project = { id: string; name: string };
type Plan = { id: string; name: string };
type Requirement = { id: string; name: string };

type RawRecord = Record<string, unknown>;

function normalizeProjects(data: unknown): Project[] {
  const obj = data as { projects?: unknown; data?: unknown } | null;
  const rawList: RawRecord[] = Array.isArray(data) ? (data as RawRecord[]) : Array.isArray(obj?.projects) ? (obj.projects as RawRecord[]) : Array.isArray(obj?.data) ? (obj.data as RawRecord[]) : [];
  return rawList.map((raw: RawRecord) => ({
    id: String(raw?.id ?? raw?.project_id ?? ''),
    name: String(raw?.name ?? raw?.title ?? raw?.key ?? ''),
  })).filter((p) => p.id && p.name);
}

function normalizePlans(data: unknown): Plan[] {
  const obj = data as { testPlans?: unknown; test_plans?: unknown; plans?: unknown; items?: unknown; data?: unknown } | null;
  const rawList: RawRecord[] = Array.isArray(data) ? (data as RawRecord[]) : Array.isArray(obj?.testPlans) ? (obj.testPlans as RawRecord[]) : Array.isArray(obj?.test_plans) ? (obj.test_plans as RawRecord[]) : Array.isArray(obj?.plans) ? (obj.plans as RawRecord[]) : Array.isArray(obj?.items) ? (obj.items as RawRecord[]) : Array.isArray(obj?.data) ? (obj.data as RawRecord[]) : [];
  return rawList.map((raw: RawRecord) => ({
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? raw?.title ?? ''),
  })).filter((p) => p.id && p.name);
}

function normalizeReqs(data: unknown): Requirement[] {
  const obj = data as { requirements?: unknown; data?: unknown } | null;
  const rawList: RawRecord[] = Array.isArray(data) ? (data as RawRecord[]) : Array.isArray(obj?.requirements) ? (obj.requirements as RawRecord[]) : Array.isArray(obj?.data) ? (obj.data as RawRecord[]) : [];
  return rawList.map((raw: RawRecord) => ({
    id: String(raw?.id ?? ''),
    name: String((raw?.req_key || raw?.key || raw?.code) ? `${String(raw.req_key || raw.key || raw.code)} — ${String(raw.title ?? raw.name ?? '')}` : (raw?.title ?? raw?.name ?? '')),
  })).filter((r) => r.id && r.name);
}

function NewTestCasePageForm() {
  const { tx } = useTranslation();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [projectId, setProjectId] = useState('');
  const [planId, setPlanId] = useState('');
  const [caseKey, setCaseKey] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [preconditions, setPreconditions] = useState('');
  const [steps, setSteps] = useState([{ action: '', expected_result: '' }]);
  const [confirmRemoveIdx, setConfirmRemoveIdx] = useState<number | null>(null);
  const [category, setCategory] = useState('General');
  const [type, setType] = useState('functional');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('draft');
  const [selectedReqs, setSelectedReqs] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
      const list = normalizeProjects(d); setProjects(list); if (list.length > 0) setProjectId(list[0].id);
    }).catch(() => {});
    fetch('/api/test-plans', { cache: 'no-store' }).then((r) => r.json()).then((d) => setPlans(normalizePlans(d))).catch(() => {});
    fetch('/api/requirements', { cache: 'no-store' }).then((r) => r.json()).then((d) => setRequirements(normalizeReqs(d))).catch(() => {});
  }, []);

  const toggleReq = (id: string) => {
    setSelectedReqs((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const autoGrow = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  };

  const updateStep = (idx: number, field: 'action' | 'expected_result', val: string) => {
    setSteps((prev) => prev.map((s, i) => i === idx ? { ...s, [field]: val } : s));
  };
  const addStep = () => setSteps((prev) => [...prev, { action: '', expected_result: '' }]);
  const removeStep = (idx: number) => setSteps((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!projectId) { setError('Select a project.'); return; }
    if (!caseKey.trim()) { setError(tx('Test case key is required (e.g. TC-001).')); return; }
    if (!title.trim()) { setError('Title is required.'); return; }
    setSaving(true);
    try {
      const stepsPayload = steps.map((s, i) => ({
        step_number: i + 1, action: s.action.trim(), expected_result: s.expected_result.trim(),
      })).filter((s) => s.action);
      const res = await fetch('/api/test-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          caseKey: caseKey.trim(),
          title: title.trim(),
          description: description.trim(),
          preconditions: preconditions.trim(),
          steps: stepsPayload,
          category: category.trim() || tx('General'),
          testType: type,
          priority,
          status,
          testPlanId: planId || null,
          requirementIds: selectedReqs,
          project_id: projectId,
          case_key: caseKey.trim(),
          requirement_ids: selectedReqs,
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Could not create test case.');
      sessionStorage.setItem('testCaseSaved', '1');
      router.push('/test-cases');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create test case.');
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
              <Link href="/test-cases" className="text-[#276fbf] dark:text-[#4da3ff] hover:underline">{tx('← Back to Test Cases')}</Link>
            </div>

            <form onSubmit={handleSubmit}>
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-visible">
              <div className="px-6 py-4 dark:border-[#28374d] border-b border-[#e2e8f0] dark:border-[#28374d]">
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Add Test Case')}</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">{tx('Define steps to verify a requirement')}</p>
              </div>

              <div className="p-6 space-y-6">
                {error && (
                  <div className="p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{tx(error)}</div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormSelect
                    label={tx('PROJECT *')}
                    value={projectId}
                    onChange={setProjectId}
                    options={projects.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder={tx('Select a project')}
                  />
                  <FormSelect
                    label={tx('TEST PLAN (OPTIONAL)')}
                    value={planId}
                    onChange={setPlanId}
                    options={plans.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder={tx('No test plan')}
                  />
                </div>

                <FormField label={tx('CASE KEY *')}>
                  <input value={caseKey} onChange={(e) => setCaseKey(e.target.value.toUpperCase())} placeholder={tx('e.g. TC-001')} className={inputCls} />
                </FormField>

                <FormField label={tx('TITLE *')}>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tx('e.g. Verify login with valid credentials')} className={inputCls} />
                </FormField>

                <FormField label={tx('DESCRIPTION')}>
                  <AutoGrowTextarea value={description} onChange={(e) => setDescription(e.target.value)} onInput={autoGrow} rows={3} placeholder={tx('What does this test verify?')} className={`${inputCls} resize-none overflow-hidden block`} />
                </FormField>

                <FormField label={tx('PRECONDITIONS')}>
                  <AutoGrowTextarea value={preconditions} onChange={(e) => setPreconditions(e.target.value)} onInput={autoGrow} rows={2} placeholder={tx('e.g. User account exists, app is on login page')} className={`${inputCls} resize-none overflow-hidden block`} />
                </FormField>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2"><span className="text-sm font-semibold text-slate-900 dark:text-white">{tx('Steps & Expected Result')}</span>
                    <button type="button" onClick={addStep} className="inline-flex items-center justify-center bg-[#667eea] hover:bg-[#667eea] text-white font-normal px-3 h-9 min-h-[2.5rem] whitespace-nowrap rounded-xl ml-auto shrink-0 text-[0.8125rem] leading-5 tracking-normal">{tx('+ Add Step')}</button>
                  </div>
                  {steps.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-1">{tx('No steps yet. Click + Add Step to add one.')}</p>
                  )}
                  <div className="space-y-2">
                    {steps.map((s, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row items-start gap-2">
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400 pt-2.5 w-5 shrink-0 sm:hidden">{idx + 1}.</span>
                        <AutoGrowTextarea value={s.action} onChange={(e) => updateStep(idx, 'action', e.target.value)} onInput={autoGrow} rows={1} placeholder={tx('Step - e.g. Navigate to login page')} className={`${inputCls} resize-none overflow-hidden min-h-[2.25rem]`} />
                        <AutoGrowTextarea value={s.expected_result} onChange={(e) => updateStep(idx, 'expected_result', e.target.value)} onInput={autoGrow} rows={1} placeholder={tx('e.g. Login page is shown')} className={`${inputCls} resize-none overflow-hidden min-h-[2.25rem]`} />
                        <button type="button" onClick={() => setConfirmRemoveIdx(idx)} className="self-end inline-flex items-center justify-center shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 py-1.5 rounded-xl mt-0.5 h-8 min-h-[2.25rem] min-w-[2.75rem] text-[0.8125rem] leading-5 tracking-normal">{tx('Remove')}</button>
                      </div>
                    ))}
                  </div>
                </div>

                <FormSelect
                    label={tx('CATEGORY')}
                    value={category}
                    onChange={setCategory}
                    options={[
                      { value: 'General', label: tx('General') },
                      { value: 'Authentication', label: tx('Authentication') },
                      { value: 'Authorization', label: tx('Authorization') },
                      { value: 'Product', label: tx('Product') },
                      { value: 'Cart', label: tx('Cart') },
                      { value: 'Checkout', label: tx('Checkout') },
                      { value: 'Payment', label: tx('Payment') },
                      { value: 'Order', label: tx('Order') },
                      { value: 'Profile', label: tx('Profile') },
                      { value: 'User Management', label: tx('User Management') },
                      { value: 'Navigation', label: tx('Navigation') },
                      { value: 'Search', label: tx('Search') },
                      { value: 'UI', label: 'UI' },
                      { value: 'API', label: 'API' },
                      { value: 'Performance', label: tx('Performance') },
                      { value: 'Security', label: tx('Security') },
                    ]}
                  />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormSelect
                    label={tx('TYPE')}
                    value={type}
                    onChange={setType}
                    options={[
                      { value: 'functional', label: tx('Functional') },
                      { value: 'regression', label: tx('Regression') },
                      { value: 'smoke', label: tx('Smoke') },
                      { value: 'security', label: tx('Security') },
                      { value: 'performance', label: tx('Performance') },
                      { value: 'integration', label: tx('Integration') },
                      { value: 'ui', label: 'UI' },
                      { value: 'api', label: 'API' },
                      { value: 'automation', label: tx('Automation') },
                      { value: 'e2e', label: 'E2E' },
                      { value: 'uat', label: 'UAT' },
                      { value: 'system', label: tx('System') },
                      { value: 'exploratory', label: tx('Exploratory') },
                    ]}
                  />
                  <FormSelect
                    label={tx('PRIORITY')}
                    value={priority}
                    onChange={setPriority}
                    options={[
                      { value: 'low', label: tx('Low') },
                      { value: 'medium', label: tx('Medium') },
                      { value: 'high', label: tx('High') },
                      { value: 'critical', label: tx('Critical') },
                    ]}
                  />
                  <FormSelect
                    label={tx('STATUS')}
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: 'draft', label: tx('Draft') },
                      { value: 'ready', label: tx('Ready') },
                      { value: 'in_review', label: tx('In Review') },
                      { value: 'approved', label: tx('Approved') },
                      { value: 'archived', label: tx('Archived') },
                    ]}
                  />
                </div>

                <div>
                  <span className={labelCls}>{tx('LINKED REQUIREMENTS')}</span>
                  <div className="border border-[#d8dee4] dark:border-[#28374d] rounded bg-white dark:bg-[#101622] max-h-40 overflow-y-auto p-2 space-y-1">
                    {requirements.length === 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 px-1 py-1">{tx('No requirements found for this project.')}</p>
                    )}
                    {requirements.map((r) => (
                      <label key={r.id} className="flex items-start gap-2 px-1 py-1 rounded hover:bg-slate-50 dark:hover:bg-[#1e2a3a] cursor-pointer">
                        <input type="checkbox" checked={selectedReqs.includes(r.id)} onChange={() => toggleReq(r.id)} className="mt-0.5 accent-[#48a43f]" />
                        <span className="text-xs text-slate-700 dark:text-slate-200 leading-4">{r.name}</span>
                      </label>
                    ))}
                  </div>
                  {selectedReqs.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{selectedReqs.length} {tx('requirement(s) selected')}</p>
                  )}
                </div>

                {confirmRemoveIdx !== null && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setConfirmRemoveIdx(null)} role="dialog" aria-modal="true" aria-label={tx('Remove this step?')}>
                    <div className="w-full max-w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-xl p-5 mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-full font-normal bg-red-100 dark:bg-red-900/30 flex items-center justify-center"><AlertTriangle className="w-4 h-4 text-red-600" /></span>
                          <h3 className="text-[0.8125rem] leading-5 tracking-normal font-semibold text-slate-900 dark:text-white">{tx('Remove this step?')}</h3>
                        </div>
                        <button onClick={() => setConfirmRemoveIdx(null)} className="text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X className="w-4 h-4" /></button>
                      </div>
                      <p className="text-[0.8125rem] leading-5 tracking-normal font-normal text-slate-600 dark:text-slate-300 leading-5">{tx('This will remove this step. This cannot be undone.')}</p>
                      <div className="flex flex-col sm:flex-row justify-end gap-2 mt-5">
            <button type="button" onClick={() => { removeStep(confirmRemoveIdx); setConfirmRemoveIdx(null); }} className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-normal min-h-[2.25rem] text-[0.8125rem] leading-5 tracking-normal">{tx('Remove step')}</button>
            <button type="button" onClick={() => setConfirmRemoveIdx(null)} className="qmp-btn qmp-btn-secondary">{tx('Cancel')}</button>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button type="submit" disabled={saving} className="qmp-btn qmp-btn-primary flex-1">{saving ? tx('Adding...') : tx('Add Test Case')}</button>
              <Link href="/test-cases" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
            </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function NewTestCasePage() {
  const { blocked } = useRequireWrite('/test-cases');
  if (blocked) return null;
  return <NewTestCasePageForm />;
}
