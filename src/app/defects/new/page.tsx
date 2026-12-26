'use client';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireWrite } from '@/lib/use-require-write';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ProjectSelector, type ProjectOption } from '@/components/forms/project-selector';
import { TestCaseSelector } from '@/components/forms/test-case-selector';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ArrowLeft } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

function NewDefectPageForm() {
  const { tx } = useTranslation();
  const router = useRouter();
  const [project, setProject] = useState<ProjectOption | null>(null);
  const [testCaseId, setTestCaseId] = useState('');
  const handleProjectChange = (p: ProjectOption | null) => { setProject(p); setTestCaseId(''); };
  const [form, setForm] = useState({ defectKey: '', summary: '', description: '', severity: 'major', priority: 'medium', environment: '', expectedResult: '', actualResult: '' });
  const [reproSteps, setReproSteps] = useState<string[]>(['']);
  const [showStepConfirm, setShowStepConfirm] = useState(false);
  const [stepToRemove, setStepToRemove] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const confirmRemoveStep = () => {
    if (stepToRemove !== null) setReproSteps(reproSteps.filter((_, j) => j !== stepToRemove));
    setShowStepConfirm(false);
    setStepToRemove(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project) { setError('Select a project first.'); return; }
    setSaving(true); setError('');
    try {
      const stepsToReproduce = reproSteps.map((s) => s.trim()).filter(Boolean).join('\n');
      const res = await fetch('/api/defects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          project_id: project.id,
          defectKey: form.defectKey,
          defect_key: form.defectKey,
          summary: form.summary,
          description: form.description,
          severity: form.severity,
          priority: form.priority,
          environment: form.environment,
          stepsToReproduce,
          steps_to_reproduce: stepsToReproduce,
          expectedResult: form.expectedResult,
          expected_result: form.expectedResult,
          actualResult: form.actualResult,
          actual_result: form.actualResult,
          testCaseId: testCaseId || undefined,
          test_case_id: testCaseId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create defect.');
      sessionStorage.setItem('defectSaved', '1');
      router.push('/defects');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create defect.'); }
    finally { setSaving(false); }
  };

  const inputCls = 'w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-[#276fbf]';
  const selectCls = inputCls + ' dark:[color-scheme:dark]';
  const labelCls = 'block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-700 dark:text-slate-300';

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100 transition-colors">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
              <Link href="/defects" className="text-[#276fbf] dark:text-[#4da3ff] hover:underline flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> {tx('Back to Defects')}</Link>
            </div>
            <form onSubmit={submit}>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm overflow-hidden">
                <div className="bg-white dark:bg-[#182232] px-6 py-4 border-b border-[#e2e8f0] dark:border-[#28374d]">
                  <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Report Defect')}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">{tx('Record an issue, steps to reproduce, and impact details')}</p>
                </div>
                <div className="p-6">
                  {error && <div role="alert" className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs">{tx(error)}</div>}
                  <div className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div><label className={labelCls}>{tx('Target Project')} <span className="text-red-500">*</span></label><ProjectSelector value={project?.id ?? ''} onChange={handleProjectChange} /></div>
                      <div><label className={labelCls}>{tx('Linked Test Case')}</label><TestCaseSelector projectId={project?.id ?? ''} value={testCaseId} onChange={setTestCaseId} /></div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div><label className={labelCls}>{tx('Defect Key')}</label><input value={form.defectKey} onChange={(e) => setForm({ ...form, defectKey: e.target.value })} placeholder={tx('e.g. BUG-101 (leave empty to auto-generate)')} className={inputCls} /></div>
                      <div><label className={labelCls}>{tx('Summary')} <span className="text-red-500">*</span></label><input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder={tx('e.g. Session expires immediately when switching tabs')} required className={inputCls} /></div>
                    </div>
                    <div><label className={labelCls}>{tx('Description / Overview')}</label><AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={3} placeholder={tx('High level overview of what broke and under what circumstances')} className={`${inputCls} resize-none overflow-hidden`} /></div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div><label className={labelCls}>{tx('Severity')}</label><select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className={selectCls}>{[{value:'trivial',label: tx('Trivial')},{value:'minor',label: tx('Minor')},{value:'major',label: tx('Major')},{value:'critical',label: tx('Critical')},{value:'blocker',label: tx('Blocker')}].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                      <div><label className={labelCls}>{tx('Priority')}</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={selectCls}>{[{value:'low',label: tx('Low')},{value:'medium',label: tx('Medium')},{value:'high',label: tx('High')},{value:'critical',label: tx('Critical')}].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                      <div><label className={labelCls}>{tx('Environment')}</label><input value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })} placeholder={tx('e.g. Staging / iOS 17 Safari')} className={inputCls} /></div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className={labelCls + ' mb-0'}>{tx('Steps to Reproduce')}</span>
                        <button type="button" onClick={() => setReproSteps([...reproSteps, ''])} className="h-8 inline-flex items-center bg-[#667eea] hover:bg-[#667eea] text-white font-normal px-2.5 py-1 rounded-xl text-[0.8125rem] leading-5 tracking-normal">{tx('+ Add Step')}</button>
                      </div>
                      {reproSteps.map((step, i) => (
                        <div key={i} className="grid grid-cols-[2rem_1fr_auto] gap-2 mb-2 items-start">
                          <span className="text-xs font-normal pt-2">{i + 1}.</span>
                          <AutoGrowTextarea value={step} onChange={(e) => setReproSteps(reproSteps.map((x, j) => j === i ? e.target.value : x))} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={2} placeholder={tx('Describe this step...')} className="border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded font-normal px-2 py-1.5 text-xs text-slate-900 dark:text-white resize-none overflow-hidden" />
                          <button type="button" onClick={() => { setStepToRemove(i); setShowStepConfirm(true); }} className="inline-flex items-center justify-center shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-8 min-h-[2.25rem] whitespace-nowrap rounded-xl text-[0.8125rem] leading-5 tracking-normal">{tx('Remove')}</button>
                        </div>
                      ))}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div><label className={labelCls}>{tx('Expected Result')}</label><AutoGrowTextarea value={form.expectedResult} onChange={(e) => setForm({ ...form, expectedResult: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={2} placeholder={tx('What should have happened')} className={`${inputCls} resize-none overflow-hidden`} /></div>
                      <div><label className={labelCls}>{tx('Actual Result')}</label><AutoGrowTextarea value={form.actualResult} onChange={(e) => setForm({ ...form, actualResult: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={2} placeholder={tx('What actually occurred')} className={`${inputCls} resize-none overflow-hidden`} /></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button disabled={saving} className="qmp-btn qmp-btn-primary flex-1">{saving ? tx('Saving...') : tx('Add Defect')}</button>
                <Link href="/defects" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
            </form>
          </div>
          <ConfirmDialog open={showStepConfirm} title={tx('Remove this step?')} message={tx('This will remove this step. This cannot be undone.')} confirmLabel={tx('Remove step')} deleting={false} onConfirm={confirmRemoveStep} onCancel={() => { setShowStepConfirm(false); setStepToRemove(null); }} />
        </main>
      </div>
    </div>
  );
}

export default function NewDefectPage() {
  const { blocked } = useRequireWrite('/defects');
  if (blocked) return null;
  return <NewDefectPageForm />;
}
