'use client';

import { Globe } from 'lucide-react';
import { useTranslation, type Locale } from '@/lib/i18n';

function LanguageCodes({ className = '' }: { className?: string }) {
  const { t, locale, setLocale } = useTranslation();
  const option = (value: Locale, label: string) => (
    <button
      type="button"
      onClick={() => setLocale(value)}
      aria-pressed={locale === value}
      aria-label={value === 'fi' ? 'Suomi' : 'English'}
      className={locale === value ? 'is-active' : undefined}
      style={locale === value ? { fontWeight: 700, opacity: 1 } : { opacity: 0.55 }}
    >
      {label}
    </button>
  );
  return (
    <span role="group" aria-label={t('navigation.language')} className={className}>
      {option('en', 'EN')}
      <span aria-hidden="true">|</span>
      {option('fi', 'FI')}
    </span>
  );
}

export function LanguageSelector() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-normal text-slate-700 dark:text-slate-200">
      <Globe className="w-4 h-4" aria-hidden="true" />
      <LanguageCodes className="inline-flex items-center gap-1" />
    </span>
  );
}

export function LanguageSelectorSimple() {
  return (
    <div className="relative flex items-center w-full rounded-lg text-slate-700 dark:text-slate-300 min-h-11 lg:min-h-0 lg:h-9 px-2.5">
      <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
      <LanguageCodes className="ml-2 inline-flex items-center gap-1 text-[0.8125rem]" />
    </div>
  );
}

export function LanguageSelectorButton() {
  return <LanguageSelector />;
}

/**
 * Landing/auth language switch: direct EN | FI codes, instant switching via
 * LocaleProvider, persisted in the `qa_locale` cookie. Styled by the landing
 * and auth `qmp-lang` classes.
 */
export function LanguageSelectorLanding() {
  const { t } = useTranslation();
  return (
    <div className="qmp-lang" title={t('landing.nav.switchLanguage')}>
      <Globe aria-hidden="true" />
      <LanguageCodes className="inline-flex items-center gap-1" />
    </div>
  );
}
