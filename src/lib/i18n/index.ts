'use client';

import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import en from '@/messages/en.json';
import fi from '@/messages/fi.json';

export type Locale = 'en' | 'fi';
export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;
export type TranslateTextFn = (text: string, params?: Record<string, string | number>) => string;

export const locales: Locale[] = ['en', 'fi'];
export const defaultLocale: Locale = 'en';

const messages: Record<Locale, typeof en> = {
  en,
  fi,
};

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  mounted: boolean;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function getMessages(locale: Locale): typeof en {
  return messages[locale] || messages[defaultLocale];
}

export function getLocaleFromCookie(): Locale {
  if (typeof window === 'undefined') return defaultLocale;
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param && (locales as string[]).includes(param)) {
      document.cookie = `qa_locale=${param}; path=/; max-age=31536000; SameSite=Lax`;
      try { window.localStorage.setItem('qa_locale', param); } catch {}
      return param as Locale;
    }
  } catch {}
  const cookie = document.cookie
    .split('; ')
    .find(row => row.startsWith('qa_locale='));
  if (cookie) {
    const value = cookie.split('=')[1] as Locale;
    if (locales.includes(value)) return value;
  }
  try {
    const stored = window.localStorage.getItem('qa_locale') as Locale | null;
    if (stored && locales.includes(stored)) return stored;
  } catch {}
  return defaultLocale;
}

export function setLocaleCookie(locale: Locale): void {
  if (typeof window === 'undefined') return;
  document.cookie = `qa_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  try { window.localStorage.setItem('qa_locale', locale); } catch {}
  document.documentElement.lang = locale;
}

function interpolate(value: string, params?: Record<string, string | number>): string {
  if (!params) return value;
  return value
    .replace(/\{\{(\w+)\}\}/g, (_, k) => String(params[k] ?? ''))
    .replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
}

function lookupKey(locale: Locale, key: string): string | undefined {
  let value: unknown = getMessages(locale);
  for (const k of key.split('.')) {
    if (value && typeof value === 'object' && k in value) {
      value = (value as Record<string, unknown>)[k];
    } else {
      return undefined;
    }
  }
  return typeof value === 'string' ? value : undefined;
}

export function createTranslateFn(locale: Locale): TranslateFn {
  return (key: string | null | undefined, params?: Record<string, string | number>): string => {
    if (!key) return key ?? '';
    const value = lookupKey(locale, key) ?? lookupKey(defaultLocale, key) ?? key;
    return interpolate(value, params);
  };
}

/**
 * Translate an authenticated-UI source string through the `ui` section of the
 * existing message catalogs. English source text is the catalog key; missing
 * entries fall back to the source text instead of showing a raw key.
 */
export function createTranslateTextFn(locale: Locale): TranslateTextFn {
  return (text: string, params?: Record<string, string | number>): string => {
    if (!text) return text;
    const catalog = (getMessages(locale) as unknown as { ui?: Record<string, string> }).ui;
    const fallback = (getMessages(defaultLocale) as unknown as { ui?: Record<string, string> }).ui;
    return interpolate(catalog?.[text] ?? fallback?.[text] ?? text, params);
  };
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const initial = getLocaleFromCookie();
    setLocaleState(initial);
    document.documentElement.lang = initial;
    setMounted(true);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'qa_locale') return;
      const next = event.newValue as Locale | null;
      if (next && locales.includes(next)) {
        setLocaleState(next);
        document.documentElement.lang = next;
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<LocaleContextValue>(() => ({
    locale,
    mounted,
    setLocale: (next: Locale) => {
      setLocaleCookie(next);
      setLocaleState(next);
    },
  }), [locale, mounted]);

  return createElement(LocaleContext.Provider, { value }, children);
}

export function useTranslation(locale?: Locale) {
  const context = useContext(LocaleContext);
  const [localLocale, setLocalLocale] = useState<Locale>(locale || defaultLocale);
  const [localMounted, setLocalMounted] = useState(false);

  useEffect(() => {
    if (context) return;
    if (locale) {
      setLocalLocale(locale);
    } else {
      setLocalLocale(getLocaleFromCookie());
    }
    setLocalMounted(true);
  }, [context, locale]);

  const currentLocale = locale || context?.locale || localLocale;
  const setLocale = (next: Locale) => {
    setLocaleCookie(next);
    setLocalLocale(next);
    context?.setLocale(next);
  };

  return {
    t: createTranslateFn(currentLocale),
    tx: createTranslateTextFn(currentLocale),
    locale: currentLocale,
    setLocale,
    mounted: context?.mounted ?? localMounted,
  };
}

export function formatDate(date: Date | string, locale: Locale): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };
  return d.toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US', options);
}

export function formatDateTime(date: Date | string, locale: Locale): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return d.toLocaleDateString(locale === 'fi' ? 'fi-FI' : 'en-US', options);
}

export function formatNumber(num: number, locale: Locale): string {
  return num.toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US');
}
