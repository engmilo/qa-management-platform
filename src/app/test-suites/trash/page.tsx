"use client";
import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface TrashedSuite {
  id: string;
  name: string;
  description?: string | null;
  deleted_at?: string | null;
  caseCount?: number;
  cases?: unknown[];
}

export default function TestSuitesTrashPage() {
  const { tx, locale } = useTranslation();
  const [items, setItems] = useState<TrashedSuite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [showPermanent, setShowPermanent] = useState(false);
  const [suiteToDelete, setSuiteToDelete] = useState<TrashedSuite | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/test-suites?trash=true', { cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not load Trash.');
      setItems((j.testSuites ?? []) as TrashedSuite[]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load Trash.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const restore = async (suite: TrashedSuite) => {
    setRestoringId(suite.id);
    setError('');
    try {
      const res = await fetch(`/api/test-suites/${suite.id}/restore`, { method: 'POST' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not restore.');
      setItems(items.filter((x) => x.id !== suite.id));
      setFlash(`${tx('Restored')} ${suite.name}.`);
      setTimeout(() => setFlash(''), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not restore.');
    } finally {
      setRestoringId('');
    }
  };

  const doPermanentDelete = async () => {
    if (!suiteToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/test-suites/${suiteToDelete.id}?permanent=true`, { method: 'DELETE' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not delete.');
      setItems(items.filter((x) => x.id !== suiteToDelete.id));
      setShowPermanent(false);
      setSuiteToDelete(null);
      setFlash(`${tx('Permanently deleted')} ${suiteToDelete.name}.`);
      setTimeout(() => setFlash(''), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not delete.');
      setShowPermanent(false);
      setSuiteToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <Link href="/test-suites" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Test Suites')}</Link>
            <div className="flex items-center gap-2.5 mt-2">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Trash')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Deleted suites. Restore them, or permanently delete them.')}</p>
              </div>
            </div>
            {flash && <div className="mt-4 w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5">{flash}</div>}
            {error && <div className="mt-4 w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5">{tx(error)}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-4">
              <div className="overflow-x-auto"><table className="w-full text-xs font-normal" style={{ minWidth: 720 }}>
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Name')}</th>
                    <th className="px-4 py-2.5">{tx('Cases')}</th>
                    <th className="px-4 py-2.5">{tx('Deleted')}</th>
                    <th className="w-[14.375rem] whitespace-nowrap text-left px-4 py-2.5">{tx('Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3 text-sm font-normal text-slate-900 dark:text-white">{x.name}</td>
                      <td className="px-4 py-3">{x.caseCount ?? x.cases?.length ?? 0}</td>
                      <td className="px-4 py-3">{x.deleted_at ? new Date(x.deleted_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US') : '-'}</td>
                      <td className="text-left px-4 py-3">
                        <div className="flex gap-2 whitespace-nowrap justify-start">
                          <button onClick={() => restore(x)} disabled={restoringId === x.id} className="text-xs font-normal bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0">{restoringId === x.id ? tx('Restoring...') : tx('Restore')}</button>
                          <button onClick={() => { setSuiteToDelete(x); setShowPermanent(true); }} className="font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0 text-[0.8125rem] leading-5 tracking-normal">{tx('Delete forever')}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && !loading && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">{tx('Trash is empty.')}</td></tr>
                  )}
                  {loading && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">{tx('Loading...')}</td></tr>
                  )}
                </tbody>
              </table></div>
            </div>
          </div>
        </main>
      </div>
      {showPermanent && suiteToDelete && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[0.125rem] p-4" onClick={() => { setShowPermanent(false); setSuiteToDelete(null); }}><div className="qmp-dialog w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}><div className="flex gap-3 text-[0.8125rem] leading-5 tracking-normal font-normal"><div className="qmp-dialog-icon" aria-hidden="true"><AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" /></div><div className="flex-1 min-w-0 text-[0.8125rem] leading-5 tracking-normal font-normal"><h3 className="qmp-dialog-title">{tx('Permanently delete this test suite?')}</h3><p className="qmp-dialog-message">{tx('This will permanently delete')} {suiteToDelete.name} {tx('and unlink its test cases. The test cases themselves are kept. This cannot be undone, even from Trash.')}</p></div></div><div className="flex flex-col sm:flex-row gap-2 mt-5 justify-end text-[0.8125rem] leading-5 tracking-normal font-normal"><button onClick={doPermanentDelete} disabled={deleting} className="qmp-btn qmp-btn-danger">{deleting ? 'Deleting...' : tx('Delete forever')}</button><button onClick={() => { setShowPermanent(false); setSuiteToDelete(null); }} className="qmp-btn qmp-btn-secondary">{tx('Cancel')}</button></div></div></div>
      )}
    </div>
  );
}