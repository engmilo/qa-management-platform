"use client";
import { useOrgRole } from '@/lib/use-org-role';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ArrowLeft, Trash2, Bug } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';
import { TestCaseSelector } from '@/components/forms/test-case-selector';
import CommentsSection from '@/components/comments/CommentsSection';

export default function DefectDetailPage() {
  const { canWrite } = useOrgRole();
  useEffect(() => { document.body.classList.toggle('qmp-readonly-form', !canWrite); return () => { document.body.classList.remove('qmp-readonly-form'); }; }, [canWrite]);
  const { tx, locale } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(t); }, [saved]);
  const [defect, setDefect] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showStepConfirm, setShowStepConfirm] = useState(false);
  const [stepToRemove, setStepToRemove] = useState<number | null>(null);
  const [form, setForm] = useState({
    summary: '', description: '', severity: 'major', priority: 'medium', status: 'new',
    environment: '', expectedResult: '', actualResult: '', testCaseId: '',
  });
  const [steps, setSteps] = useState<string[]>([]);

  const parseDefectSteps = (d: any): string[] => {
    const raw = d?.steps ?? d?.steps_to_reproduce ?? '';
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split('\n').map((s: string) => s.trim()).filter(Boolean).map((s: string) => s.replace(/^\d+[.)]\s*/, ''));
    }
    return [];
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/defects/${id}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load defect.');
        setDefect(data.defect);
        setForm({
          summary: data.defect.summary ?? '',
          description: data.defect.description ?? '',
          severity: data.defect.severity ?? 'major',
          priority: data.defect.priority ?? 'medium',
          status: data.defect.status ?? 'new',
          environment: data.defect.environment ?? '',
          expectedResult: data.defect.expected_result ?? '',
          actualResult: data.defect.actual_result ?? '',
          testCaseId: data.defect.test_case_id ?? '',
        });
        setSteps(parseDefectSteps(data.defect));
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load defect.'); }
      finally { setLoading(false); }
    })();
  }, [id]);

  const updateStep = (index: number, value: string) => {
    setSteps(steps.map((s, i) => (i === index ? value : s)));
  };
  const addStep = () => setSteps([...steps, '']);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(''); setSaved(false);
    try {
      const res = await fetch(`/api/defects/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, stepsToReproduce: steps.join('\n'), steps_to_reproduce: steps.join('\n'), steps }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setDefect(data.defect); setSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/defects/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Could not delete.'); setShowDeleteConfirm(false); return; }
      router.push('/defects');
    } finally { setDeleting(false); }
  };

  const confirmRemoveStep = () => {
    if (stepToRemove === null) return;
    setSteps(steps.filter((_, i) => i !== stepToRemove));
    setStepToRemove(null);
    setShowStepConfirm(false);
  };

  if (loading) return <div className="qmp-app flex h-screen bg-[#f5f7f9]"><Sidebar /><div className="flex-1 flex flex-col overflow-hidden"><Header /><main className="flex-1 p-6 text-xs">{tx('Loading...')}</main></div></div>;

  const inputCls = "w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf]";
  const labelCls = "block text-xs font-normal mb-1.5";

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
              <Link href="/defects" className="text-[#276fbf] hover:underline flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> {tx('Defects')}</Link>
            </div>
            {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs">{tx(error)}</div>}
            {saved && <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded text-xs">{tx('Saved.')}</div>}
            {defect && (
              <form id="defect-form" onSubmit={save}>
                <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm overflow-hidden">
                  <div className="bg-[#f8fafc] dark:bg-[#141d28] px-6 py-4 border-b border-[#e2e8f0] dark:border-[#28374d] flex justify-between items-start">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#276fbf] bg-[#eef5fc] dark:bg-[#1f2c3f] border border-[#d8dee4] dark:border-[#28374d] px-2 py-1 rounded">{defect.defect_key}</span>
                      <h1 className="text-lg font-bold mt-2">{defect.summary}</h1>
                      <p className="text-xs text-slate-500 mt-1">{tx('Created')} {defect.created_at ? new Date(defect.created_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US') : ''}</p>
                    </div>
                    <button type="button" onClick={() => setShowDeleteConfirm(true)} className="inline-flex items-center gap-1.5 font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl border border-red-600 px-3 py-1.5 whitespace-nowrap shrink-0 text-[0.8125rem] leading-5 tracking-normal sm:px-4" style={canWrite ? undefined : { display: 'none' }}><Trash2 className="w-3.5 h-3.5" /> {tx('Move to Trash')}</button>
                  </div>
                  <div className="p-6 space-y-5">
                    <div><label className={labelCls}>{tx('Summary *')}</label><input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} required className={inputCls} /></div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div><label className={labelCls}>{tx('Project')}</label><div className={inputCls + ' bg-slate-50 text-slate-600'}>{defect.projects ? `${defect.projects.key}, ${defect.projects.name}` : (defect.project_id ?? 'Unknown project')}</div></div>
                    <div><label className={labelCls}>{tx('Linked Test Case')}</label><TestCaseSelector projectId={defect.project_id ?? ''} value={form.testCaseId} onChange={(id) => setForm({ ...form, testCaseId: id })} disabled={Boolean(defect.test_execution_id)} />{defect.test_execution_id && <p className="text-xs text-slate-400 mt-1">{tx('Linked from test execution. Test case link is locked.')}</p>}</div>
                  </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div><label className={labelCls}>{tx('Severity')}</label><select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className={inputCls}>{['trivial','minor','major','critical','blocker'].map((v) => <option key={v} value={v}>{tx(v.charAt(0).toUpperCase() + v.slice(1))}</option>)}</select></div>
                      <div><label className={labelCls}>{tx('Priority')}</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputCls}>{['low','medium','high','critical'].map((v) => <option key={v} value={v}>{tx(v.charAt(0).toUpperCase() + v.slice(1))}</option>)}</select></div>
                      <div><label className={labelCls}>{tx('Status')}</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}><option value="new">{tx('New')}</option><option value="open">{tx('Open')}</option><option value="in_progress">{tx('In Progress')}</option><option value="fixed">{tx('Fixed')}</option><option value="ready_for_retest">{tx('Ready For Retest')}</option><option value="reopened">{tx('Reopened')}</option><option value="closed">{tx('Closed')}</option><option value="rejected">{tx('Rejected')}</option></select></div>
                    </div>
                    <div><label className={labelCls}>{tx('Environment')}</label><input value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })} placeholder="Chrome / Windows, iOS 17..." className={inputCls} /></div>
                    <div><label className={labelCls}>{tx('Description')}</label><AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={`${inputCls} resize-none overflow-hidden`} /></div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-normal">{tx('Steps to Reproduce')}</label>
                        <button type="button" onClick={addStep} className="h-8 inline-flex items-center bg-[#667eea] hover:bg-[#667eea] text-white font-normal px-2.5 py-1 rounded-xl text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('+ Add Step')}</button>
                      </div>
                      {steps.length === 0 ? <p className="text-xs text-slate-500 dark:text-slate-400">{tx('No steps yet. Click + Add Step.')}</p> : steps.map((step, index) => (
                        <div key={index} className="flex items-start gap-2 mb-2">
                          <span className="text-xs text-slate-500 pt-2 w-4 shrink-0">{index + 1}.</span>
                          <AutoGrowTextarea value={step} onChange={(e) => updateStep(index, e.target.value)} rows={1} placeholder={tx('Step')} className={`flex-1 border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] resize-none overflow-hidden`} />
                          <button type="button" onClick={() => { setStepToRemove(index); setShowStepConfirm(true); }} className="inline-flex items-center justify-center shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-8 min-h-[2.25rem] whitespace-nowrap rounded-xl text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('Remove')}</button>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className={labelCls}>{tx('Expected Result')}</label><AutoGrowTextarea value={form.expectedResult} onChange={(e) => setForm({ ...form, expectedResult: e.target.value })} rows={1} className={`${inputCls} resize-none overflow-hidden`} /></div>
                      <div><label className={labelCls}>{tx('Actual Result')}</label><AutoGrowTextarea value={form.actualResult} onChange={(e) => setForm({ ...form, actualResult: e.target.value })} rows={1} className={`${inputCls} resize-none overflow-hidden`} /></div>
                    </div>
                  </div>
                </div>
              </form>
            )}
            {defect && (
              <section className="mt-6 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-5">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5"><Bug className="w-4 h-4" /> {tx('Linked Test Case')}</h3>
                {defect.test_cases ? (
                  <p className="text-xs">{tx('Test case:')} <Link href={`/test-cases/${defect.test_case_id}`} className="text-[#276fbf] hover:underline font-semibold">{defect.test_cases.case_key} — {defect.test_cases.title}</Link></p>
                ) : <p className="text-xs text-slate-400">{tx('No test case linked. Select a linked test case above and save changes.')}</p>}
                {defect.test_execution_id && <p className="text-xs mt-2 text-slate-500">{tx('Execution:')} <span className="font-mono">{String(defect.test_execution_id).slice(0, 8)}</span> {tx('· Status:')} {defect.test_executions?.status ?? '—'}</p>}
                {!defect.test_execution_id && defect.test_cases && <p className="text-xs mt-2 text-slate-400">{tx('No execution linked.')}</p>}
              </section>
            )}
            {defect && <CommentsSection entityType="defect" entityId={id} />}
            {defect && (
              <div className="mt-4 flex gap-2">
                <button type="submit" form="defect-form" disabled={saving} className="qmp-btn qmp-btn-primary flex-1" style={canWrite ? undefined : { display: 'none' }}>{saving ? tx('Saving...') : tx('Save Changes')}</button>
                <Link href="/defects" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
            )}
          </div>
          <ConfirmDialog open={showDeleteConfirm} title={tx('Move this defect to Trash?')} message={tx('This will move this defect to Trash. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={deleting} onConfirm={remove} onCancel={() => setShowDeleteConfirm(false)} />
          <ConfirmDialog open={showStepConfirm} title={tx('Remove this step?')} message={tx('This will remove this step from Steps to Reproduce.')} confirmLabel={tx('Remove step')} onConfirm={confirmRemoveStep} onCancel={() => { setShowStepConfirm(false); setStepToRemove(null); }} />
        </main>
      </div>
    </div>
  );
}