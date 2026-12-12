"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { AlertTriangle } from 'lucide-react';

interface TrashedSuite {
  id: string;
  name: string;
  description?: string | null;
  deleted_at?: string | null;
  caseCount?: number;
  cases?: unknown[];
}

export default function TestSuitesTrashPage() {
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
      setFlash(`Restored ${suite.name}.`);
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
      setFlash(`Permanently deleted ${suiteToDelete.name}.`);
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
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <Link href="/test-suites" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">← Test Suites</Link>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight mt-2">Trash</h1>
            <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">Deleted suites. Restore them, or permanently delete them.</p>
            {flash && <div className="mt-4 w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5">{flash}</div>}
            {error && <div className="mt-4 w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5">{error}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-4">
              <table className="w-full text-xs font-normal">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Cases</th>
                    <th className="px-4 py-2.5">Deleted</th>
                    <th className="w-[230px] whitespace-nowrap text-left px-4 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3 text-sm font-normal text-slate-900 dark:text-white">{x.name}</td>
                      <td className="px-4 py-3">{x.caseCount ?? x.cases?.length ?? 0}</td>
                      <td className="px-4 py-3">{x.deleted_at ? new Date(x.deleted_at).toLocaleString() : '-'}</td>
                      <td className="text-left px-4 py-3">
                        <div className="flex gap-2 whitespace-nowrap justify-start">
                          <button onClick={() => restore(x)} disabled={restoringId === x.id} className="text-xs font-normal bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0">{restoringId === x.id ? 'Restoring...' : 'Restore'}</button>
                          <button onClick={() => { setSuiteToDelete(x); setShowPermanent(true); }} className="font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0 text-[13px] leading-5 tracking-normal">Delete forever</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && !loading && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">Trash is empty.</td></tr>
                  )}
                  {loading && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">Loading...</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
      {showPermanent && suiteToDelete && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-[13px] leading-5 tracking-normal font-normal " onClick={() => { setShowPermanent(false); setSuiteToDelete(null); }}><div className="bg-white dark:bg-[#182232] rounded-lg p-5 w-full max-w-md shadow-xl text-[13px] leading-5 tracking-normal font-normal" onClick={(e) => e.stopPropagation()}><div className="flex gap-3 text-[13px] leading-5 tracking-normal font-normal"><div className="shrink-0 w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center text-[13px] leading-5 tracking-normal font-normal" aria-hidden="true"><AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 text-[13px] leading-5 tracking-normal font-normal" /></div><div className="flex-1 min-w-0 text-[13px] leading-5 tracking-normal font-normal"><h3 className="font-semibold text-slate-900 dark:text-white text-[13px] leading-5 tracking-normal font-normal">Permanently delete this test suite?</h3><p className="font-normal text-slate-400 dark:text-slate-400 mt-1.5 leading-relaxed text-[13px] leading-5 tracking-normal">This will permanently delete {suiteToDelete.name} and unlink its test cases. The test cases themselves are kept. This cannot be undone, even from Trash.</p></div></div><div className="flex gap-2 mt-5 justify-end text-[13px] leading-5 tracking-normal font-normal"><button onClick={() => { setShowPermanent(false); setSuiteToDelete(null); }} className="font-normal border border-slate-300 dark:border-slate-600 rounded-md px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-[13px] leading-5 tracking-normal">Cancel</button><button onClick={doPermanentDelete} disabled={deleting} className="font-normal bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md px-3.5 py-2 text-[13px] leading-5 tracking-normal">{deleting ? 'Deleting...' : 'Delete forever'}</button></div></div></div>
      )}
    </div>
  );
}