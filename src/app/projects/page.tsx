"use client";
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Search, FolderKanban} from 'lucide-react';

type Project = {
  id: string;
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

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const formatStatus = (s: string) => s ? s.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/projects', { cache: 'no-store' });
        const j = await res.json().catch(() => ({}));
        setProjects(asArray(j, ['projects', 'data']));
      } catch {
        setProjects([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const q = search.toLowerCase().trim();
      const matchesSearch = !q || String(p.name ?? '').toLowerCase().includes(q) || String(p.description ?? '').toLowerCase().includes(q);
      const matchesStatus = !statusFilter || String(p.status ?? 'Active').toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#0F172A] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {/* Title + New Project - aligned like right screen */}
            <div className="flex flex-wrap gap-3 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <FolderKanban className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Projects</h1>
                <p className="text-[13px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">Manage your QA projects and track testing progress.</p>
              </div>
            </div>
              </div>
              <div className="flex gap-2 items-center">
                <Link href="/projects/trash" className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700">Trash</Link>
              <Link
                href="/projects/new"
                className="h-9 px-4 rounded-lg bg-[#667eea] hover:bg-[#5a6fd6] text-white text-[13px] font-normal flex items-center justify-center shrink-0"
              >
                + New Project
              </Link>
              </div>
            </div>

            {/* Search bar - right-screen background + alignment */}
            <div className="bg-white dark:bg-[#0F172A] border border-[#e2e8f0] dark:border-[#1E293B] rounded-xl p-3 flex flex-wrap gap-3 items-center mt-4">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search projects..."
                  className="w-full h-9 bg-slate-100 dark:bg-[#0B1220] border border-[#e2e8f0] dark:border-[#1E293B] rounded-lg pl-9 pr-3 text-[13px] font-normal text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 bg-slate-100 dark:bg-[#0B1220] border border-[#e2e8f0] dark:border-[#1E293B] rounded-lg px-3 text-[13px] font-normal text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="">All Status</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {/* Table - right-screen background, aligned */}
            <div className="bg-white dark:bg-[#0F172A] border border-[#e2e8f0] dark:border-[#1E293B] rounded-xl overflow-hidden mt-4">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#e2e8f0] dark:border-[#1E293B]">
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Name</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Status</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Progress</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Team</th>
                    <th className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[13px] font-normal text-slate-500 dark:text-slate-400">Loading...</td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[13px] font-normal text-slate-500 dark:text-slate-400">No projects found.</td>
                    </tr>
                  ) : (
                    filtered.map((p) => {
                      const progress = typeof p.progress === 'number' ? p.progress : 0;
                      const team = Array.isArray(p.team) ? p.team : [];
                      return (
                        <tr key={p.id} className="border-b border-[#e2e8f0] dark:border-[#1E293B] last:border-0 hover:bg-slate-50 dark:hover:bg-[#1E293B]/50">
                          <td className="px-4 py-3">
                            <Link href={`/projects/${p.id}`} className="block">
                              <span className="text-[13px] font-normal text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">{p.name}</span>
                              {p.description && (
                                <span className="block text-[12px] font-normal text-slate-500 dark:text-slate-400 truncate max-w-[320px]">{p.description}</span>
                              )}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-normal bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                              {formatStatus(p.status ?? 'Active')}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-600" style={{ width: `${progress}%` }} />
                              </div>
                              <span className="text-[12px] font-normal text-slate-500 dark:text-slate-400">{progress}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex -space-x-1.5">
                              {team.slice(0, 3).map((m: any, i: number) => (
                                <span key={i} className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-normal flex items-center justify-center border-2 border-white dark:border-[#0F172A]">
                                  {String(m?.name ?? m ?? 'M').slice(0, 1).toUpperCase()}
                                </span>
                              ))}
                              {team.length === 0 && <span className="text-[12px] font-normal text-slate-400">—</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[13px] font-normal text-slate-500 dark:text-slate-400">
                            {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
