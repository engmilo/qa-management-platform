'use client';

import { useEffect, useState } from 'react';

import en from '@/messages/en.json';
import fi from '@/messages/fi.json';

export type Locale = 'en' | 'fi';
export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export const locales: Locale[] = ['en', 'fi'];
export const defaultLocale: Locale = 'en';

const messages: Record<Locale, typeof en> = {
  en,
  fi,
};

export function getMessages(locale: Locale): typeof en {
  return messages[locale] || messages[defaultLocale];
}

export function getLocaleFromCookie(): Locale {
  if (typeof window === 'undefined') return defaultLocale;
  // 1. Explicit ?lang=fi|en in URL wins (e.g. /auth/login?lang=fi from Forgot/Signup).
  //    Persist it so refresh keeps it too.
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param && (locales as string[]).includes(param)) {
      document.cookie = `qa_locale=${param}; path=/; max-age=31536000; SameSite=Lax`;
      return param as Locale;
    }
  } catch {}
  // 2. Cookie
  const cookie = document.cookie
    .split('; ')
    .find(row => row.startsWith('qa_locale='));
  if (cookie) {
    const value = cookie.split('=')[1] as Locale;
    if (locales.includes(value)) return value;
  }
  return defaultLocale;
}

export function setLocaleCookie(locale: Locale): void {
  if (typeof window === 'undefined') return;
  document.cookie = `qa_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}

export function createTranslateFn(locale: Locale): TranslateFn {
  const t = getMessages(locale);

  const translate = (key: string | null | undefined, params?: Record<string, string | number>): string => {
    if (!key) return key ?? '';
    const keys = key.split('.');
    let value: unknown = t;
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = (value as Record<string, unknown>)[k];
      } else {
        return key;
      }
    }
    if (typeof value === 'string') {
      if (params) {
        return value.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
      }
      return value;
    }
    return key;
  };

  return translate;
}

export function useTranslation(locale?: Locale) {
  // Hydration-safe: server + client first render both use defaultLocale ('en').
  // Saved locale (cookie / ?lang=) is read only in useEffect, after mount,
  // so React never sees Server 'Sign up' vs Client 'Rekisteröidy'.
  const [currentLocale, setCurrentLocale] = useState<Locale>(locale || defaultLocale);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (locale) {
      setCurrentLocale(locale);
    } else {
      // getLocaleFromCookie() also persists ?lang= to the cookie (side-effect).
      // Doing it here (effect, not render) is safe.
      setCurrentLocale(getLocaleFromCookie());
    }
    setMounted(true);
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleCookie(next);
    setCurrentLocale(next);
  };

  return { t: createTranslateFn(currentLocale), locale: currentLocale, setLocale, mounted };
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