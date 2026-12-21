'use client';
import { Globe } from 'lucide-react';
import { useTranslation, type Locale } from '@/lib/i18n';

export function HeaderLanguage() {
  const { locale, setLocale, tx } = useTranslation();
  const option = (value: Locale, label: string) => (
    <button
      type="button"
      onClick={() => setLocale(value)}
      aria-pressed={locale === value}
      aria-label={value === 'fi' ? 'Suomi' : 'English'}
      className={`rounded-md px-1.5 py-1 text-[0.75rem] font-semibold leading-none transition-colors ${locale === value ? 'bg-[var(--app-accent)] text-white' : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label={tx('Language')} className="flex h-9 shrink-0 items-center gap-0.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-1.5">
      <Globe className="mr-0.5 hidden h-4 w-4 shrink-0 text-[var(--app-muted)] sm:block" aria-hidden="true" />
      {option('en', 'EN')}
      <span aria-hidden="true" className="text-[var(--app-muted)]">|</span>
      {option('fi', 'FI')}
    </div>
  );
}
