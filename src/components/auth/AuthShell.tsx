'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { BrandMark } from '@/components/landing/BrandMark';
import { LanguageSelectorLanding } from '@/components/ui/language-selector';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

/**
 * Shared auth chrome for /login, /auth/login, /auth/signup and
 * /auth/forgot-password: animated backdrop, top bar (brand, back to home,
 * language) and the centred card slot with the copyright note underneath.
 */

export function AuthBackdrop() {
  return (
    <div className="qauth-bg" aria-hidden="true">
      <div className="qauth-orb qauth-orb-1" />
      <div className="qauth-orb qauth-orb-2" />
      <div className="qauth-orb qauth-orb-3" />
      <div className="qauth-grid" />
      <div className="qauth-stars" />
      <div className="qauth-noise" />
    </div>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="qauth">
      <AuthBackdrop />

      <div className="qauth-shell">
        <div className="qauth-topbar">
          <Link href="/" className="qauth-brand">
            <span className="qauth-brand-mark">
              <BrandMark size={38} />
            </span>
            <span className="qauth-brand-text">
              <strong>QMP</strong>
              <span>{t('landing.nav.brandTag')}</span>
            </span>
          </Link>

          <div className="qauth-topbar-right">
            <Link href="/" className="qauth-home-link" aria-label={t('auth.login.backHome')}>
              <ArrowLeft aria-hidden="true" />
              <span>{t('auth.login.backHome')}</span>
            </Link>
            <ThemeToggle />
            <LanguageSelectorLanding />
          </div>
        </div>

        <main className="qauth-main">
          <div className="qauth-card-wrap">
            <span className="qauth-card-aura" aria-hidden="true" />

            {children}

            <p className="qauth-footer-note">{t('landing.footer.rights')}</p>
          </div>
        </main>
      </div>
    </div>
  );
}

/** Missing-Supabase configuration state, shared by the auth screens. */
export function AuthMissing({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <div className="qauth">
      <AuthBackdrop />
      <main className="qauth-missing">
        <section className="qauth-card qauth-card-center" role="alert">
          <BrandMark size={44} />
          <h1 className="qauth-card-title">{title}</h1>
          <p className="qauth-error-text">{t('auth.supabaseNotConfigured')}</p>
          <Link href="/" className="qauth-home-link">
            <ArrowLeft aria-hidden="true" />
            <span>{t('auth.login.backHome')}</span>
          </Link>
        </section>
      </main>
    </div>
  );
}

/** Green confirmation panel used after Sign Up and Forgot Password submits. */
export function AuthSuccess({ children }: { children: ReactNode }) {
  return (
    <div className="qauth-success" role="status">
      <span className="qauth-success-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
      <p className="qauth-success-text">{children}</p>
    </div>
  );
}
