"use client";
import { useOrgRole } from '@/lib/use-org-role';
import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { Layers, Layers3 } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';

interface TestSuiteItem {
  id: string;
  name: string;
  caseCount?: number;
  cases?: unknown[];
}

export default function TestSuitesPage() {
  const { canWrite } = useOrgRole();
  const { tx } = useTranslation();
  const [items, setItems] = useState<TestSuiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [testSuiteSaved, setTestSuiteSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('testSuiteSaved') !== '1') return;
    sessionStorage.removeItem('testSuiteSaved');
    setTestSuiteSaved(true);
    const t = setTimeout(() => setTestSuiteSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/test-suites', { cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        setItems((Array.isArray(j.testSuites) ? j.testSuites : []) as TestSuiteItem[]);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = items.filter((x) => {
    if (search && !`${x.name}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {testSuiteSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Test Suite saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Test Suites')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Group test cases into suites.')}</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
                <Link href="/test-suites/new" className="font-normal bg-[#667eea] hover:bg-[#5a6fd6] text-white rounded-xl py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('+ New Test Suite')}</Link>
                <Link href="/test-suites/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal h-9 min-h-[2.5rem] px-3 whitespace-nowrap shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
              </div>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search suite...')} className="text-sm font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full min-h-[2.75rem]" />
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-sm font-normal lg:text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Name')}</th>
                    <th className="px-4 py-2.5">{tx('Cases')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <Link href={`/test-suites/${x.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline">
                          {x.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{x.caseCount ?? x.cases?.length ?? 0}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-slate-500"><EmptyState icon={Layers3} title="No suites found" description="Create your first test suite to group test cases." actionLabel="+ New Test Suite" actionHref="/test-suites/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" /></td>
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