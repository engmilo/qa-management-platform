"use client";
import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Trash2 } from 'lucide-react';

interface TrashedItem {
  id: string;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  code?: string | null;
  key?: string | null;
  deleted_at?: string | null;
}

export default function MilestonesTrashPage() {
  const { tx, locale } = useTranslation();
  const [items, setItems] = useState<TrashedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [restoringId, setRestoringId] = useState('');
  const [showPermanent, setShowPermanent] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<TrashedItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const displayName = (x: TrashedItem) => x.name || x.title || tx('Untitled');
  const secondValue = (x: TrashedItem) => x.description || '-';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/milestones?trash=true', { cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not load Trash.');
      const list = j.milestones ?? j.data ?? j.items;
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
      const res = await fetch(`/api/milestones/${item.id}/restore`, { method: 'POST' });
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
      const res = await fetch(`/api/milestones/${itemToDelete.id}?permanent=true`, { method: 'DELETE' });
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
            <Link href="/milestones" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">{tx('← Milestones')}</Link>
            <div className="flex items-center gap-2.5 mt-2">
              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-[#667eea]" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">{tx('Trash')}</h1>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{tx('Deleted milestones. Restore them, or permanently delete them.')}</p>
              </div>
            </div>
            {flash && <div className="mt-4 w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5">{flash}</div>}
            {error && <div className="mt-4 w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5">{tx(error)}</div>}
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-4">
              <div className="overflow-x-auto"><table className="w-full text-xs font-normal" style={{ minWidth: 720 }}>
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1a2639] text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{tx('Name')}</th>
                    <th className="px-4 py-2.5">{tx('Description')}</th>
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
      <ConfirmDialog
        open={showPermanent}
        title={tx('Permanently delete this milestone?')}
        message={itemToDelete ? `${tx('This will permanently delete')} ${displayName(itemToDelete)}. ${tx('This cannot be undone, even from Trash.')}` : tx('This cannot be undone, even from Trash.')}
        confirmLabel={tx('Delete forever')}
        deleting={deleting}
        onConfirm={doPermanentDelete}
        onCancel={() => { setShowPermanent(false); setItemToDelete(null); }}
      />
    </div>
  );
}