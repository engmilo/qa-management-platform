"use client";
import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { AlertTriangle, Trash2 } from 'lucide-react';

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
  const { tx, locale } = useTranslation();
  const [items, setItems] = useState<TrashedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [showPermanent, setShowPermanent] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<TrashedItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const displayName = (x: TrashedItem) => x.title || x.name || (x as any).summary || tx('Untitled');
  const secondValue = (x: TrashedItem) => (x as any).req_key || x.key || x.code || (x as any).requirement_key || (x as any).defect_key || (x as any).test_case_key || (x as any).test_plan_key || (x as any).test_run_key || '-';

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
      setFlash(`${tx('Restored')} ${displayName(item)}.`);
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
      setFlash(`${tx('Permanently deleted')} ${displayName(itemToDelete)}.`);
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
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <Link href="/requirements" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Requirements')}</Link>
            <div className="flex items-center gap-2.5 mt-2">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Trash')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Deleted requirements. Restore them, or permanently delete them.')}</p>
              </div>
            </div>
            {flash && <div className="mt-4 w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5">{flash}</div>}
            {error && <div className="mt-4 w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5">{tx(error)}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-4">
              <div className="overflow-x-auto"><table className="w-full text-xs font-normal" style={{ minWidth: 720 }}>
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Name')}</th>
                    <th className="px-4 py-2.5">{tx('Key')}</th>
                    <th className="px-4 py-2.5">{tx('Deleted')}</th>
                    <th className="w-[14.375rem] whitespace-nowrap text-left px-4 py-2.5">{tx('Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((x) => (
                    <tr key={x.id} className="border-t border-slate-200 dark:border-slate-700/50">
                      <td className="px-4 py-3 text-sm font-normal text-slate-900 dark:text-white">{displayName(x)}</td>
                      <td className="px-4 py-3">{secondValue(x)}</td>
                      <td className="px-4 py-3">{x.deleted_at ? new Date(x.deleted_at).toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US') : '-'}</td>
                      <td className="text-left px-4 py-3">
                        <div className="flex gap-2 whitespace-nowrap justify-start">
                          <button onClick={() => restore(x)} disabled={restoringId === x.id} className="text-xs font-normal bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0">{restoringId === x.id ? tx('Restoring...') : tx('Restore')}</button>
                          <button onClick={() => { setItemToDelete(x); setShowPermanent(true); }} className="font-normal bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-xl px-3 py-1.5 whitespace-nowrap shrink-0 text-[0.8125rem] leading-5 tracking-normal">{tx('Delete forever')}</button>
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
      {showPermanent && itemToDelete && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[0.125rem] p-4" onClick={() => { setShowPermanent(false); setItemToDelete(null); }} role="dialog" aria-modal="true" aria-label={tx('Permanently delete this requirement?')}><div className="qmp-dialog w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}><div className="flex gap-3 text-[0.8125rem] leading-5 tracking-normal font-normal"><div className="qmp-dialog-icon" aria-hidden="true"><AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" /></div><div className="flex-1 min-w-0 text-[0.8125rem] leading-5 tracking-normal font-normal"><h3 className="qmp-dialog-title">{tx('Permanently delete this requirement?')}</h3><p className="qmp-dialog-message">{tx('This will permanently delete')} {displayName(itemToDelete)}{tx('. This cannot be undone, even from Trash.')}</p></div></div><div className="flex flex-col sm:flex-row gap-2 mt-5 justify-end text-[0.8125rem] leading-5 tracking-normal font-normal"><button onClick={doPermanentDelete} disabled={deleting} className="qmp-btn qmp-btn-danger">{deleting ? 'Deleting...' : tx('Delete forever')}</button><button onClick={() => { setShowPermanent(false); setItemToDelete(null); }} className="qmp-btn qmp-btn-secondary">{tx('Cancel')}</button></div></div></div>
      )}
    </div>
  );
}