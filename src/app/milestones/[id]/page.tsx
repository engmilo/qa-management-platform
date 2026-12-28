"use client";
import { useOrgRole } from '@/lib/use-org-role';
import { Trash2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { inputCls, labelCls, FormField, DateField } from '@/components/ui/form-fields';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

interface TestPlanRow {
  id: string;
  title?: string;
  status?: string;
  [key: string]: unknown;
}

interface MilestoneRow {
  id: string;
  version_name?: string;
  versionName?: string;
  name?: string;
  description?: string | null;
  status?: string;
  start_date?: string | null;
  release_date?: string | null;
  test_plans?: TestPlanRow[] | null;
  [key: string]: unknown;
}

export default function MilestoneDetailPage() {
  const { canWrite } = useOrgRole();
  useEffect(() => { document.body.classList.toggle('qmp-readonly-form', !canWrite); return () => { document.body.classList.remove('qmp-readonly-form'); }; }, [canWrite]);
  const { tx } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [rel, setRel] = useState<MilestoneRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ versionName: '', description: '', status: 'planning', startDate: '', releaseDate: '' });

  // AUTO_DISMISS_BANNERS - success banners disappear after 4s, no refresh needed
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(t); }, [saved]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/releases/${id}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load milestone.');
        const release = data.release ?? data;
        setRel(release);
        setForm({
          versionName: release.version_name ?? release.versionName ?? release.name ?? '',
          description: release.description ?? '',
          status: release.status === 'planned' ? 'planning' : (release.status ?? 'planning'),
          startDate: release.start_date ? String(release.start_date).slice(0, 10) : '',
          releaseDate: release.release_date ? String(release.release_date).slice(0, 10) : '',
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load milestone.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      // ONLY NEW CHECK: Release must be on/after Start
      if (form.startDate && form.releaseDate) {
        const start = new Date(form.startDate);
        const release = new Date(form.releaseDate);
        if (!isNaN(start.getTime()) && !isNaN(release.getTime()) && release < start) {
          setError('Release Date must be on or after Start Date.');
          return;
        }
      }
      const res = await fetch(`/api/releases/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setRel(data.release ?? data);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/releases/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || 'Could not delete.'); setShowDeleteConfirm(false); return; }
      router.push('/milestones');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622]"><Sidebar /><div className="flex-1 flex flex-col overflow-hidden"><Header /><main className="p-6 text-xs">{tx('Loading...')}</main></div></div>;

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="text-xs mb-4">
              <Link href="/milestones" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Milestones')}</Link>
              
              
            </div>

            <h1 className="text-base font-bold text-slate-900 dark:text-white mb-5">{rel?.version_name || tx('Milestone Details')}</h1>
            {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs">{tx(error)}</div>}
            {saved && <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs">{tx('Saved.')}</div>}

            {rel && (
              <form onSubmit={save}>
                <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-hidden">
                  <div className="px-6 py-4 dark:border-[#28374d] flex justify-between items-start">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Milestone Details')}</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-normal">{tx('Status:')} {rel.status?.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</p>
                    </div>
                    <button style={{ display: canWrite ? undefined : 'none',  fontWeight: 400 }} type="button" onClick={() => setShowDeleteConfirm(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 py-1.5 rounded-xl border border-red-600 text-[0.8125rem] leading-5 tracking-normal sm:px-4 whitespace-nowrap"><Trash2 className="w-3.5 h-3.5" />{tx('Move to Trash')}</button>
                  </div>
                  <div className="p-6 space-y-5">
                    <FormField label={tx('VERSION NAME *')}>
                      <input value={form.versionName} onChange={(e) => setForm({ ...form, versionName: e.target.value })} required className={inputCls} />
                    </FormField>
                    <FormField label={tx('DESCRIPTION')}>
                      <AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={3} className={`${inputCls} resize-none overflow-hidden`} />
                    </FormField>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <span className={labelCls}>{tx('STATUS')}</span>
                        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                          {[{value:'planning',label: tx('Planning')},{value:'in_progress',label: tx('In Progress')},{value:'completed',label: tx('Completed')},{value:'delayed',label: tx('Delayed')},{value:'cancelled',label: tx('Cancelled')},{value:'released',label: tx('Released')},{value:'archived',label: tx('Archived')}].map((o) => <option key={o.value} value={String(o.value)}>{o.label}</option>)}
                        </select>
                      </div>
                      <DateField label={tx('START DATE')} value={form.startDate} onChange={(v) => setForm({ ...form, startDate: v })} />
                      <DateField label={tx('RELEASE DATE')} value={form.releaseDate} onChange={(v) => setForm({ ...form, releaseDate: v })} />
                    </div>
                  </div>
                </div>

                <section className="mt-6 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-5">
                  <h3 className="text-sm font-normal mb-3">{tx('Linked Test Plans')}</h3>
                  {rel.test_plans && rel.test_plans.length > 0 ? (
                    <div className="space-y-2">{rel.test_plans.map((p: TestPlanRow) => <div key={p.id} className="flex justify-between text-xs border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-2"><Link href={`/test-plans/${p.id}`} className="font-normal text-[#276fbf] dark:text-[#4da3ff] hover:underline">{p.title}</Link><span className={`inline-block px-2 py-0.5 rounded text-xs font-normal ${p.status === 'completed' || p.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : p.status === 'in_progress' || p.status === 'planning' ? 'bg-blue-100 text-blue-700 dark:bg-[#667eea]/40 dark:text-blue-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>{tx(String(p.status ?? '').replaceAll('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()))}</span></div>)}</div>
                  ) : <p className="text-xs text-slate-500 dark:text-slate-400">{tx('No test plans linked to this milestone yet. Link one from its Test Plan detail page.')}</p>}
                </section>

                <div className="mt-6 flex gap-2">
                <button disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{saving ? tx('Saving...') : tx('Save Changes')}</button>
                <Link href="/milestones" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
              </form>
            )}
          </div>
          <ConfirmDialog open={showDeleteConfirm} title={tx('Move this milestone to Trash?')} message={tx('This will move this milestone to Trash. Test plans linked to it will lose their milestone link. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={deleting} onConfirm={remove} onCancel={() => setShowDeleteConfirm(false)} />
        </main>
      </div>
    </div>
  );
}