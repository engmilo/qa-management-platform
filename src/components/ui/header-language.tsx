'use client';
import { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useTranslation, setLocaleCookie, type Locale } from '@/lib/i18n';

export function HeaderLanguage() {
  const { locale } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  if (!mounted) {
    return <div className="h-9 w-24 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232]" aria-hidden="true" />;
  }
  const label = locale === 'fi' ? 'Suomi' : 'English';
  const short = locale === 'fi' ? 'FI' : 'EN';
  const pick = (next: Locale) => { setLocaleCookie(next); window.location.reload(); };
  const btn = 'flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none';
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="Language" className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] px-2.5 text-[13px] font-normal text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none">
        <Globe className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">{label}</span>
        <span className="hidden">{short}</span>
        <ChevronDown className={`hidden sm:block h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-44 min-w-[11rem] whitespace-nowrap overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] shadow-lg">
          <button type="button" role="menuitem" onClick={() => pick('en')} className={btn}><span className="flex-1">English</span>{locale === 'en' && <Check className="h-4 w-4 shrink-0 text-[#667eea]" />}</button>
          <button type="button" role="menuitem" onClick={() => pick('fi')} className={btn}><span className="flex-1">Suomi</span>{locale === 'fi' && <Check className="h-4 w-4 shrink-0 text-[#667eea]" />}</button>
        </div>
      )}
    </div>
  );
}