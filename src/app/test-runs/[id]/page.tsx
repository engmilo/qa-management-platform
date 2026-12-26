"use client";
import { useOrgRole } from '@/lib/use-org-role';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type TestCaseInfo = { id?: string; case_key?: string; code?: string; title?: string; };
type Run = { id?: string; name?: string; status?: string; project_name?: string; created_at?: string; description?: string; assignee_name?: string; assignee?: string; };
type Exec = { id: string; test_case_id: string; test_run_id: string; status: string; test_case?: TestCaseInfo };
type StepRow = { step_number: number; action: string; expected_result: string; status: string; actual_result: string; comments: string; test_case_step_id: string | null };

export default function TestRunDetailPage() {
  const { canWrite } = useOrgRole();
  const { tx, locale } = useTranslation();
  const params = useParams();
  const id = String(params?.id ?? '');
  const [loading, setLoading] = useState(true);
  const [testRunSaved, setTestRunSaved] = useState(false);
  useEffect(() => {
    if (loading) return;
    if (sessionStorage.getItem('testRunSaved') !== '1') return;
    sessionStorage.removeItem('testRunSaved');
    setTestRunSaved(true);
    const t = setTimeout(() => setTestRunSaved(false), 4000);
    return () => clearTimeout(t);
  }, [loading]);
  const [run, setRun] = useState<Run | null>(null);
  const [execs, setExecs] = useState<Exec[]>([]);
  const [caseById, setCaseById] = useState<Record<string, TestCaseInfo>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [stepsByExec, setStepsByExec] = useState<Record<string, StepRow[]>>({});
  const [loadingSteps, setLoadingSteps] = useState<Record<string, boolean>>({});
  const [savingSteps, setSavingSteps] = useState<Record<string, boolean>>({});
  const [stepMsg, setStepMsg] = useState<Record<string, string>>({});
  const [showComplete, setShowComplete] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [runMsg, setRunMsg] = useState('');
  const [execStatusFilter, setExecStatusFilter] = useState('');
  const savedBannerCls = "mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs";
  const errorBannerCls = "mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs";

  useEffect(() => { if (!runMsg) return; const t = setTimeout(() => setRunMsg(''), 4000); return () => clearTimeout(t); }, [runMsg]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/test-runs/${id}`, { cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      setRun(j.testRun ?? j.run ?? j ?? null);
      setExecs(j.executions ?? j.testExecutions ?? j.execs ?? []);
      try {
        const tcRes = await fetch('/api/test-cases', { cache: 'no-store' });
        const tcJ = await tcRes.json().catch(() => ({}));
        const list = tcJ.testCases ?? tcJ.test_cases ?? tcJ ?? [];
        const map: Record<string, TestCaseInfo> = {};
        (Array.isArray(list) ? list : []).forEach((c: TestCaseInfo) => { map[String(c.id)] = c; });
        (j.executions ?? []).forEach((e: Exec) => { if (e.test_case) map[String(e.test_case_id)] = e.test_case; });
        setCaseById(map);
      } catch {}
    } catch {} finally { setLoading(false); }
  }, [id]);
  useEffect(() => { if (id) load(); }, [id, load]);

  const isCompleted = String(run?.status ?? '').toLowerCase() === 'completed';

  const toggleSteps = async (execId: string) => {
    const willOpen = !expanded[execId];
    setExpanded((p) => ({ ...p, [execId]: willOpen }));
    if (!willOpen) return;
    if (stepsByExec[execId]) return;
    setLoadingSteps((p) => ({ ...p, [execId]: true }));
    try {
      const res = await fetch(`/api/test-executions/${execId}/steps`, { cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      setStepsByExec((p) => ({ ...p, [execId]: j.steps ?? [] }));
    } catch { setStepsByExec((p) => ({ ...p, [execId]: [] })); }
    finally { setLoadingSteps((p) => ({ ...p, [execId]: false })); }
  };

  const saveSteps = async (execId: string) => {
    const steps = stepsByExec[execId] ?? [];
    setSavingSteps((p) => ({ ...p, [execId]: true }));
    setStepMsg((p) => ({ ...p, [execId]: '' }));
    try {
      const res = await fetch(`/api/test-executions/${execId}/steps`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steps }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Save failed');
      setStepMsg((p) => ({ ...p, [execId]: 'Saved.' }));
      setTimeout(() => { setStepMsg((p) => { const n = { ...p }; delete n[execId]; return n; }); }, 4000);
      await load();
    } catch (e: unknown) {
      setStepMsg((p) => ({ ...p, [execId]: e instanceof Error ? e.message : tx('Save failed') }));
    } finally { setSavingSteps((p) => ({ ...p, [execId]: false })); }
  };

  const cancelSteps = (execId: string) => {
    setExpanded((p) => ({ ...p, [execId]: false }));
    setStepsByExec((p) => { const n = { ...p }; delete n[execId]; return n; });
    setStepMsg((p) => { const n = { ...p }; delete n[execId]; return n; });
  };
  const setRunStatus = async (status: string, closeModal = false) => {
    if (status === 'completed') setCompleting(true); else setReopening(true);
    setRunMsg('');
    try {
      let res = await fetch(`/api/test-runs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!res.ok && status === 'in_progress') {
        res = await fetch(`/api/test-runs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'active' }) });
      }
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Reopen failed — run stayed Completed, steps stay locked.'); }
      if (closeModal) setShowComplete(false);
      await load();
    } catch (e: unknown) { setRunMsg(e instanceof Error ? e.message : tx('Failed')); } finally { setCompleting(false); setReopening(false); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/test-runs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      window.location.href = '/test-runs';
    } catch (e: unknown) { setRunMsg(e instanceof Error ? e.message : tx('Delete failed')); setShowDelete(false); } finally { setDeleting(false); }
  };

  const passed = execs.filter((e) => e.status === 'passed').length;
  const failed = execs.filter((e) => e.status === 'failed').length;
  const blocked = execs.filter((e) => e.status === 'blocked').length;
  const notRun = execs.filter((e) => e.status === 'not_run').length;
  const pct = execs.length ? Math.round(((passed + failed + blocked) / execs.length) * 100) : 0;

  // FIX: Sort executions by test case code ascending: TC-PROD-001, 002, ... 023
  // numeric: true makes 002 come before 010
  const sortedExecs = [...execs].sort((a, b) => {
    const getCode = (e: Exec) => {
      const tc: TestCaseInfo = caseById[String(e.test_case_id)] ?? e.test_case ?? {};
      return String(tc.case_key ?? tc.code ?? tc.title ?? '');
    };
    return getCode(a).localeCompare(getCode(b), undefined, { numeric: true, sensitivity: 'base' });
  });

  // Filter executions by result status: All / Passed / Failed / Blocked / Not Run
  // This is how you find the 5 Blocked from the PASS RATE card - select Blocked here.
  const filteredExecs = execStatusFilter ? sortedExecs.filter((e) => e.status === execStatusFilter) : sortedExecs;

  const badge = (s: string) => {
    const v = s.toLowerCase();
    if (v === 'passed') return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300';
    if (v === 'failed') return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
    if (v === 'blocked') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  };

  if (loading) {
    return (
      <div className="qmp-app flex h-dvh sm:h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0"><Header />
          <main className="flex-1 overflow-y-auto min-h-0 px-2 pt-6 pb-24 sm:p-6"><div className="w-full max-w-none"><div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] rounded-md p-4 text-center text-xs font-normal text-slate-500">{tx('Loading test run...')}</div></div></main>
        </div>
      </div>
    );
  }

  return (
    <div className="qmp-app flex h-dvh sm:h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0">
        <Header />
        <main className="flex-1 overflow-y-auto min-h-0 px-2 pt-6 pb-24 sm:p-6">
          <div className="w-full max-w-none">
            {testRunSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Test Run saved')}
              </div>
            )}
            <Link href="/test-runs" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Test Runs & Results')}</Link>
            <div className="flex flex-wrap gap-2 items-start justify-between mt-3">
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white">{run?.name ?? 'Test Run'}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{run?.project_name ? `${run.project_name} · ` : ''}{run?.created_at ? new Date(run.created_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US') : ''}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:flex-nowrap sm:justify-end sm:items-center sm:w-auto">{runMsg && <span className="col-span-2 text-xs font-normal text-red-600 sm:col-span-1">{runMsg}</span>}
                <Link href="/test-runs/new" className="font-normal bg-[#667eea] hover:bg-[#667eea] text-white rounded-xl py-2 min-h-[2.5rem] min-w-[2.5rem] h-9 flex items-center justify-center text-[0.8125rem] leading-5 tracking-normal px-1.5 whitespace-nowrap shrink-0 sm:px-4" style={canWrite ? undefined : { display: 'none' }}>{tx('+ New Run')}</Link>
                {isCompleted && <button onClick={() => setRunStatus('in_progress')} disabled={reopening} className="font-normal bg-amber-500 hover:bg-amber-600 text-white rounded-xl px-1.5 min-h-[2.5rem] min-w-[2.5rem] h-9 flex items-center justify-center disabled:opacity-50 sm:h-9 sm:px-4 text-[0.8125rem] leading-5 tracking-normal whitespace-nowrap shrink-0">{reopening ? tx('Reopening...') : tx('Reopen Run')}</button>}
                {!isCompleted && <button onClick={() => setShowComplete(true)} className="font-normal bg-[#667eea] hover:bg-[#667eea] text-white rounded-xl px-1.5 min-h-[2.5rem] min-w-[2.5rem] h-9 flex items-center justify-center sm:h-9 sm:px-4 text-[0.8125rem] leading-5 tracking-normal whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Complete Run')}</button>}
        <span className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 px-1.5 sm:px-4 rounded-xl text-[0.8125rem] leading-5 tracking-normal font-normal min-h-[2.5rem] h-9 ${isCompleted ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-blue-100 text-blue-700 dark:bg-[#667eea]/40 dark:text-blue-300'}`}>{tx((run?.status ?? '').replaceAll('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()))}</span>
                <button onClick={() => setShowDelete(true)} className="inline-flex items-center gap-1 font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl border border-red-600 py-2 min-h-[2.5rem] min-w-[2.5rem] h-9 flex justify-center text-[0.8125rem] leading-5 tracking-normal px-1.5 whitespace-nowrap shrink-0 sm:px-4" style={canWrite ? undefined : { display: 'none' }}><Trash2 className="w-3 h-3" />{tx('Move to Trash')}</button>
              </div>
            </div>

            {Object.entries(stepMsg).filter(([, msg]) => !!msg).map(([execId, msg]) => {
              const isErr = msg.toLowerCase().includes('fail') || msg.toLowerCase().includes('error');
              return <div key={execId} className={isErr ? errorBannerCls : savedBannerCls}>{msg}</div>;
            })}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-4 mt-4">
              <div className="flex justify-between text-xs font-normal"><span>{tx('Progress')}</span><span>{passed + failed + blocked} / {execs.length} · {pct}%</span></div>
              <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded mt-2 overflow-hidden"><div className="h-full bg-green-500" style={{ width: `${pct}%` }} /></div>
              <p className="text-xs font-normal mt-2">{tx('Assignee:')} <span className="text-slate-900 dark:text-white">{run?.assignee_name ?? run?.assignee ?? '—'}</span></p>
              <p className="text-xs font-normal text-slate-500 dark:text-slate-400">{tx('Passed:')} {passed} · Failed: {failed} · Blocked: {blocked} · Not Run: {notRun}</p>
              <p className="text-xs font-normal text-slate-500 dark:text-slate-400">{tx('Pass Rate:')} {execs.length ? Math.round((passed / execs.length) * 100) : 0}% · {passed} passed / {execs.length} {tx('total')}</p>
              {run?.description && <p className="text-xs font-normal mt-1">{run.description}</p>}
              {isCompleted && <p className="text-xs font-normal text-amber-600 dark:text-amber-400 mt-2">{tx('Run is Completed — click Reopen Run to change results.')}</p>}
            </div>

            {/* Filter executions by Result - to find Blocked from PASS RATE card, select Blocked */}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4 flex flex-wrap gap-3 items-center">
              <label className="text-xs font-normal text-slate-500 dark:text-slate-400">{tx('Filter by Result:')}</label>
              <select
                value={execStatusFilter}
                onChange={(e) => setExecStatusFilter(e.target.value)}
                className="compact-select h-9 bg-slate-100 dark:bg-[#0B1220] border border-[#e2e8f0] dark:border-[#1E293B] rounded-lg px-3 text-[0.8125rem] font-normal text-slate-700 dark:text-slate-200 focus:outline-none w-full sm:w-auto"
              >
                <option value="">{tx('All Results (')}{execs.length})</option>
                <option value="passed">{tx('Passed (')}{passed})</option>
                <option value="failed">{tx('Failed (')}{failed})</option>
                <option value="blocked">{tx('Blocked (')}{blocked})</option>
                <option value="not_run">{tx('Not Run (')}{notRun})</option>
              </select>
              {execStatusFilter && (
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{tx('Showing')} {filteredExecs.length} of {execs.length} {tx('executions')}</span>
              )}
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-hidden sm:overflow-x-auto mt-4">
              <h2 className="text-base font-bold px-4 py-3 border-b border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white">{tx('Execution History — Test Cases')}</h2>
              <table className="min-w-0 sm:min-w-[40rem] w-full text-xs font-normal">
                <thead><tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400"><th className="px-4 py-2.5 font-bold text-[0.8125rem] leading-5">{tx('Test Case')}</th><th className="px-4 py-2.5 font-bold">{tx('Result')}</th><th className="px-4 py-2.5 font-bold">{tx('Actions')}</th></tr></thead>
                <tbody>
                  {filteredExecs.map((ex) => {
                    const tc: TestCaseInfo = caseById[String(ex.test_case_id)] ?? ex.test_case ?? {};
                    const code = tc.case_key ?? tc.code ?? '';
                    const title = tc.title ?? (code ? '' : ex.test_case_id);
                    const open = !!expanded[ex.id];
                    const steps = stepsByExec[ex.id] ?? [];
                    return (
                      <React.Fragment key={ex.id}>
                        <tr className="border-t border-slate-200 dark:border-slate-700/50 align-top">
                          <td className="px-4 py-3 font-normal"><Link href={`/test-cases/${ex.test_case_id}`} className="text-[#667eea] dark:text-blue-400 hover:underline text-[0.8125rem] leading-5 font-normal">{code ? `${code} — ${title || tx('Untitled')}` : title}</Link></td>
                          <td className="px-4 py-3 font-normal"><span className={`inline-block px-2 py-0.5 rounded-xl text-xs font-normal ${badge(ex.status)}`}>{tx(ex.status.replaceAll('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()))}</span></td>
                          <td className="px-4 py-3 font-normal"><button onClick={() => toggleSteps(ex.id)} className="font-normal text-[#667eea] dark:text-blue-400 hover:underline">{open ? tx('Hide steps ▲') : tx('View steps ▼')}</button></td>
                        </tr>
                        {open && (
                          <tr className="border-t border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-[#101622]/50">
                            <td colSpan={3} className="px-4 py-3">
                              {loadingSteps[ex.id] ? <p className="font-normal text-slate-500">{tx('Loading steps...')}</p> : steps.length === 0 ? <p className="font-normal text-slate-500">{tx('No steps defined for this test case. Add steps in Test Cases →')} {code}.</p> : (
                                <div className="space-y-2">
                                  {steps.map((s, i) => (
                                    <div key={i} className="border border-[#b6c2cf] dark:border-[#28374d] rounded p-3 bg-white dark:bg-[#182232] flex flex-col gap-2 sm:grid sm:grid-cols-[1fr_auto] sm:items-start">
                                      
                                        <p className="font-normal sm:col-start-1 sm:row-start-1"><span className="text-slate-500">{tx('Step')} {s.step_number}:</span> {s.action}</p>
                                      <p className="font-normal sm:col-span-2 sm:row-start-2"><span className="text-slate-500">{tx('Expected:')}</span> {s.expected_result}</p>
                                      <AutoGrowTextarea disabled={isCompleted || !canWrite} value={s.actual_result} onChange={(e) => { const n = [...steps]; n[i] = { ...n[i], actual_result: e.target.value }; setStepsByExec((p) => ({ ...p, [ex.id]: n })); }} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} placeholder={tx(tx(tx('Actual result...')))} rows={1} style={{ overflow: 'hidden', resize: 'none' }} className="w-full text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded min-h-[2.5rem] sm:col-span-2 sm:row-start-3" />
                                      <select disabled={isCompleted || !canWrite} value={s.status === 'not_run' || s.status === tx(tx('Not Run')) ? s.status : s.status} onChange={(e) => { const n = [...steps]; n[i] = { ...n[i], status: e.target.value }; setStepsByExec((p) => ({ ...p, [ex.id]: n })); }} className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded min-h-[2.5rem] h-10 w-full min-w-[8.75rem] sm:w-auto sm:col-start-2 sm:row-start-1 sm:justify-self-end">
                                          <option value="not_run">{tx('Not Run')}</option><option value="passed">{tx('Passed')}</option><option value="failed">{tx('Failed')}</option><option value="blocked">{tx('Blocked')}</option><option value="retest">{tx('Retest')}</option>
                                        </select>
                                    </div>
                                  ))}
                                  {isCompleted && <p className="font-normal text-amber-600 dark:text-amber-400">{tx('Run is Completed — dropdowns are locked. Click Reopen Run (top right) first, then the dropdowns will open.')}</p>}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {execs.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center font-normal text-slate-500">{tx('No executions in this run yet.')}</td></tr>}
                  {execs.length > 0 && filteredExecs.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center font-normal text-slate-500">{tx('No executions match this filter.')}</td></tr>}
                </tbody>
              </table>
            </div>

            {!isCompleted && filteredExecs.filter((ex) => expanded[ex.id] && (stepsByExec[ex.id]?.length ?? 0) > 0).map((ex) => {
              const tc: TestCaseInfo = caseById[String(ex.test_case_id)] ?? ex.test_case ?? {};
              const code = tc.case_key ?? tc.code ?? '';
              return (
                <div key={ex.id} className="mt-6 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button onClick={() => saveSteps(ex.id)} disabled={!!savingSteps[ex.id]} className="flex-1 bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white text-[0.8125rem] leading-5 tracking-normal font-normal py-2 rounded-xl min-h-[2.5rem]" style={canWrite ? undefined : { display: 'none' }}>{tx('Save Steps')} {code ? `— ${code}` : ''} {savingSteps[ex.id] ? tx('Saving...') : ''}</button>
                    <button onClick={() => cancelSteps(ex.id)} className="flex-1 text-center bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 px-1.5 py-2 rounded-xl font-normal min-h-[2.5rem] text-[0.8125rem] leading-5 tracking-normal">{tx('Cancel')}</button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      {showComplete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowComplete(false)} role="dialog" aria-modal="true" aria-label={tx('Complete this run?')}>
          <div className="w-full max-w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] rounded-md p-5 mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{tx('Complete this run?')}</h3>
            <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-1">{tx('You can reopen it later to change results.')}</p>
            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <button onClick={() => setShowComplete(false)} className="flex-1 font-normal border border-[#b6c2cf] dark:border-[#28374d] rounded-xl px-3 py-2.5 min-h-[2.5rem] text-[0.8125rem] leading-5 tracking-normal">{tx('Cancel')}</button>
              <button onClick={() => setRunStatus('completed', true)} disabled={completing} className="flex-1 text-[0.8125rem] leading-5 tracking-normal font-normal bg-[#667eea] hover:bg-[#667eea] text-white rounded-xl px-3 py-2.5 min-h-[2.5rem] h-9 disabled:opacity-50" style={canWrite ? undefined : { display: 'none' }}>{completing ? tx('Completing...') : tx('Complete Run')}</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog open={showDelete} title={tx('Move this test run to Trash?')} message={tx('This will move this test run to Trash. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={deleting} onConfirm={doDelete} onCancel={() => setShowDelete(false)} />
    </div>
  );
}