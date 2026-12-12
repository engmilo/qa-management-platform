"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { AlertTriangle } from 'lucide-react';

interface TrashedItem {
  id: string;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  code?: string | null;
  key?: string | null;
  summary?: string | null;
  requirement_key?: string | null;
  defect_key?: string | null;
  test_case_key?: string | null;
  test_plan_key?: string | null;
  test_run_key?: string | null;
  deleted_at?: string | null;
}

export default function RequirementsTrashPage() {
  const [items, setItems] = useState<TrashedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [showPermanent, setShowPermanent] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<TrashedItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const displayName = (x: TrashedItem) => x.title || x.name || (x as any).summary || 'Untitled';
  const secondValue = (x: TrashedItem) => x.key || x.code || (x as any).requirement_key || (x as any).defect_key || (x as any).test_case_key || (x as any).test_plan_key || (x as any).test_run_key || '-';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/requirements?trash=true', { cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not load Trash.');
      const list = j.requirements ?? j.data ?? j.items;
      setItems((list ?? []) as TrashedItem[]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load Trash.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const restore = async (item: TrashedItem) => {
    setRestoringId(item.id);
    setError('');
    try {
      const res = await fetch(`/api/requirements/${item.id}/restore`, { method: 'POST' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not restore.');
      setItems(items.filter((x) => x.id !== item.id));
      setFlash(`Restored ${displayName(item)}.`);
      setTimeout(() => setFlash(''), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not restore.');
    } finally {
      setRestoringId('');
    }
  };

  const doPermanentDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/requirements/${itemToDelete.id}?permanent=true`, { method: 'DELETE' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not delete.');
      setItems(items.filter((x) => x.id !== itemToDelete.id));
      setShowPermanent(false);
      setItemToDelete(null);
      setFlash(`Permanently deleted ${displayName(itemToDelete)}.`);
      setTimeout(() => setFlash(''), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not delete.');
      setShowPermanent(false);
      setItemToDelete(null);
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
            <Link href="/requirements" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">← Requirements</Link>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight mt-2">Trash</h1>
            <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">Deleted requirements. Restore them, or permanently delete them.</p>
            {flash && <div className="mt-4 w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5">{flash}</div>}
            {error && <div className="mt-4 w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5">{error}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-4">
              <table className="w-full text-xs font-normal">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Key</th>
                    <th className="px-4 py-2.5">Deleted</th>
                    <th className="w-[230px] whitespace-nowrap text-left px-4 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3 text-sm font-normal text-slate-900 dark:text-white">{displayName(x)}</td>
                      <td className="px-4 py-3">{secondValue(x)}</td>
                      <td className="px-4 py-3">{x.deleted_at ? new Date(x.deleted_at).toLocaleString() : '-'}</td>
                      <td className="text-left px-4 py-3">
                        <div className="flex gap-2 whitespace-nowrap justify-start">
                          <button onClick={() => restore(x)} disabled={restoringId === x.id} className="text-xs font-normal bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0">{restoringId === x.id ? 'Restoring...' : 'Restore'}</button>
                          <button onClick={() => { setItemToDelete(x); setShowPermanent(true); }} className="font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0 text-[13px] leading-5 tracking-normal">Delete forever</button>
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
      {showPermanent && itemToDelete && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-[13px] leading-5 tracking-normal font-normal " onClick={() => { setShowPermanent(false); setItemToDelete(null); }} role="dialog" aria-modal="true" aria-label="Permanently delete this requirement?"><div className="w-full max-w-[calc(100vw-2rem)] max-w-md bg-white dark:bg-[#182232] rounded-lg p-5 shadow-xl mx-2 sm:mx-auto text-[13px] leading-5 tracking-normal font-normal" onClick={(e) => e.stopPropagation()}><div className="flex gap-3 text-[13px] leading-5 tracking-normal font-normal"><div className="shrink-0 w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center text-[13px] leading-5 tracking-normal font-normal" aria-hidden="true"><AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 text-[13px] leading-5 tracking-normal font-normal" /></div><div className="flex-1 min-w-0 text-[13px] leading-5 tracking-normal font-normal"><h3 className="font-semibold text-slate-900 dark:text-white text-[13px] leading-5 tracking-normal font-normal">Permanently delete this requirement?</h3><p className="font-normal text-slate-400 dark:text-slate-400 mt-1.5 leading-relaxed text-[13px] leading-5 tracking-normal">This will permanently delete {displayName(itemToDelete)}. This cannot be undone, even from Trash.</p></div></div><div className="flex flex-col sm:flex-row gap-2 mt-5 justify-end text-[13px] leading-5 tracking-normal font-normal"><button onClick={() => { setShowPermanent(false); setItemToDelete(null); }} className="font-normal border border-slate-300 dark:border-slate-600 rounded-md px-3.5 py-2.5 min-h-[44px] hover:bg-slate-50 dark:hover:bg-slate-700 text-[13px] leading-5 tracking-normal">Cancel</button><button onClick={doPermanentDelete} disabled={deleting} className="font-normal bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-md px-3.5 py-2.5 min-h-[44px] text-[13px] leading-5 tracking-normal">{deleting ? 'Deleting...' : 'Delete forever'}</button></div></div></div>
      )}
    </div>
  );
}