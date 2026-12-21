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
    return <div className="h-9 w-24 shrink-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)]" aria-hidden="true" />;
  }
  const label = locale === 'fi' ? 'Suomi' : 'English';
  const short = locale === 'fi' ? 'FI' : 'EN';
  const pick = (next: Locale) => { setLocaleCookie(next); window.location.reload(); };
  const btn = 'qmp-menu-item';
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="Language" className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 text-[0.8125rem] font-medium text-[var(--app-text-2)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus:outline-none">
        <Globe className="h-4 w-4 shrink-0 text-[var(--app-muted)]" />
        <span className="hidden sm:inline">{label}</span>
        <span className="hidden">{short}</span>
        <ChevronDown className={`hidden sm:block h-3.5 w-3.5 shrink-0 text-[var(--app-muted)] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="qmp-menu absolute right-0 top-full z-50 mt-2 w-44 min-w-[11rem] whitespace-nowrap overflow-hidden">
          <button type="button" role="menuitem" onClick={() => pick('en')} className={btn}><span className="flex-1">English</span>{locale === 'en' && <Check className="h-4 w-4 shrink-0 text-[var(--app-accent-text)]" />}</button>
          <button type="button" role="menuitem" onClick={() => pick('fi')} className={btn}><span className="flex-1">Suomi</span>{locale === 'fi' && <Check className="h-4 w-4 shrink-0 text-[var(--app-accent-text)]" />}</button>
        </div>
      )}
    </div>
  );
}
