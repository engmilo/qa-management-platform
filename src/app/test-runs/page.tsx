'use client';
import { useOrgRole } from '@/lib/use-org-role';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { PlayCircle, Play } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { StatusBadge, getTestRunStatusTone, formatBadgeLabel } from '@/components/ui/status-badge';

type TestRun = {
  id: string;
  name?: string;
  status?: string;
  started_at?: string;
  created_at?: string;
  completed_at?: string;
};

export default function TestRunsPage() {
  const { canWrite } = useOrgRole();
  const { tx, locale } = useTranslation();
  const [items, setItems] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [testRunSaved, setTestRunSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('testRunSaved') !== '1') return;
    sessionStorage.removeItem('testRunSaved');
    setTestRunSaved(true);
    const t = setTimeout(() => setTestRunSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/test-runs');
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.testRuns ?? data.test_runs ?? data.runs ?? data.items ?? data.data ?? []);
        setItems(Array.isArray(list) ? list : []);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = items.filter((r) => {
    if (statusFilter && String(r.status ?? '').toLowerCase() !== statusFilter.toLowerCase()) return false;
    if (q && !(r.name ?? '').toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {testRunSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Test Run saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <PlayCircle className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Test Runs & Results')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Execute test cases and track results.')}</p>
              </div>
            </div>
              </div>
             <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
             <Link href="/test-runs/new" className="font-normal bg-[#667eea] hover:bg-[#5a6fd6] text-white rounded-xl py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('+ New Test Run')}</Link>
               <Link href="/test-runs/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 min-h-[2.5rem] px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
             </div>
            </div>

            <div className="qmp-card p-3 mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div className="relative flex-1 min-w-0 w-full sm:min-w-[13.75rem] sm:max-w-md">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tx('Search run...')}
                  aria-label={tx('Search runs')}
                  className="w-full h-11 sm:h-9 px-3 text-[0.8125rem]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={tx('Filter by status')}
                className="w-full sm:w-auto h-11 sm:h-9 px-3 text-[0.8125rem] sm:ml-auto"
              >
                <option value="">{tx('All Status')}</option>
                <option value="completed">{tx('Completed')}</option>
                <option value="in_progress">{tx('In Progress')}</option>
              </select>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-sm font-normal lg:text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Run')}</th>
                    <th className="px-4 py-2.5">{tx('Status')}</th>
                    <th className="px-4 py-2.5">{tx('Date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <Link href={`/test-runs/${r.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline lg:text-sm">
                          {r.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getTestRunStatusTone(r.status)}>{formatBadgeLabel(r.status)}</StatusBadge>
                      </td>
                      <td className="px-4 py-3">{(() => { const dateStr = r.started_at || r.created_at || r.completed_at; return dateStr ? new Date(dateStr).toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US') : ''; })()}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-slate-500"><EmptyState icon={Play} title="No test runs found" description="Create your first test run to start executing." actionLabel="+ New Test Run" actionHref="/test-runs/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" /></td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-slate-500">{tx('Loading...')}</td>
                    </tr>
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