'use client';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ArrowLeft, Calendar } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Project = { id: string; name: string; key: string };

export default function NewMilestonePage() {
  const { tx, locale } = useTranslation();
  const router = useRouter();
  const dateRef = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState({ project_id: '', name: '', description: '', status: 'planned', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/projects', { cache: 'no-store' });
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        if (res.ok) {
          setProjects(data.projects ?? []);
          if (data.projects?.[0]) setForm((f) => ({ ...f, project_id: data.projects[0].id }));
        }
      } catch { /* keep empty */ }
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await fetch('/api/milestones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok) throw new Error(data.error || 'Could not create milestone.');
      sessionStorage.setItem('milestoneSaved', '1');
      router.push('/milestones');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create milestone.');
    } finally {
      setSaving(false);
    }
  };

  // Same label style as New Requirement / New Defect
  const labelCls = 'block text-xs font-semibold uppercase tracking-wider mb-1.5 text-slate-700 dark:text-slate-300';

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
              <Link href="/milestones" className="text-[#276fbf] hover:underline flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> {tx('Back to Milestones')}</Link>
            </div>
            {error && <div role="alert" className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-xs">{tx(error)}</div>}
            <form onSubmit={save}>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm overflow-hidden">
                {/* Header INSIDE card, like New Requirement */}
                <div className="bg-white dark:bg-[#182232] px-6 py-4 border-b border-[#e2e8f0] dark:border-[#28374d]">
                  <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('New Milestone')}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">{tx('Create a milestone for a project.')}</p>
                </div>
                <div className="p-6 space-y-5">
                  <div>
                    <label className={labelCls}>{tx('Project *')}</label>
                    <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} required className="w-full min-w-0 max-w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] rounded px-3 py-2 text-xs font-normal">
                      <option value="">{tx('Select project')}</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.key} — {p.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>{tx('Name *')}</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder={tx('e.g. Beta Release')} className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded font-normal px-3 py-2 text-sm" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>{tx('Status')}</label>
                      <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] rounded px-3 py-2 text-xs font-normal">
                        <option value="planned">{tx('Planned')}</option>
                        <option value="planning">{tx('Planning')}</option>
                        <option value="in_progress">{tx('In Progress')}</option>
                        <option value="completed">{tx('Completed')}</option>
                        <option value="delayed">{tx('Delayed')}</option>
                        <option value="cancelled">{tx('Cancelled')}</option>
                        <option value="released">{tx('Released')}</option>
                        <option value="archived">{tx('Archived')}</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>{tx('Due Date')}</label>
                      <div className="relative min-w-0 w-full max-w-full overflow-hidden">
                        <input
                          type="text"
                          readOnly
                          value={form.due_date ? new Date(form.due_date + "T00:00:00").toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US', { month: "short", day: "numeric", year: "numeric" }) : ""}
                          placeholder={tx('dd/mm/yyyy')}
                          onClick={() => dateRef.current?.showPicker?.()}
                          className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded pl-3 pr-10 py-2 text-sm cursor-pointer truncate"
                        />
                        <input
                          ref={dateRef}
                          type="date"
                          value={form.due_date}
                          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                          aria-label={tx('Due Date')}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button
                          type="button"
                          aria-label={tx('Open calendar')}
                          onClick={() => dateRef.current?.showPicker?.()}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white dark:text-slate-300 dark:hover:text-white p-0.5"
                        >
                          <Calendar className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{tx('Description')}</label>
                    <AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={4} className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded font-normal px-3 py-2 text-sm resize-none overflow-hidden" />
                  </div>
                </div>
              </div>
              <div className="mt-6 flex gap-2">
                <button disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal">{saving ? tx('Creating...') : tx('Create Milestone')}</button>
                <Link href="/milestones" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}