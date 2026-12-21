'use client';

import { useEffect, useRef, useState } from 'react';

import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { Calendar, ChevronDown } from 'lucide-react';

export const inputCls =
  'w-full h-9 rounded-[0.625rem] border border-[var(--app-input-border)] bg-[var(--app-input-bg)] px-3 text-[0.8125rem] text-[var(--app-text)] shadow-[var(--app-inset)] placeholder:text-[var(--app-muted)] transition-colors hover:border-[var(--app-input-border-hover)] focus:outline-none focus:border-[var(--app-focus-border)] focus:ring-[0.1875rem] focus:ring-[var(--app-accent-ring)]';

export const labelCls =
  'block text-[0.78125rem] font-medium text-[var(--app-text-2)] mb-1.5';

type Option = { value: string; label: string };

export function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  const { tx } = useTranslation();
  return (
    <div>
      <label className={labelCls}>{tx(label)}</label>
      {children}
    </div>
  );
}

export function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
}) {
  const { tx } = useTranslation();
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);
  const selected = options.find((o) => o.value === value);
  const display = tx(selected ? selected.label : (placeholder ?? 'Select'));
  return (
    <FormField label={label}>
      <div ref={ref} className="relative">
        <button type="button" onClick={() => { setDropUp(false); setOpen((v) => !v); }} className={`${inputCls} flex items-center justify-between text-left pr-10 cursor-pointer`}>
          <span className="truncate">{display}</span>
          <ChevronDown className="w-4 h-4 text-[var(--app-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </button>
        {open && (
          <ul className={`qmp-menu absolute z-50 left-0 right-0 ${dropUp ? 'bottom-full mb-1' : 'top-full mt-1'} max-h-60 overflow-y-auto p-1`}>
            {placeholder !== undefined && (
              <li onClick={() => { onChange(''); setOpen(false); }} className="px-2.5 py-2 text-[0.8125rem] rounded-lg cursor-pointer text-[var(--app-muted)] hover:bg-[var(--app-hover)]">{tx(placeholder)}</li>
            )}
            {options.map((o) => (
              <li key={`${o.value}-${o.label}`} onClick={() => { onChange(o.value); setOpen(false); }} className={o.value === value ? "px-2.5 py-2 text-[0.8125rem] rounded-lg cursor-pointer bg-[var(--app-accent-soft)] text-[var(--app-accent-text)] font-medium" : "px-2.5 py-2 text-[0.8125rem] rounded-lg cursor-pointer text-[var(--app-text)] hover:bg-[var(--app-hover)]"}>{tx(o.label)}</li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}

// Same calendar fix as Milestones: our own icon, native icon hidden in globals.css
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { tx, locale } = useTranslation();
  const dateRef = useRef<HTMLInputElement>(null);
  const display = value ? new Date(value + "T00:00:00").toLocaleDateString(locale === "fi" ? "fi-FI" : "en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
  return (
    <FormField label={label}>
      <div className="relative min-w-0 w-full max-w-full overflow-hidden">
        <input type="text" readOnly value={display} placeholder={tx("dd/mm/yyyy")} onClick={() => dateRef.current?.showPicker?.()} className={`${inputCls} pr-10 relative min-w-0 max-w-full truncate cursor-pointer`} />
        <input ref={dateRef} type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={tx(label)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        <Calendar className="w-4 h-4 text-[var(--app-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </FormField>
  );
}

export function FormActions({
  submitLabel,
  saving,
  savingLabel,
  cancelHref,
}: {
  submitLabel: string;
  saving: boolean;
  savingLabel: string;
  cancelHref: string;
}) {
  const { tx } = useTranslation();
  return (
    <div className="flex items-center gap-2 pt-4 border-t border-[var(--app-border)]">
      <button
        type="submit"
        disabled={saving}
        className="qmp-btn qmp-btn-primary"
      >
        {saving ? tx(savingLabel) : tx(submitLabel)}
      </button>
      <Link
        href={cancelHref}
        className="qmp-btn qmp-btn-secondary"
      >
        {tx('Cancel')}
      </Link>
    </div>
  );
}
