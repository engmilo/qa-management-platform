import { usePathname } from 'next/navigation';
'use client';

import { useState, useEffect } from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { useTranslation, type Locale, setLocaleCookie } from '@/lib/i18n';

export function LanguageSelector() {
  const { t, locale } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLocaleChange = (newLocale: Locale) => {
    setLocaleCookie(newLocale);
    window.location.reload();
  };

  if (!mounted) {
    return (
      <div className="relative inline-block">
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-normal text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors"
          aria-label={t('navigation.language')}
        >
          <Globe className="w-4 h-4" />
          <span>{locale === 'fi' ? 'Suomi' : 'English'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-normal text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors"
        aria-label={t('navigation.language')}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <Globe className="w-4 h-4" />
        <span>{locale === 'fi' ? 'Suomi' : 'English'}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-32 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-lg py-1 z-50">
          {locales.map((l) => (
            <button
              key={l}
              onClick={() => handleLocaleChange(l)}
              className={`w-full px-3 py-2 text-left text-xs font-normal transition-colors ${
                locale === l
                  ? 'bg-[#667eea]/10 text-[#667eea] dark:text-[#a5b4fc]'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2a3a]'
              }`}
              role="option"
              aria-selected={locale === l}
            >
              {l === 'fi' ? 'Suomi' : 'English'}
            </button>
          ))}
        </div>
      )}

      {/* Close on outside click */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

const locales: Locale[] = ['en', 'fi'];

export function LanguageSelectorSimple() {
  const { t, locale } = useTranslation();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLocaleChange = (newLocale: Locale) => {
    setLocaleCookie(newLocale);
    window.location.reload();
  };

  if (!mounted) {
    return null;
  }

  const isActive = pathname === '/settings' || pathname?.startsWith('/settings/');
  const wrapCls = isActive ? "relative flex items-center w-full rounded-lg bg-[#667eea] text-white min-h-11 lg:min-h-0 lg:h-9 px-2.5 cursor-pointer" : "relative flex items-center w-full rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white min-h-11 lg:min-h-0 lg:h-9 px-2.5 cursor-pointer";
  const selectCls = isActive ? "w-full pl-9 pr-8 bg-transparent text-white text-[13px] font-normal focus:outline-none cursor-pointer appearance-none" : "w-full pl-9 pr-8 bg-transparent text-slate-700 dark:text-slate-300 text-[13px] font-normal focus:outline-none cursor-pointer appearance-none";
  const iconCls = isActive ? "absolute top-1/2 -translate-y-1/2 w-4 h-4 shrink-0 pointer-events-none text-white" : "absolute top-1/2 -translate-y-1/2 w-4 h-4 shrink-0 pointer-events-none text-slate-700 dark:text-slate-300";

  return (
    <div className={wrapCls}>
      <Globe className={iconCls + " left-2.5"} />
      <select
        value={locale}
        onChange={(e) => handleLocaleChange(e.target.value as Locale)}
        className={selectCls}
        style={{ colorScheme: 'light', backgroundColor: 'inherit' }}
        aria-label={t('navigation.language')}
      >
        <option value="en" className="text-slate-700 bg-white">English</option>
        <option value="fi" className="text-slate-700 bg-white">Suomi</option>
      </select>
      <ChevronDown className={iconCls + " right-2.5"} />
    </div>
  );
}
export function LanguageSelectorButton() {
  const { t, locale } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLocaleChange = (newLocale: Locale) => {
    setLocaleCookie(newLocale);
    window.location.reload();
  };

  if (!mounted) {
    return null;
  }

  return (
    <button
      onClick={() => handleLocaleChange(locale === 'en' ? 'fi' : 'en')}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-normal text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors"
      aria-label={t('navigation.language')}
    >
      <Globe className="w-4 h-4" />
      <span>{locale === 'fi' ? 'Suomi' : 'English'}</span>
    </button>
  );
}

export function LanguageSelectorLanding() {
  const { t, locale } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLocaleChange = (newLocale: Locale) => {
    setLocaleCookie(newLocale);
    window.location.reload();
  };

  if (!mounted) {
    return null;
  }

  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        handleLocaleChange(locale === 'en' ? 'fi' : 'en');
      }}
      className="flex flex-1 min-w-0 h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/60 px-2.5 text-sm font-normal text-white hover:bg-white/10 transition-colors"
      aria-label={t('navigation.language')}
    >
      <Globe className="w-4 h-4" />
      <span>{locale === 'fi' ? 'Suomi' : 'English'}</span>
    </a>
  );
}
