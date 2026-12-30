'use client';
import { useOrgRole } from '@/lib/use-org-role';

import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { Bug, Plus, BugOff } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { StatusBadge, getStatusTone, getSeverityTone, formatBadgeLabel } from '@/components/ui/status-badge';

type Defect = {
  id: string;
  defect_key?: string;
  key?: string;
  summary?: string;
  title?: string;
  severity?: string;
  status?: string;
};

export default function DefectsPage() {
  const { canWrite } = useOrgRole();
  const { tx } = useTranslation();
  const [items, setItems] = useState<Defect[]>([]);
  const [loading, setLoading] = useState(true);
  const [defectSaved, setDefectSaved] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('defectSaved') !== '1') return;
    sessionStorage.removeItem('defectSaved');
    setDefectSaved(true);
    const t = setTimeout(() => setDefectSaved(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/defects');
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.defects ?? data.items ?? []);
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
  const filtered = items.filter((d) => {
    if (q) {
      const key = (d.defect_key ?? d.key ?? '').toLowerCase();
      const summary = (d.summary ?? d.title ?? '').toLowerCase();
      const isNumeric = /^\d+$/.test(q);
      const matches = isNumeric ? key.includes(q) : key.includes(q) || summary.includes(q);
      if (!matches) return false;
    }
    if (statusFilter && d.status !== statusFilter) return false;
    if (severityFilter && d.severity !== severityFilter) return false;
    return true;
  });

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            {defectSaved && (
              <div role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-[0.8125rem] text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                {tx('Defect saved')}
              </div>
            )}
            <div className="flex flex-wrap gap-2 items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Bug className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Defects')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Track bugs found in testing.')}</p>
              </div>
            </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center sm:justify-end w-full sm:w-auto">
                <Link href="/defects/new" className="flex items-center justify-center gap-1.5 h-9 px-3 sm:px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal shadow-lg shadow-[#667eea]/20 transition-all whitespace-nowrap shrink-0 text-[0.8125rem] leading-5 tracking-normal py-2 min-h-[2.5rem] min-w-[2.75rem] sm:min-h-0 sm:py-0" style={canWrite ? undefined : { display: 'none' }}><Plus className="w-4 h-4 shrink-0" /> {tx('New Defect')}</Link>
              <Link href="/defects/trash" className="w-full sm:w-auto font-normal border border-red-600 dark:border-red-600 rounded-xl bg-red-600 dark:bg-red-600 text-white py-2 min-h-[2.5rem] h-9 whitespace-nowrap flex items-center justify-center hover:bg-red-700 dark:hover:bg-red-700 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal px-3 shrink-0" style={canWrite ? undefined : { display: 'none' }}>{tx('Trash')}</Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-3 mt-4">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tx('Search key or summary...')}
                className="text-xs font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-56 min-w-0"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto"
              >
                <option value="">{tx('All Status')}</option>
                <option value="new">{tx('New')}</option>
                <option value="open">{tx('Open')}</option>
                <option value="in_progress">{tx('In Progress')}</option>
                <option value="fixed">{tx('Fixed')}</option>
                <option value="closed">{tx('Closed')}</option>
                <option value="rejected">{tx('Rejected')}</option>
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="compact-select text-xs font-normal bg-white dark:bg-[#101622] border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 w-full sm:w-auto"
              >
                <option value="">{tx('All Severity')}</option>
                <option value="trivial">{tx('Trivial')}</option>
                <option value="minor">{tx('Minor')}</option>
                <option value="major">{tx('Major')}</option>
                <option value="critical">{tx('Critical')}</option>
                <option value="blocker">{tx('Blocker')}</option>
              </select>
            </div>

            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-x-auto mt-4">
              <table className="min-w-[40rem] w-full text-xs font-normal">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Key')}</th>
                    <th className="px-4 py-2.5">{tx('Summary')}</th>
                    <th className="px-4 py-2.5">{tx('Severity')}</th>
                    <th className="px-4 py-2.5">{tx('Status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => (
                    <tr key={d.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <Link href={`/defects/${d.id}`} className="text-[0.8125rem] font-normal text-[#667eea] dark:text-blue-400 hover:underline">
                          {d.defect_key ?? d.key ?? ''}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{d.summary ?? d.title}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getSeverityTone(d.severity)}>{formatBadgeLabel(d.severity)}</StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getStatusTone(d.status)}>{formatBadgeLabel(d.status)}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !loading && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500"><EmptyState icon={BugOff} title="No defects found" description="Defects appear when test executions fail." actionLabel="+ New Defect" actionHref="/defects/new" canAction={canWrite} className="!p-4 !shadow-none !border-0" /></td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500">{tx('Loading...')}</td>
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