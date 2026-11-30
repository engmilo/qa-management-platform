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
      <div className="w-full max-w-md modern-card rounded-lg shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-4 flex gap-3">
          <div className="w-10 h-10 shrink-0 rounded-full bg-[var(--qa-primary)]/10 text-[var(--qa-primary)] dark:bg-[var(--qa-primary)]/90 dark:text-[var(--qa-primary)] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--qa-primary)] dark:text-[var(--qa-primary)]">{title}</h2>
            <p className="text-xs text-slate-500/80 dark:text-slate-400/80 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="px-5 pb-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={deleting} className="px-3.5 py-2 text-xs font-semibold rounded border border-[var(--qa-border)] dark:border-[var(--qa-border-dark)] bg-white dark:bg-[#182232] text-[var(--qa-muted)] dark:text-[var(--qa-muted-foreground)] hover:bg-[var(--qa-secondary)] disabled:opacity-50">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={deleting} className="px-3.5 py-2 text-xs font-semibold rounded bg-[var(--qa-primary)] hover:bg-[var(--qa-primary-hover)] disabled:opacity-50 text-white">
            {deleting ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

