'use client';
import { useOrgRole } from '@/lib/use-org-role';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { ListPageSkeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Flag, FlagOff } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { StatusBadge, getMilestoneTone, formatBadgeLabel } from '@/components/ui/status-badge';

type Milestone = {
  id: string;
  version_name?: string;
  status?: string;
  release_date?: string;
};

export default function MilestonesPage() {
  const { canWrite } = useOrgRole();
  const { tx, locale } = useTranslation();
  const [items, setItems] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [milestoneSaved, setMilestoneSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('milestoneSaved') !== '1') return;
    sessionStorage.removeItem('milestoneSaved');
    setMilestoneSaved(true);
    const t = setTimeout(() => setMilestoneSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/milestones');
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.milestones ?? data.items ?? []);
        setItems(list);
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
    if (q && !(x.version_name ?? '').toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {milestoneSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Milestone saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Flag className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Milestones')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Releases / milestones to group test plans.')}</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
        <Link href="/milestones/new" className="font-normal bg-[#667eea] hover:bg-[#5a6fd6] text-white rounded-xl px-3 py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal order-1 sm:order-2 lg:order-1" style={canWrite ? undefined : { display: 'none' }}>{tx('+ New Milestone')}</Link>
        <Link href="/milestones/trash" className="font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white px-3 py-2 min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal order-2 sm:order-1 lg:order-2" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
              </div>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tx('Search version...')}
                className="text-sm font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full min-h-[2.75rem]"
              />
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-xs font-normal">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Version')}</th>
                    <th className="px-4 py-2.5">{tx('Status')}</th>
                    <th className="px-4 py-2.5">{tx('Release Date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <Link href={`/milestones/${x.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline">
                          {x.version_name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getMilestoneTone(x.status)}>{formatBadgeLabel(x.status)}</StatusBadge>
                      </td>
                      <td className="px-4 py-3">{x.release_date ? new Date(x.release_date).toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US') : ''}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                        <EmptyState icon={FlagOff} title="No milestones found" description="Create your first milestone to track releases." actionLabel="+ New Milestone" actionHref="/milestones/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" />
                      </td>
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