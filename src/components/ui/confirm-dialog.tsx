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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[0.125rem] p-4" onClick={onCancel} role="dialog" aria-modal="true" aria-label={title}>
      <div className="qmp-dialog w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-4 flex gap-3.5">
          <div className="qmp-dialog-icon">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="qmp-dialog-title">{title}</h2>
            <p className="qmp-dialog-message">{message}</p>
          </div>
        </div>
        <div className="px-6 pb-5 pt-1 flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={deleting} className="qmp-btn qmp-btn-secondary qmp-btn-lg">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={deleting} className="qmp-btn qmp-btn-danger qmp-btn-lg">
            {deleting ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
