'use client';

import { useEffect, useRef, useState } from 'react';


import Link from 'next/link';
import { Calendar, ChevronDown } from 'lucide-react';

// EXACT same classes as your working forms — copied, not changed
export const inputCls =
  'w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded px-3 py-1.5 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#276fbf]';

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
        <button type="button" onClick={() => { setDropUp(false); setOpen((v) => !v); }} className={`${inputCls} flex items-center justify-between text-left pr-10 cursor-pointer`}>
          <span className="truncate">{display}</span>
          <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-300 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </button>
        {open && (
          <ul className={dropUp ? "absolute z-50 left-0 right-0 bottom-full mb-1 border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#182232] text-slate-900 dark:text-white rounded shadow-lg py-1" : "absolute z-50 left-0 right-0 top-full mt-1 border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#182232] text-slate-900 dark:text-white rounded shadow-lg py-1"} >
            {placeholder !== undefined && (
              <li onClick={() => { onChange(''); setOpen(false); }} className="px-3 py-2 text-[13px] cursor-pointer text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#28374d]">{placeholder}</li>
            )}
            {options.map((o) => (
              <li key={`${o.value}-${o.label}`} onClick={() => { onChange(o.value); setOpen(false); }} className={o.value === value ? "px-3 py-2 text-[13px] cursor-pointer bg-[#cfe6ff] dark:bg-[#1f2c3f] text-slate-900 dark:text-white" : "px-3 py-2 text-[13px] cursor-pointer text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-[#28374d]"}>{o.label}</li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}

// Same calendar fix as Milestones: our own icon, native icon hidden in globals.css
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const dateRef = useRef<HTMLInputElement>(null);
  const display = value ? new Date(value + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
  return (
    <FormField label={label}>
      <div className="relative min-w-0 w-full max-w-full overflow-hidden">
        <input type="text" readOnly value={display} placeholder="dd/mm/yyyy" onClick={() => dateRef.current?.showPicker?.()} className={`${inputCls} pr-10 relative min-w-0 max-w-full truncate cursor-pointer`} />
        <input ref={dateRef} type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-300 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
    <div className="flex items-center gap-2 pt-2 border-t border-[#e2e8f0] dark:border-[#28374d]">
      <button
        type="submit"
        disabled={saving}
        className="bg-[#667eea] hover:bg-[#5a6fd6] text-white text-[13px] font-semibold px-4 py-2 rounded disabled:opacity-50 lg:leading-5 lg:tracking-normal lg:font-normal"
      >
        {saving ? savingLabel : submitLabel}
      </button>
      <Link
        href={cancelHref}
        className="bg-white dark:bg-[#1e2a3a] border border-[#d8dee4] dark:border-[#28374d] hover:bg-slate-50 dark:hover:bg-[#28374d] text-slate-700 dark:text-slate-200 text-[13px] font-normal px-4 py-2 rounded lg:leading-5 lg:tracking-normal"
      >
        Cancel
      </Link>
    </div>
  );
}