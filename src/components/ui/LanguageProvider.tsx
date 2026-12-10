'use client';

import { LanguageSelectorSimple } from '@/components/ui/language-selector';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <LanguageSelectorSimple />
    </>
  );
}