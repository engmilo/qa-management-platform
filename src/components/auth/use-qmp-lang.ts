'use client';
import { useEffect, useState } from 'react';

// Single source of truth for the FI/EN choice made on the landing page.
// Reads every place the landing page could have saved it, normalised to 'fi' | 'en'.
// - ?lang=fi / ?locale=fi in the URL
// - localStorage: qmp-lang, qmp-language, language, locale, lang
// - cookie: same keys
// Values are lower-cased before checking, so 'FI', 'fi', 'fi-FI' all count as Finnish.
function readLang(): 'fi' | 'en' {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang') || params.get('locale');
    if (urlLang?.toLowerCase().startsWith('fi')) return 'fi';
    if (urlLang?.toLowerCase().startsWith('en')) return 'en';
    for (const k of ['qmp-lang', 'qmp-language', 'language', 'locale', 'lang']) {
      const v = window.localStorage.getItem(k);
      if (v?.toLowerCase().startsWith('fi')) return 'fi';
      if (v?.toLowerCase().startsWith('en')) return 'en';
    }
    const m = (document.cookie || '').match(/(?:qmp-lang|qmp-language|language|locale|lang)=([^;]+)/i);
    if (m?.[1]) {
      const c = decodeURIComponent(m[1]).toLowerCase();
      if (c.startsWith('fi')) return 'fi';
      if (c.startsWith('en')) return 'en';
    }
  } catch {
    // storage / cookies blocked — fall back to English
  }
  return 'en';
}

export function useQmpLang(): 'fi' | 'en' {
  const [lang, setLang] = useState<'fi' | 'en'>('en');
  useEffect(() => {
    setLang(readLang());
    const onStorage = () => setLang(readLang());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return lang;
}
