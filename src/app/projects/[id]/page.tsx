'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { inputCls, labelCls } from '@/components/ui/form-fields';
import { ArrowLeft, Trash2} from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Project = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  status: string;
  created_at: string;
  organization_id?: string;
  organization_name?: string;
  orgName?: string;
  organization?: { name?: string };
  organizations?: { name?: string };
};

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;
  const [project, setProject] = useState<Project | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);
  const [form, setForm] = useState({ key: '', name: '', description: '', orgName: '' });
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [_loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (project) {
      setForm({
        key: project?.key ?? '',
        name: project?.name ?? '',
        description: project?.description ?? '',
        orgName: project?.organization_name ?? project?.orgName ?? project?.organization?.name ?? project?.organizations?.name ?? 'Organization',
      });
    }
  }, [project]);

  useEffect(() => {
    const el = descRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 'px';
    }
  }, [form.description]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSaved(false);
    if (!form.key.trim()) { setError('Project Identifier Key is required.'); return; }
    if (!form.name.trim()) { setError('Project Name is required.'); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: form.key.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save project.');
      setProject(data.project ?? { ...project, key: form.key.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim(), organization_name: form.orgName });
      setForm({
  key: data.project?.key ?? form.key,
  name: data.project?.name ?? form.name,
  description: data.project?.description ?? form.description,
  orgName: data.project?.organization_name ?? data.project?.orgName ?? form.orgName,
});
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  // AUTO_DISMISS_BANNERS - success banners disappear after 4s, no refresh needed
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(t); }, [saved]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetch(`/api/projects/${encodeURIComponent(projectId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load this project.');
        return result.project as Project;
      })
      .then((result) => { if (active) setProject(result); })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load this project.');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [projectId]);

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Could not delete.'); setShowDeleteConfirm(false); return; }
      router.push('/projects');
    } finally { setDeleting(false); }
  };

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100 transition-colors">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {/* Breadcrumb row */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center text-xs text-slate-500 dark:text-slate-400">
                <Link href="/projects" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline inline-flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Projects
                </Link>
              </div>
            </div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white mb-5">{project?.name || 'Project Details'}</h1>

            {error ? (
              <section role="alert" className="bg-white dark:bg-[#182232] border border-red-200 dark:border-red-900 rounded-md p-6 shadow-sm dark:shadow-none">
                <p className="text-sm font-normal text-red-600 dark:text-red-400">{error}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">The project may have been removed or may belong to an organization you cannot access.</p>
              </section>
            ) : project ? (
              <div className="space-y-6">
                {/* Main Project Overview Card */}
                <form onSubmit={save}>
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm overflow-hidden">
                    <div className="px-6 py-4 dark:border-[#28374d]">
                      <div className="flex justify-between items-start text-[13px] leading-5 tracking-normal font-normal"><h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0 text-[13px] leading-5 tracking-normal font-normal">Project Details</h1><button style={{ fontWeight: 400 }} type="button" onClick={() => setShowDeleteConfirm(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-9 min-h-[40px] whitespace-nowrap rounded-xl justify-center text-[13px] leading-5 tracking-normal sm:px-4"><Trash2 className="w-3.5 h-3.5" />Move to Trash</button></div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">Create a repository for your test suites, runs, and cases</p>
                    </div>
                    <div className="p-6 space-y-5">
                      {saved && <div className="px-6 py-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs">Saved.</div>}
                      <div>
                        <label className={labelCls}>ORGANIZATION *</label>
                        <input value={form.orgName} readOnly className={inputCls} disabled />
                      </div>
                      <div>
                        <label className={labelCls}>PROJECT IDENTIFIER KEY *</label>
                        <input value={form.key} readOnly className={inputCls} disabled />
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Short uppercase prefix for test case numbers (e.g. MBA-C1, MBA-C2)</p>
                      </div>
                      <div>
                        <label className={labelCls}>PROJECT NAME *</label>
                        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mobile Banking App v2" className={inputCls} />
                      </div>
                      <div>
                        <label className={labelCls}>ANNOUNCEMENT / DESCRIPTION</label>
                        <AutoGrowTextarea ref={descRef} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief overview of project scope, test environment, and goals" rows={4} style={{ overflow: 'hidden' }} className={`${inputCls} resize-none overflow-hidden`} />
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>Created on {project ? new Date(project.created_at).toLocaleDateString() : ''}</span>
                          <span>·</span>
                          <span>Status:</span>
                          <span className="inline-block whitespace-nowrap shrink-0 px-2 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 capitalize font-normal text-xs">{String(project?.status ?? 'Active').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</span>
                        </div>
                    </div>
                  </div>

                  <div className="mt-6 flex gap-2">
                    <button type="submit" disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[13px] lg:leading-5 lg:tracking-normal">{saving ? 'Saving...' : 'Save Changes'}</button>
                    <Link href="/projects" className="flex-1 text-center bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 px-1.5 py-0.5 rounded-xl shadow-sm font-normal py-2 rounded-xl text-[13px] leading-5 tracking-normal">Cancel</Link>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        
        <ConfirmDialog open={showDeleteConfirm} title="Move this project to Trash?" message="This will permanently delete this project and all its requirements, test cases, test plans, test runs and defects. You can restore it from Trash." confirmLabel="Delete project" deleting={deleting} onConfirm={remove} onCancel={() => setShowDeleteConfirm(false)} /></main>
      </div>
    </div>
  );
}
