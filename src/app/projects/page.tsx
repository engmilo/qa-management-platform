"use client";
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { useOrgRole } from '@/lib/use-org-role';
import { ListPageSkeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Search, FolderKanban, FolderOpen } from 'lucide-react';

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
  const { tx, locale } = useTranslation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const { orgRole, orgLoading, hasOrg } = useOrgRole();

  useEffect(() => {
    if (sessionStorage.getItem('projectSaved') !== '1') return;
    sessionStorage.removeItem('projectSaved');
    setSaved(true);
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);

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

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#0F172A] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="w-full max-w-none">
            {saved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Project saved')}
              </div>
            )}
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-start justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
                    <FolderKanban className="w-5 h-5 text-[var(--app-accent-text)]" />
                  </div>
                  <div>
                    <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">{tx('Projects')}</h1>
                <p className="text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Manage your QA projects and track testing progress.')}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center gap-2 shrink-0 sm:ml-auto">
                {!orgLoading && !hasOrg && (
                  <Link href="/organizations/new" className="w-full sm:w-auto justify-center h-11 sm:h-9 px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal flex items-center text-[0.8125rem] leading-5 tracking-normal">{tx('Create Organization')}</Link>
                )}
                {!orgLoading && hasOrg && orgRole !== 'viewer' && (
                  <>
                    <Link href="/projects/new" className="w-full sm:w-auto justify-center h-11 sm:h-9 px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal flex items-center text-[0.8125rem] leading-5 tracking-normal">{tx('+ New Project')}</Link>
                    <Link href="/projects/trash" className="w-full sm:w-auto h-11 sm:h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-normal flex items-center justify-center shrink-0 text-[0.8125rem] leading-5 tracking-normal">{tx('Trash')}</Link>
                  </>
                )}
              </div>
            </div>
            {hasOrg && error && (
              <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.8125rem] text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </div>
            )}
            {orgLoading && (
              <div className="mt-4">
                <ListPageSkeleton rows={3} />
              </div>
            )}
            {!orgLoading && !hasOrg && (
              <EmptyState
                icon={FolderOpen}
                title="Create your organization to start"
                description="Create an organization first. Then + New Project will appear here."
                actionLabel="Create Organization"
                actionHref="/organizations/new"
                canAction={true}
                className="mt-4"
              />
            )}
            {hasOrg && (
            <>
            <div className="qmp-card p-3 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center mt-4">
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[13.75rem] sm:max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)] pointer-events-none" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search projects...')} aria-label={tx('Search projects')} className="w-full h-11 sm:h-9 pl-9 pr-3 text-[0.8125rem] text-[var(--app-text)] placeholder:text-[var(--app-muted)]" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-auto h-11 sm:h-9 px-3 text-[0.8125rem] sm:ml-auto">
                <option value="">{tx('All Status')}</option>
                <option value="Active">{tx('Active')}</option>
                <option value="Archived">{tx('Archived')}</option>
                <option value="Completed">{tx('Completed')}</option>
              </select>
            </div>

            <div className="qmp-card overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-left lg:text-xs lg:font-normal">
                <thead>
                  <tr className="border-b border-[#e2e8f0] dark:border-[#1E293B]">
                    <th className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Name')}</th>
                    <th className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Status')}</th>
                    <th className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Progress')}</th>
                    <th className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Team')}</th>
                    <th className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Created')}</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('Loading...')}</td></tr>
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{tx('No projects found.')}</td></tr>
                  ) : (
                    filtered.map((p) => {
                      const progress = typeof p.progress === 'number' ? p.progress : 0;
                      const team = Array.isArray(p.team) ? p.team : [];
                      return (
                        <tr key={p.id} className="border-b border-[#e2e8f0] dark:border-[#1E293B] last:border-0 hover:bg-slate-50 dark:hover:bg-[#1E293B]/50">
                          <td className="px-4 py-3">
                            <Link href={`/projects/${p.id}`} className="block lg:text-sm">
                              <span className="text-[0.8125rem] text-[#667eea] hover:text-[#5a6fd6] hover:underline dark:text-[#8ea2ff] font-normal">{p.name}</span>
                              {p.description && <span className="block text-[0.75rem] font-normal text-slate-500 dark:text-slate-400 truncate max-w-[20rem]">{p.description}</span>}
                            </Link>
                          </td>
                          <td className="px-4 py-3"><span className="inline-flex items-center px-2 py-0.5 rounded-full text-[0.75rem] font-normal bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 lg:capitalize capitalize">{tx(p.status ?? 'Active')}</span></td>
                          <td className="px-4 py-3"><div className="flex items-center gap-2"><div className="w-24 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-blue-600" style={{ width: `${progress}%` }} /></div><span className="text-[0.75rem] font-normal text-slate-500 dark:text-slate-400">{progress}%</span></div></td>
                          <td className="px-4 py-3"><div className="flex -space-x-1.5">{team.slice(0, 3).map((m: any, i: number) => (<span key={i} className="w-7 h-7 rounded-full bg-blue-600 text-white text-[0.6875rem] font-normal flex items-center justify-center border-2 border-white dark:border-[#0F172A]">{String(m?.name ?? m ?? 'M').slice(0, 1).toUpperCase()}</span>))}{team.length === 0 && <span className="text-[0.75rem] font-normal text-slate-400">—</span>}</div></td>
                          <td className="px-4 py-3 text-[0.8125rem] font-normal text-slate-500 dark:text-slate-400">{p.created_at ? new Date(p.created_at).toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US') : '—'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-400 mt-2 sm:hidden">{tx('← Swipe table sideways to see all columns')}</p>
            </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
