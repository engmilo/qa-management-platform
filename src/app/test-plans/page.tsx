'use client';
import { useOrgRole } from '@/lib/use-org-role';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { ListPageSkeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ClipboardList, ClipboardX } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { StatusBadge, getTestPlanStatusTone, formatBadgeLabel } from '@/components/ui/status-badge';

type TestPlan = {
  id: string;
  title?: string;
  name?: string;
  status?: string;
};

export default function TestPlansPage() {
  const { canWrite } = useOrgRole();
  const { tx } = useTranslation();
  const [items, setItems] = useState<TestPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [testPlanSaved, setTestPlanSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('testPlanSaved') !== '1') return;
    sessionStorage.removeItem('testPlanSaved');
    setTestPlanSaved(true);
    const t = setTimeout(() => setTestPlanSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/test-plans');
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.testPlans ?? data.test_plans ?? data.plans ?? data.items ?? data.data ?? []);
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
  const filtered = items.filter((x) => {
    if (q && !((x.title ?? x.name ?? '') as string).toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {testPlanSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Test Plan saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Test Plans')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Plan test execution by milestone.')}</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
                <Link href="/test-plans/new" className="font-normal bg-[#667eea] hover:bg-[#5a6fd6] text-white rounded-xl px-3 py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('+ New Test Plan')}</Link>
                <Link href="/test-plans/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white px-3 py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
              </div>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tx('Search plan...')}
                className="text-sm font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full min-h-[2.75rem]"
              />
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-sm font-normal lg:text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Title')}</th>
                    <th className="px-4 py-2.5">{tx('Status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <Link href={`/test-plans/${x.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline lg:text-sm">
                          {x.title ?? x.name ?? ''}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getTestPlanStatusTone(x.status)}>{formatBadgeLabel(x.status)}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-slate-500"><EmptyState icon={ClipboardX} title="No test plans found" description="Create your first test plan to organize test runs." actionLabel="+ New Test Plan" actionHref="/test-plans/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" /></td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-slate-500">{tx('Loading...')}</td>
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