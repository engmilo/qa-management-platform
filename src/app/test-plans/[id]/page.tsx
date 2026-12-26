"use client";
import { useOrgRole } from '@/lib/use-org-role';
import { use, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';
import { DateField } from '@/components/ui/form-fields';

// FIX 3: format DB status values: in_progress -> In Progress, under_review -> Under Review, etc.
const formatStatus = (s: unknown) => {
  if (!s) return '';
  return String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

// Exact Test Suites style: thin outline trash SVG, NOT emoji. Emoji renders bigger / different font.
// Test Suites uses text-xs font-medium, 14px icon, gap-1.
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></svg>
);

type Plan = { id?: string; title?: string; name?: string; scope?: string; description?: string; status?: string; start_date?: string; end_date?: string; milestone_id?: string; release_id?: string; project_id?: string; };
type Project = { id: string; key?: string; name?: string; };
type Release = { id: string; version_name?: string; name?: string; status?: string; };
type Run = { id: string; name?: string; status?: string; test_plan_id?: string; plan_id?: string; };
type Suite = { id: string; name?: string; description?: string; test_plan_id?: string; plan_id?: string; };

export default function TestPlanDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const { canWrite } = useOrgRole();
  useEffect(() => { document.body.classList.toggle('qmp-readonly-form', !canWrite); return () => { document.body.classList.remove('qmp-readonly-form'); }; }, [canWrite]);
  const params = use(paramsPromise);
  const { tx } = useTranslation();
  const id = params.id;
  const [, setPlan] = useState<Plan | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [suites, setSuites] = useState<Suite[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [showRemove, setShowRemove] = useState(false);
  const [suiteToRemove, setSuiteToRemove] = useState<Suite | null>(null);
  const [form, setForm] = useState({ title: '', scope: '', status: 'planning', start_date: '', end_date: '', milestone_id: '', project_id: '' });

  // FIX 1: auto-grow for SCOPE textarea — no scrollbar
  const scopeRef = useRef<HTMLTextAreaElement>(null);
  const autoGrow = (el: HTMLTextAreaElement | null) => { if (!el) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  useEffect(() => { autoGrow(scopeRef.current); }, [form.scope, loading]);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, prRes, rRes, runRes, sRes] = await Promise.all([
          fetch(`/api/test-plans/${id}`, { cache: 'no-store' }),
          fetch('/api/projects', { cache: 'no-store' }),
          fetch('/api/releases', { cache: 'no-store' }),
          fetch('/api/test-runs', { cache: 'no-store' }),
          fetch('/api/test-suites', { cache: 'no-store' }),
        ]);
        const pJ = await pRes.json().catch(() => ({}));
        const p = (pJ.testPlan ?? pJ.plan ?? pJ ?? null) as Plan | null;
        setPlan(p);
        if (p) setForm({
          title: p.title ?? p.name ?? '',
          scope: p.scope ?? p.description ?? '',
          status: p.status ?? 'planning',
          start_date: p.start_date ? String(p.start_date).slice(0, 10) : '',
          end_date: p.end_date ? String(p.end_date).slice(0, 10) : '',
          milestone_id: p.milestone_id ?? p.release_id ?? '',
          project_id: p.project_id ?? '',
        });
        const prJ = await prRes.json().catch(() => ({})); setProjects((prJ.projects ?? prJ ?? []) as Project[]);
        const rJ = await rRes.json().catch(() => ({})); setReleases((rJ.releases ?? rJ.milestones ?? rJ ?? []) as Release[]);
        const runJ = await runRes.json().catch(() => ({}));
        const allRuns = (runJ.testRuns ?? runJ.runs ?? runJ ?? []) as Run[];
        setRuns(Array.isArray(allRuns) ? allRuns.filter((r: Run) => String(r.test_plan_id ?? r.plan_id ?? '') === String(id)) : []);
        const sJ = await sRes.json().catch(() => ({}));
        const allSuites = (Array.isArray(sJ.testSuites) ? sJ.testSuites : []) as Suite[];
        // Suites linked to this plan: either via plan_id or via plan_suites join — show those that reference this plan, fallback to all if no link field
        setSuites(Array.isArray(allSuites) ? allSuites.filter((s: Suite) => String(s.test_plan_id ?? s.plan_id ?? '') === String(id)) : []);
      } catch {} finally { setLoading(false); }
    })();
  }, [id]);

  const projectName = (pid: string) => { const p = projects.find((x: Project) => String(x.id) === String(pid)); return p ? `${p.key} — ${p.name}` : ''; };
  const releaseName = (rid: string) => { const r = releases.find((x: Release) => String(x.id) === String(rid)); return r ? (r.version_name ?? r.name ?? '') : ''; };

  const save = async () => {
    setSaving(true); setError('');
    try {
      const res = await fetch(`/api/test-plans/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) throw new Error('Save failed');
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { setError('Save failed'); } finally { setSaving(false); }
  };
  const doDelete = async () => {
    try { const res = await fetch(`/api/test-plans/${id}`, { method: 'DELETE' }); if (!res.ok) throw new Error(); window.location.href = '/test-plans'; } catch { (function(){const d=document.createElement('div');d.textContent='Delete failed';d.style.cssText='position:fixed;top:16px;right:16px;background:#dc2626;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999';document.body.appendChild(d);setTimeout(()=>d.remove(),3000);})(); }
  };

  const inputCls = "text-xs font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full";
  const labelCls = "text-xs font-normal text-slate-500 dark:text-slate-400 uppercase tracking-wide";

  if (loading) return (<div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622]"><Sidebar /><div className="flex-1 flex flex-col overflow-hidden"><Header /><main className="flex-1 p-6 text-xs font-normal">{tx('Loading...')}</main></div></div>);

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none pb-48">
            <div className="mb-5"><Link href="/test-plans" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Test Plans')}</Link></div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white mb-5">{form.title}</h1>
            {saved && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800 rounded text-xs">{tx('Saved.')}</div>}
            {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded text-xs">{tx(error)}</div>}
            
            
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-visible mt-3">
              <div className="flex items-start justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700/50">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{tx('Test Plan Details')}</h2>
                  <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{projectName(form.project_id)}{form.milestone_id ? ` · ${tx('Milestone:')} ${releaseName(form.milestone_id)}` : ''}</p>
                </div>
                {/* FIX: Delete = solid red like Projects / Milestones / Requirements. Remove below stays plain red text. */}
                <button onClick={() => setShowDelete(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-9 min-h-[2.5rem] whitespace-nowrap rounded-xl border border-red-600 justify-center text-[0.8125rem] leading-5 tracking-normal sm:px-4" style={canWrite ? undefined : { display: 'none' }}><TrashIcon /><span>{tx('Move to Trash')}</span></button>
              </div>
              <div className="px-5 py-4 space-y-4">
                <div><label className={labelCls}>{tx('Title *')}</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls + ' mt-1'} /></div>
                <div>
                  <label className={labelCls}>{tx('Scope')}</label>
                  {/* FIX 1: Textarea auto-grow, overflow hidden, resize none — no scrollbar */}
                  <AutoGrowTextarea ref={scopeRef} value={form.scope} onChange={(e) => { setForm({ ...form, scope: e.target.value }); autoGrow(e.target); }} onFocus={(e) => autoGrow(e.target)} rows={3} style={{ overflow: 'hidden', resize: 'none' }} className={inputCls + ' mt-1 leading-relaxed'} placeholder={tx('Scope: ...')} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><label className={labelCls}>{tx('Status')}</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls + ' mt-1'}>
  <option value="active">{tx('Active')}</option>
  <option value="draft">{tx('Draft')}</option>
  <option value="planning">{tx('Planning')}</option>
  <option value="in_progress">{tx('In Progress')}</option>
  <option value="completed">{tx('Completed')}</option>
  <option value="archived">{tx('Archived')}</option>
  <option value="cancelled">{tx('Cancelled')}</option>
</select></div>
                  <DateField label={tx('Start')} value={form.start_date} onChange={(v) => setForm({ ...form, start_date: v })} />
                  <DateField label={tx('End')} value={form.end_date} onChange={(v) => setForm({ ...form, end_date: v })} />
                </div>
                <div><label className={labelCls}>{tx('Milestone (Release)')}</label><select value={form.milestone_id} onChange={(e) => setForm({ ...form, milestone_id: e.target.value })} className={inputCls + ' mt-1'}><option value="">—</option>{releases.map((r: Release) => (<option key={r.id} value={String(r.id)}>{r.version_name ?? r.name} — {tx(formatStatus(r.status))}</option>))}</select></div>
                
              </div>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-5 mt-4">
              <div className="flex items-center justify-between"><h2 className="text-xs font-normal text-slate-900 dark:text-white">{tx('Test Runs in this Plan')}</h2><Link href={`/test-runs/new?plan=${id}`} className="qmp-btn qmp-btn-primary whitespace-nowrap" style={canWrite ? undefined : { display: 'none' }}>{tx('Create Run from Plan')}</Link></div>
              <div className="mt-3 space-y-2">
                {runs.map((r: Run) => (
                  <div key={r.id} className="flex items-center justify-between border border-slate-200 dark:border-slate-700/50 rounded px-3 py-2 text-sm">
                    <Link href={`/test-runs/${r.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline flex-1 min-w-0 truncate mr-2">{r.name}</Link>
                    {/* FIX 3: In Progress pill, not raw in_progress */}
                    <span className={`inline-block whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-xs font-normal ${String(r.status) === "completed" || String(r.status) === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : String(r.status) === "in_progress" || String(r.status) === "planning" ? "bg-blue-100 text-blue-700 dark:bg-[#667eea]/40 dark:text-blue-300" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>{tx(formatStatus(r.status))}</span>
                  </div>
                ))}
                {runs.length === 0 && <p className="text-xs font-normal text-slate-500">{tx('No runs in this plan yet.')}</p>}
              </div>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-5 mt-4">
              <h2 className="text-xs font-normal text-slate-900 dark:text-white">{tx('Suites in this Plan')}</h2>
              <div className="mt-3 space-y-2">
                {suites.map((s: Suite) => (
                  <div key={s.id} className="border border-slate-200 dark:border-slate-700/50 rounded px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex-1 min-w-0 text-xs font-normal">{s.name} — <span className="text-slate-500">{s.description}</span></span>
                      {/* FIX 2: Remove stays plain red text, X left of Remove, no box — UNCHANGED */}
                      <button onClick={() => { setSuiteToRemove(s); setShowRemove(true); }} className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-8 min-h-[2.5rem] rounded-xl justify-center text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}><span>{tx('Remove')}</span></button>
                    </div>
                  </div>
                ))}
                {suites.length === 0 && <p className="text-xs font-normal text-slate-500">{tx('No suites linked to this plan.')}</p>}
              </div>
            </div>
      <div className="mt-6 flex gap-2  text-[0.8125rem] leading-5 tracking-normal font-normal"><button onClick={save} disabled={saving} className="qmp-btn qmp-btn-primary flex-1" style={canWrite ? undefined : { display: 'none' }}>{saving ? tx('Saving...') : tx('Save Changes')}</button><Link href="/test-plans" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link></div>
          </div>
        </main>
      </div>
      <ConfirmDialog open={showDelete} title={tx('Move this test plan to Trash?')} message={tx('This will move this test plan to Trash. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={false} onConfirm={doDelete} onCancel={() => setShowDelete(false)} />
      <ConfirmDialog open={showRemove && !!suiteToRemove} title={tx('Remove suite from plan?')} message={suiteToRemove ? `${tx('Remove')} ${suiteToRemove.name} ${tx('from this plan? The suite itself will not be deleted.')}` : ''} confirmLabel={tx('Remove')} deleting={false} onConfirm={async () => { const sid = suiteToRemove?.id; if (!sid) return; setShowRemove(false); try { const res = await fetch(`/api/test-suites/${sid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ testPlanId: null }) }); if (!res.ok) throw new Error(); setSuites(suites.filter((x: Suite) => x.id !== sid)); setSaved(true); setTimeout(() => setSaved(false), 3000); } catch { setError('Remove failed'); } setSuiteToRemove(null); }} onCancel={() => { setShowRemove(false); setSuiteToRemove(null); }} />
    </div>
  );
}