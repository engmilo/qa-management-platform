'use client';
import { useOrgRole } from '@/lib/use-org-role';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { ListChecks, Plus, FileSearch } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { StatusBadge, getPriorityTone, getTestCaseStatusTone, getTestCaseTypeTone, getAutomationTone, getToneClass, formatBadgeLabel } from '@/components/ui/status-badge';


interface ProjectRow {
  id: string;
  name?: string;
  [key: string]: unknown;
}

type TC = { id: string; case_key?: string; code?: string; title: string; priority: string; test_type?: string; type?: string; category: string; status?: string; automation_status?: string; automationStatus?: string; project_id?: string };

export default function TestCasesPage() {
  const { canWrite } = useOrgRole();
  const { tx } = useTranslation();
  const [cases, setCases] = useState<TC[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [testCaseSaved, setTestCaseSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('testCaseSaved') !== '1') return;
    sessionStorage.removeItem('testCaseSaved');
    setTestCaseSaved(true);
    const t = setTimeout(() => setTestCaseSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 50;
  const [saveError, setSaveError] = useState('');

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
          const cRes = await fetch(`/api/test-cases?${qs.toString()}`, { cache: 'no-store' });
          const cJ = await cRes.json().catch(() => ({}));
          const list = Array.isArray(cJ.testCases) ? cJ.testCases : [];
          setCases(list);
          setTotal(typeof cJ.total === 'number' ? cJ.total : list.length);
        } catch { setCases([]); } finally { setLoading(false); }
      })();
    }, 300);
    return () => clearTimeout(t);
  }, [search, projectFilter, statusFilter, priorityFilter, typeFilter, page]);

  const statusBadge = (s?: string) => getToneClass(getTestCaseStatusTone(s));
  const automationBadge = (s?: string) => getToneClass(getAutomationTone(s));

  // Change status straight from the list - no need to open the case
  const updateStatus = async (id: string, newStatus: string) => {
    const old = cases.find((c) => c.id === id)?.status;
    if (old === newStatus) return;
    setSavingId(id);
    setSaveError('');
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)));
    try {
      const res = await fetch(`/api/test-cases/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
      if (!res.ok) throw new Error('Could not save status');
    } catch (e: unknown) {
      setCases((prev) => prev.map((c) => (c.id === id ? { ...c, status: old } : c)));
      setSaveError(e instanceof Error ? e.message : 'Could not save status');
    } finally { setSavingId(null); }
  };

  const updateAutomation = async (id: string, newAutomation: string) => {
    const old = cases.find((c) => c.id === id)?.automation_status ?? cases.find((c) => c.id === id)?.automationStatus;
    if (old === newAutomation) return;
    setSavingId(id);
    setSaveError('');
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, automation_status: newAutomation, automationStatus: newAutomation } : c)));
    try {
      const res = await fetch(`/api/test-cases/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ automation_status: newAutomation, automationStatus: newAutomation }) });
      if (!res.ok) throw new Error('Could not save automation');
    } catch (e: unknown) {
      setCases((prev) => prev.map((c) => (c.id === id ? { ...c, automation_status: old, automationStatus: old } : c)));
      setSaveError(e instanceof Error ? e.message : 'Could not save automation');
    } finally { setSavingId(null); }
  };

  const filtered = cases;

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {testCaseSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Test Case saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <ListChecks className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Test Cases')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Manage test cases and their automation status.')}</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center w-full sm:w-auto sm:justify-end">
                <Link href="/test-cases/new" className="flex items-center justify-center gap-1.5 h-9 px-3 sm:px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal shadow-lg shadow-[#667eea]/20 transition-all whitespace-nowrap shrink-0 text-[0.8125rem] leading-5 tracking-normal py-2 min-h-[2.5rem] min-w-[2.75rem] sm:min-h-0 sm:py-0" style={canWrite ? undefined : { display: 'none' }}><Plus className="w-4 h-4 shrink-0" /> {tx('New Test Case')}</Link>
                <a href={`/api/test-cases/export?projectId=${projectFilter}&priority=${priorityFilter}&type=${typeFilter}&status=${statusFilter}&search=${encodeURIComponent(search)}`} download className="font-normal border border-[#b6c2cf] dark:border-[#28374d] rounded-xl py-2 min-h-[2.5rem] min-w-[2.75rem] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Export CSV')}</a>
                <Link href="/test-cases/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white py-2 min-h-[2.5rem] min-w-[2.75rem] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
              </div>
            </div>

            {saveError && <div className="mt-4 p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{tx(saveError)}</div>}

            <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search key or title...')} className="text-xs font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-56 min-w-0" />
              <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto"><option value="">{tx('All Projects')}</option>{projects.map((p: ProjectRow) => (<option key={p.id} value={String(p.id)}>{p.name}</option>))}</select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto">
                <option value="">{tx('All Status')}</option><option value="draft">{tx('Draft')}</option><option value="in_review">{tx('In Review')}</option><option value="ready">{tx('Ready')}</option><option value="approved">{tx('Approved')}</option><option value="archived">{tx('Archived')}</option>
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto"><option value="">{tx('All Priority')}</option><option value="low">{tx('Low')}</option><option value="medium">{tx('Medium')}</option><option value="high">{tx('High')}</option><option value="critical">{tx('Critical')}</option></select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto"><option value="">{tx('All Types')}</option><option value="functional">{tx('Functional')}</option><option value="regression">{tx('Regression')}</option><option value="smoke">{tx('Smoke')}</option><option value="usability">{tx('Usability')}</option><option value="security">{tx('Security')}</option><option value="performance">{tx('Performance')}</option><option value="integration">{tx('Integration')}</option><option value="system">{tx('System')}</option><option value="exploratory">{tx('Exploratory')}</option><option value="ui">UI</option><option value="api">API</option><option value="automation">{tx('Automation')}</option><option value="e2e">E2E</option><option value="uat">UAT</option></select>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-xs font-normal">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Key')}</th><th className="px-4 py-2.5">{tx('Title')}</th><th className="px-4 py-2.5">{tx('Priority')}</th><th className="px-4 py-2.5">{tx('Type')}</th><th className="px-4 py-2.5">{tx('Category')}</th><th className="px-4 py-2.5">{tx('Status')}</th><th className="px-4 py-2.5">{tx('Automation')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const autoVal = c.automation_status ?? c.automationStatus ?? 'manual';
                    return (
                    <tr key={c.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3"><Link href={`/test-cases/${c.id}`} className="text-[#667eea] dark:text-blue-400 hover:underline lg:text-sm lg:font-normal">{c.case_key ?? c.code ?? ''}</Link></td>
                      <td className="px-4 py-3"><Link href={`/test-cases/${c.id}`} className="hover:underline lg:text-sm lg:font-normal">{c.title}</Link></td>
                      <td className="px-4 py-3"><StatusBadge tone={getPriorityTone(c.priority)}>{formatBadgeLabel(c.priority)}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone={getTestCaseTypeTone(c.test_type ?? c.type)}>{(c.test_type ?? c.type ?? '') === 'e2e' ? 'E2E' : (c.test_type ?? c.type ?? '') === 'uat' ? 'UAT' : (c.test_type ?? c.type ?? '') === 'api' ? 'API' : (c.test_type ?? c.type ?? '') === 'ui' ? 'UI' : formatBadgeLabel(c.test_type ?? c.type)}</StatusBadge></td>
                      <td className="px-4 py-3"><StatusBadge tone="slate">{c.category}</StatusBadge></td>
                      <td className="px-4 py-3">
                        <select
                          value={c.status ?? 'draft'}
                          disabled={!canWrite || savingId === c.id}
                          onChange={(e) => updateStatus(c.id, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onFocus={(e) => { if (window.matchMedia('(max-width: 639px)').matches) e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }}
                          className={`badge-select text-[0.71875rem] font-medium leading-[1.55] rounded-md px-2 py-0.5 border border-transparent cursor-pointer ${statusBadge(c.status)} disabled:opacity-50`}
                        >
                          <option value="draft">{tx('Draft')}</option>
                          <option value="in_review">{tx('In Review')}</option>
                          <option value="ready">{tx('Ready')}</option>
                          <option value="approved">{tx('Approved')}</option>
                          <option value="archived">{tx('Archived')}</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={autoVal}
                          disabled={!canWrite || savingId === c.id}
                          onChange={(e) => updateAutomation(c.id, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onFocus={(e) => { if (window.matchMedia('(max-width: 639px)').matches) e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }}
                          className={`badge-select text-[0.71875rem] font-medium leading-[1.55] rounded-md px-2 py-0.5 border border-transparent cursor-pointer ${automationBadge(autoVal)} disabled:opacity-50`}
                        >
                          <option value="manual">{tx('Manual')}</option>
                          <option value="automated">{tx('Automated')}</option>
                          <option value="to_automate">{tx('To Automate')}</option>
                          <option value="not_automatable">{tx('Not Automatable')}</option>
                        </select>
                      </td>
                    </tr>
                    );
                  })}
                  {filtered.length === 0 && !loading && <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-500"><EmptyState icon={FileSearch} title="No test cases found" description="Create your first test case to start testing." actionLabel="+ New Test Case" actionHref="/test-cases/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" /></td></tr>}
                  {loading && filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-500">{tx('Loading...')}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-2 mt-4">
              <span className="text-xs font-normal text-slate-500">{tx('Showing')} {cases.length} of {total} — Page {page} of {Math.max(1, Math.ceil(total / LIMIT))}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 disabled:opacity-50">{tx('Prev')}</button>
                <button disabled={page >= Math.ceil(total / LIMIT) || total === 0} onClick={() => setPage(page + 1)} className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 disabled:opacity-50">{tx('Next')}</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
