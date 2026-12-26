"use client";
import { useOrgRole } from '@/lib/use-org-role';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

interface RequirementRow {
  id: string;
  req_key?: string;
  title?: string;
  description?: string | null;
  priority?: string;
  status?: string;
  type?: string;
  project_id?: string;
  [key: string]: unknown;
}

interface ProjectRow {
  id: string;
  name?: string;
  key?: string;
  [key: string]: unknown;
}

export default function RequirementDetailPage() {
  const { canWrite } = useOrgRole();
  useEffect(() => { document.body.classList.toggle('qmp-readonly-form', !canWrite); return () => { document.body.classList.remove('qmp-readonly-form'); }; }, [canWrite]);
  const { tx } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [req, setReq] = useState<RequirementRow | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', status: 'draft', type: 'functional', project_id: '' });

  // Safe JSON: API can return empty body (500 / stale .next) -> res.json() throws
  // 'Unexpected end of JSON input'. Parse text instead, return {} if empty.
  const safeJson = async (r: Response) => { const txt = await r.text(); try { return txt ? JSON.parse(txt) : {}; } catch { return {}; } };

  // AUTO_DISMISS_BANNERS - success banners disappear after 4s, no refresh needed
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(t); }, [saved]);

  const descRef = useRef<HTMLTextAreaElement>(null);
  const autoGrow = () => { const el = descRef.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } };
  useEffect(() => { autoGrow(); }, [form.description, loading]);

  useEffect(() => {
    (async () => {
      try {
        const [res, projRes] = await Promise.all([
          fetch(`/api/requirements/${id}`, { cache: 'no-store' }),
          fetch('/api/projects', { cache: 'no-store' }),
        ]);
        const data = await safeJson(res);
        if (!res.ok) throw new Error((data.error || tx('Could not load requirement.')) + ` (${tx('Status:')} ${res.status})`);
        const projData = await safeJson(projRes).catch(() => ({}));
        if (!data.requirement) throw new Error(tx('Could not load requirement. API returned OK but no requirement. (Status:') + ' ' + res.status + ')');
        setProjects(projData.projects ?? []);
        setReq(data.requirement);
        setForm({
          title: data.requirement.title ?? '',
          description: data.requirement.description ?? '',
          priority: data.requirement.priority ?? 'medium',
          status: data.requirement.status ?? 'draft',
          type: data.requirement.type ?? 'functional',
          project_id: data.requirement.project_id ?? '',
        });
      } catch (e) { setError(e instanceof Error ? e.message : 'Could not load requirement.'); }
      finally { setLoading(false); }
    })();
  }, [id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(''); setSaved(false);
    try {
      const res = await fetch(`/api/requirements/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setReq(data.requirement); setSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/requirements/${id}`, { method: 'DELETE' });
      const data = await safeJson(res);
      if (!res.ok) { setError(data.error || 'Could not delete.'); setShowDeleteConfirm(false); return; }
      router.push('/requirements');
    } finally { setDeleting(false); }
  };

  if (loading) return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden"><Header /><main className="flex-1 p-6 text-xs">{tx('Loading...')}</main></div>
    </div>
  );

  const inputCls = "w-full bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 text-sm";
  const labelCls = "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5";

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden"><Header />
        <main className="flex-1 overflow-y-auto p-6"><div className="w-full max-w-none">
          <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 mb-4">
            <Link href="/requirements" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline inline-flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> {tx('Requirements')}</Link>

          </div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white mb-5">{req?.title || (req as any)?.req_key || (req as any)?.key || (req as any)?.code || tx('Requirement Details')}</h1>
          {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs">{tx(error)}</div>}
          {saved && <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs">{tx('Saved.')}</div>}
          {req && (
            <form onSubmit={save}>
              <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] rounded-md shadow-sm dark:shadow-none overflow-hidden">
                <div className="bg-white dark:bg-[#182232] px-6 py-4 border-b border-[#e2e8f0] dark:border-[#28374d] flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-normal text-[#276fbf] dark:text-[#4da3ff] bg-[#eff6ff] dark:bg-[#172739] border border-[#d2e3f5] dark:border-[#233f5d] px-2 py-1 rounded">{(req.req_key || (req as any).key || (req as any).code || '')}</span>

                    <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-1" style={canWrite ? undefined : { display: 'none' }}>{tx('This page is already in edit mode — change any field and click Save Changes. There is no separate Edit button.')}</p>
                  </div>
                  <button style={{ display: canWrite ? undefined : 'none',  fontWeight: 400 }} type="button" onClick={() => setShowDeleteConfirm(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 py-1.5 rounded-xl border border-red-600 text-[0.8125rem] leading-5 tracking-normal sm:px-4 whitespace-nowrap"><Trash2 className="w-3.5 h-3.5" />{tx('Move to Trash')}</button>
                </div>
                <div className="p-6 space-y-5">
                  <div><label className={labelCls}>{tx('Title *')}</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className={inputCls} /></div>
                  <div>
                    <label className={labelCls}>{tx('Project *')}</label>
                    <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} required className={inputCls}>
                      <option value="">{tx('Select project…')}</option>
                      {projects.map((p: ProjectRow) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                    </select>
                    <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-1">{tx('The header shows your organization. The project selected here is the project for this requirement.')}</p>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div><label className={labelCls}>{tx('Priority')}</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputCls}>{[{value:'low',label: tx('Low')},{value:'medium',label: tx('Medium')},{value:'high',label: tx('High')},{value:'critical',label: tx('Critical')}].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                    <div><label className={labelCls}>{tx('Status')}</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>{[{value:'draft',label: tx('Draft')},{value:'under_review',label: tx('Under Review')},{value:'in_review',label: tx('In Review')},{value:'approved',label: tx('Approved')},{value:'implemented',label: tx('Implemented')},{value:'verified',label: tx('Verified')},{value:'rejected',label: tx('Rejected')}].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                    <div><label className={labelCls}>{tx('Type')}</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputCls}>{[{value:'functional',label: tx('Functional')},{value:'non_functional',label: tx('Non Functional')},{value:'business',label: tx('Business')},{value:'technical',label: tx('Technical')},{value:'user_story',label: tx('User Story')},{value:'performance',label: tx('Performance')},{value:'security',label: tx('Security')},{value:'automation',label: tx('Automation')},{value:'regression',label: tx('Regression')},{value:'e2e',label:'E2E'}].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
                  </div>
                  <div><label className={labelCls}>{tx('Description')}</label><AutoGrowTextarea ref={descRef} value={form.description} onChange={(e) => { setForm({ ...form, description: e.target.value }); autoGrow(); }} rows={1} style={{ overflow: 'hidden', resize: 'none' }} className={inputCls + ' leading-relaxed'} /></div>
                </div>
              </div>

              <div className="mt-6 flex gap-2">
                <button disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{saving ? tx('Saving...') : tx('Save Changes')}</button>
                <Link href="/requirements" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
            </form>
          )}
          <ConfirmDialog open={showDeleteConfirm} title={tx('Move this requirement to Trash?')} message={tx('This will move this requirement to Trash. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={deleting} onConfirm={remove} onCancel={() => setShowDeleteConfirm(false)} />
        </div></main></div></div>
  );
}
