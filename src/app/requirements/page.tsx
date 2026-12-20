"use client";
import { StatusBadge, getRequirementTypeTone, getPriorityTone, getRequirementStatusTone, formatBadgeLabel } from '@/components/ui/status-badge';
import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';

interface RequirementRow {
  id: string;
  req_key?: string;
  title?: string;
  type?: string;
  priority?: string;
  status?: string;
  project_id?: string | null;
  project_name?: string;
  [key: string]: unknown;
}

interface ProjectRow {
  id: string;
  key?: string;
  name?: string;
  [key: string]: unknown;
}

export default function RequirementsPage() {
  const [reqs, setReqs] = useState<RequirementRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [requirementSaved, setRequirementSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('requirementSaved') !== '1') return;
    sessionStorage.removeItem('requirementSaved');
    setRequirementSaved(true);
    const t = setTimeout(() => setRequirementSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 50;

  useEffect(() => {
    fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).then((pJ) => setProjects(Array.isArray(pJ.projects) ? pJ.projects : [])).catch(() => {});
  }, []);
  useEffect(() => { setPage(1); }, [search, projectFilter, statusFilter, priorityFilter, typeFilter]);
  useEffect(() => {
    const t = setTimeout(() => {
      (async () => {
        setLoading(true);
        try {
          const qs = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
          if (search) qs.set('search', search);
          if (projectFilter) qs.set('projectId', projectFilter);
          if (statusFilter) qs.set('status', statusFilter);
          if (priorityFilter) qs.set('priority', priorityFilter);
          if (typeFilter) qs.set('type', typeFilter);
          const rRes = await fetch(`/api/requirements?${qs.toString()}`, { cache: 'no-store' });
          const rJ = await rRes.json().catch(() => ({}));
          const list = Array.isArray(rJ.requirements) ? rJ.requirements : [];
          setReqs(list);
          setTotal(typeof rJ.total === 'number' ? rJ.total : list.length);
        } catch { setReqs([]); } finally { setLoading(false); }
      })();
    }, 300);
    return () => clearTimeout(t);
  }, [search, projectFilter, statusFilter, priorityFilter, typeFilter, page]);

  const projName = (id: string | null | undefined) => {
    const p = projects.find((x: ProjectRow) => String(x.id) === String(id));
    return p ? `${p.key} — ${p.name}` : '';
  };

  const filtered = reqs;

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {requirementSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[13px] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                Requirement saved
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">Requirements</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">Define and track functional, security, and performance specifications.</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
                <Link href="/requirements/new" className="text-sm font-normal bg-[#667eea] hover:bg-[#5a6fd6] text-white rounded-xl px-3 py-2 min-h-[44px] min-w-[44px] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 lg:text-[13px] lg:leading-5 lg:tracking-normal">+ Add Requirement</Link>
                <Link href="/requirements/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white px-3 py-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[13px] leading-5 tracking-normal">Trash</Link>
              </div>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4 flex flex-col gap-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search key or title..." className="text-sm font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full min-h-[44px]" />
              <div className="flex flex-col sm:flex-row gap-3">
                <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="text-sm font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full sm:flex-1 min-h-[44px]"><option value="">All Projects</option>{projects.map((p: ProjectRow) => (<option key={p.id} value={String(p.id)}>{p.name}</option>))}</select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-sm font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full sm:flex-1 min-h-[44px]"><option value="">All Status</option><option value="draft">Draft</option><option value="under_review">Under Review</option><option value="approved">Approved</option><option value="implemented">Implemented</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="text-sm font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full sm:flex-1 min-h-[44px]"><option value="">All Priority</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-sm font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full sm:flex-1 min-h-[44px]"><option value="">All Types</option><option value="functional">Functional</option><option value="non_functional">Non-functional</option><option value="business">Business</option><option value="performance">Performance</option><option value="security">Security</option><option value="technical">Technical</option><option value="user_story">User Story</option><option value="automation">Automation</option><option value="regression">Regression</option><option value="e2e">E2E</option></select>
              </div>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[640px] w-full text-xs font-normal">
                <thead><tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400"><th className="px-4 py-2.5">Key</th><th className="px-4 py-2.5">Title</th><th className="px-4 py-2.5">Project</th><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Priority</th><th className="px-4 py-2.5">Status</th></tr></thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        {/* FIX: Key now matches Test Cases — text-sm font-bold, was text-xs */}
                        <Link href={`/requirements/${r.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline">{r.req_key}</Link>
                      </td>
                      <td className="px-4 py-3">{r.title}</td>
                      <td className="px-4 py-3">{projName(r.project_id)}</td>
                      <td className="px-4 py-3 capitalize"><StatusBadge tone={getRequirementTypeTone(r.type)}>{formatBadgeLabel(r.type)}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone={getPriorityTone(r.priority)}>{formatBadgeLabel(r.priority)}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone={getRequirementStatusTone(r.status)}>{formatBadgeLabel(r.status)}</StatusBadge></td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No requirements found.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-2 mt-4">
              <span className="text-xs font-normal text-slate-500">Showing {reqs.length} of {total} — Page {page} of {Math.max(1, Math.ceil(total / LIMIT))}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 disabled:opacity-50">Prev</button>
                <button disabled={page >= Math.ceil(total / LIMIT) || total === 0} onClick={() => setPage(page + 1)} className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 disabled:opacity-50">Next</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}