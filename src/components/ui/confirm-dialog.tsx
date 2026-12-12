'use client';
import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  deleting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', cancelLabel = 'Cancel', deleting = false, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel} role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-[calc(100vw-2rem)] max-w-md bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-lg shadow-xl overflow-hidden mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-4 flex gap-3">
          <div className="w-10 h-10 shrink-0 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[13px] leading-5 tracking-normal font-semibold text-slate-900 dark:text-white">{title}</h2>
            <p className="text-[13px] leading-5 tracking-normal text-slate-500 dark:text-slate-400 mt-1">{message}</p>
          </div>
        </div>
        <div className="px-5 pb-5 flex flex-col sm:flex-row justify-end gap-2">
 <button type="button" onClick={onConfirm} disabled={deleting} className="px-3.5 py-2 text-[13px] leading-5 tracking-normal font-normal rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white min-h-[40px] min-w-[80px] sm:min-w-0 order-1 sm:order-2">
            {deleting ? 'Deleting...' : confirmLabel}
          </button>
 <button type="button" onClick={onCancel} disabled={deleting} className="px-3.5 py-2 text-[13px] leading-5 tracking-normal font-normal rounded-xl border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#182232] text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-50 min-h-[40px] min-w-[80px] sm:min-w-0 order-2 sm:order-1">
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}