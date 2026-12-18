"use client";
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Search, Trash2 } from 'lucide-react';

type Project = {
  id: string;
  key?: string;
  name: string;
  description?: string;
  status?: string;
  progress?: number;
  team?: string[] | any[];
  created_at?: string;
  test_cases?: number;
  [key: string]: any;
};

function asArray(j: any, keys: string[]): any[] {
  if (Array.isArray(j)) return j;
  if (!j || typeof j !== 'object') return [];
  for (const k of keys) {
    if (Array.isArray(j[k])) return j[k];
  }
  return [];
}

function normalize(value: unknown): string {
  return String(value ?? '').toLowerCase().trim().replace(/\s+/g, ' ');
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [trashTarget, setTrashTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [trashedName, setTrashedName] = useState('');

  useEffect(() => {
    if (sessionStorage.getItem('projectSaved') !== '1') return;
    sessionStorage.removeItem('projectSaved');
    setSaved(true);
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!trashedName) return;
    const t = setTimeout(() => setTrashedName(''), 4000);
    return () => clearTimeout(t);
  }, [trashedName]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/projects', { cache: 'no-store' });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || 'Could not load projects.');
        setProjects(asArray(j, ['projects', 'data']));
      } catch (err) {
        setProjects([]);
        setError(err instanceof Error ? err.message : 'Could not load projects.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const tokens = normalize(search).split(' ').filter(Boolean);
    return projects.filter((p) => {
      const haystack = normalize(`${p.key ?? ''} ${p.name ?? ''} ${p.description ?? ''} ${p.status ?? ''}`);
      const matchesSearch = tokens.every((token) => haystack.includes(token));
      const matchesStatus = !statusFilter || normalize(p.status ?? 'Active').replace(/_/g, ' ') === normalize(statusFilter).replace(/_/g, ' ');
      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  const moveToTrash = async () => {
    if (!trashTarget) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(trashTarget.id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not move project to Trash.');
      setProjects((current) => current.filter((p) => p.id !== trashTarget.id));
      setTrashedName(trashTarget.name);
      setTrashTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not move project to Trash.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#0F172A] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="w-full max-w-none">
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-start justify-between">
              <div className="min-w-0">
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Projects</h1>
                <p className="text-[13px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">Manage your QA projects and track testing progress.</p>
              </div>
              <Link href="/projects/new" className="w-full sm:w-auto justify-center h-9 sm:h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-normal flex items-center shrink-0 sm:ml-auto sm:px-4 sm:min-h-0 sm:py-0 text-[13px] leading-5 tracking-normal lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">+ New Project</Link>
            </div>
            {saved && (
              <div role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[13px] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                Project saved
              </div>
            )}
            {trashedName && (
              <div role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[13px] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {trashedName} moved to Trash
              </div>
            )}
            {error && (
              <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </div>
            )}
            <div className="bg-white dark:bg-[#0F172A] border border-[#e2e8f0] dark:border-[#1E293B] rounded-xl p-3 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center mt-4">
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects..." aria-label="Search projects" className="w-full h-11 sm:h-9 bg-slate-100 dark:bg-[#0B1220] border border-[#e2e8f0] dark:border-[#1E293B] rounded-lg pl-9 pr-3 text-base sm:text-[13px] font-normal text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-auto h-11 sm:h-9 bg-slate-100 dark:bg-[#0B1220] border border-[#e2e8f0] dark:border-[#1E293B] rounded-lg px-3 text-base sm:text-[13px] font-normal text-slate-700 dark:text-slate-200 focus:outline-none">
                <option value="">All Status</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="bg-white dark:bg-[#0F172A] border border-[#e2e8f0] dark:border-[#1E293B] rounded-xl overflow-x-auto mt-4">
              <table className="min-w-[760px] w-full text-left lg:text-xs lg:font-normal">
                <thead>
                  <tr className="border-b border-[#e2e8f0] dark:border-[#1E293B]">
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Name</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Status</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Progress</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Team</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Created</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-[13px] font-normal text-slate-500 dark:text-slate-400">Loading...</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-[13px] font-normal text-slate-500 dark:text-slate-400">No projects found.</td></tr>
                  ) : (
                    filtered.map((p) => {
                      const progress = typeof p.progress === 'number' ? p.progress : 0;
                      const team = Array.isArray(p.team) ? p.team : [];
                      return (
                        <tr key={p.id} className="border-b border-[#e2e8f0] dark:border-[#1E293B] last:border-0 hover:bg-slate-50 dark:hover:bg-[#1E293B]/50">
                          <td className="px-4 py-3">
                            <Link href={`/projects/${p.id}`} className="block lg:text-sm">
                              <span className="text-[13px] text-purple-600 hover:text-purple-800 hover:underline dark:text-purple-400 dark:hover:text-purple-300 font-medium">{p.name}</span>
                              {p.description && <span className="block text-[12px] font-normal text-slate-500 dark:text-slate-400 truncate max-w-[320px]">{p.description}</span>}
                            </Link>
                          </td>
                          <td className="px-4 py-3"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-normal bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 lg:capitalize capitalize">{p.status ?? 'Active'}</span></td>
                          <td className="px-4 py-3"><div className="flex items-center gap-2"><div className="w-24 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-blue-600" style={{ width: `${progress}%` }} /></div><span className="text-[12px] font-normal text-slate-500 dark:text-slate-400">{progress}%</span></div></td>
                          <td className="px-4 py-3"><div className="flex -space-x-1.5">{team.slice(0, 3).map((m: any, i: number) => (<span key={i} className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-normal flex items-center justify-center border-2 border-white dark:border-[#0F172A]">{String(m?.name ?? m ?? 'M').slice(0, 1).toUpperCase()}</span>))}{team.length === 0 && <span className="text-[12px] font-normal text-slate-400">—</span>}</div></td>
                          <td className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">{p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}</td>
                          <td className="px-4 py-3 text-right">
                            <button type="button" onClick={() => { setError(''); setTrashTarget(p); }} title="Move to Trash" aria-label={`Move ${p.name} to Trash`} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-950/40">
                              <Trash2 className="w-3.5 h-3.5" />
                              Move to Trash
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-400 mt-2 sm:hidden">← Swipe table sideways to see all columns</p>
          </div>
          <ConfirmDialog
            open={!!trashTarget}
            title="Move this project to Trash?"
            message={trashTarget ? `Move "${trashTarget.name}" to Trash? You can restore it from Trash.` : ''}
            confirmLabel="Move to Trash"
            deleting={deleting}
            onConfirm={moveToTrash}
            onCancel={() => setTrashTarget(null)}
          />
        </main>
      </div>
    </div>
  );
}
