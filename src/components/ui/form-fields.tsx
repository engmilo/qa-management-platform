'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

import Link from 'next/link';
import { Calendar, ChevronDown } from 'lucide-react';

// EXACT same classes as your working forms — copied, not changed
export const inputCls =
  'w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] rounded px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-nonefocus:border-[#276fbf] focus:ring-2 focus:ring-blue-500/20';

export const labelCls =
  'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

type Option = { value: string; label: string };

export function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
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
  const display = selected ? selected.label : (placeholder ?? 'Select');
  return (
    <FormField label={label}>
      <div ref={ref} className="relative">
        <button type="button" onClick={() => { if (!open && ref.current) { const r = ref.current.getBoundingClientRect(); setDropUp(r.bottom + 340 > window.innerHeight); } setOpen((v) => !v); }} className={`${inputCls} flex items-center justify-between text-left pr-10 cursor-pointer`}>
          <span className="truncate">{display}</span>
          <ChevronDown className="w-4 h-4 text-[#64748b] dark:text-[#64748b] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </button>
        {open && (
          <ul className={dropUp ? "absolute z-50 left-0 right-0 bottom-full mb-1 border border-[#d8dee4] dark:border-[#28374d] rounded shadow-lg py-1 bg-white dark:bg-[#1e293b] text-slate-900 dark:text-white" : "absolute z-50 left-0 right-0 top-full mt-1 border border-[#d8dee4] dark:border-[#28374d] rounded shadow-lg py-1 bg-white dark:bg-[#1e293b] text-slate-900 dark:text-white"}>
            {placeholder !== undefined && (
              <li onClick={() => { onChange(''); setOpen(false); }} className="px-3 py-2 text-sm cursor-pointer text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#2b3d51]">{placeholder}</li>
            )}
            {options.map((o) => (
              <li key={`${o.value}-${o.label}`} onClick={() => { onChange(o.value); setOpen(false); }} className={o.value === value ? "px-3 py-2 text-sm cursor-pointer bg-[#2563eb] text-white" : "px-3 py-2 text-sm cursor-pointer text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-[#2b3d51]"}>{o.label}</li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}

// Same calendar fix as Milestones: our own icon, native icon hidden in globals.css
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <FormField label={label}>
      <div className="relative">
        <input
          ref={inputRef}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} pr-11 relative dark:[color-scheme:dark] hide-native-picker`}
        />
        <button
          type="button"
          onClick={() => (inputRef.current as any)?.showPicker?.()}
          className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center border-l border-[#d8dee4] dark:border-[#28374d] text-slate-500 dark:text-white hover:text-white cursor-pointer bg-transparent"
          aria-label="Open calendar"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>
    </FormField>
  );
}

// Same buttons as your working forms: green Add + grey Cancel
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
  return (
    <div className="flex items-center gap-2 pt-2 border-t border-[#d8dee4] dark:border-[#28374d]">
      <Button variant="primary" disabled={saving}>
        {saving ? savingLabel : submitLabel}
      </Button>
      <Link
        href={cancelHref}
        className="bg-white dark:bg-[#1e2a3a] border border-[#d8dee4] dark:border-[#28374d] hover:bg-[#f5f7f9] dark:hover:bg-[#28374d]/70 text-slate-700 dark:text-[#64748b] text-sm font-normal px-4 py-2 rounded"
      >
        Cancel
      </Link>
    </div>
  );
}