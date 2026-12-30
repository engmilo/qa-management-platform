'use client';
import { useTranslation, type Locale } from '@/lib/i18n';

export function HeaderLanguage({ compact }: { compact?: boolean }) {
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

  if (compact) {
    return (
      <div role="group" aria-label={tx('Language')} className="flex items-center gap-0.5">
        {option('en', 'EN')}
        <span aria-hidden="true" className="text-[var(--app-muted)] mx-0.5">|</span>
        {option('fi', 'FI')}
      </div>
    );
  }

  return (
    <div role="group" aria-label={tx('Language')} className="flex h-9 shrink-0 items-center gap-0.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-1.5">
      <span className="hidden sm:mr-0.5 sm:block h-4 w-4 shrink-0 text-[var(--app-muted)]" aria-hidden="true">🌐</span>
      {option('en', 'EN')}
      <span aria-hidden="true" className="text-[var(--app-muted)]">|</span>
      {option('fi', 'FI')}
    </div>
  );
}
