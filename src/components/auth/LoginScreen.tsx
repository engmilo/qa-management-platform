'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { BrandMark } from '@/components/landing/BrandMark';
import { LanguageSelectorLanding } from '@/components/ui/language-selector';

/**
 * Shared login experience for `/login` and `/auth/login`.
 * Authentication behaviour is unchanged: Supabase password sign-in, session
 * check redirect to /dashboard and error toasts. Only the presentation is new.
 */

function AuthBackdrop() {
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

export function LoginScreen() {
  const { t, locale } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router, supabase]);

  if (!supabase) {
    return (
      <div className="qauth">
        <AuthBackdrop />
        <main className="qauth-missing">
          <section className="qauth-card qauth-card-center" role="alert">
            <BrandMark size={44} />
            <h1 className="qauth-card-title">{t('auth.signIn')}</h1>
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      router.replace('/dashboard');
    }
  };

  const points = ['auth.login.point1', 'auth.login.point2', 'auth.login.point3'] as const;
  const previewStats = [
    { key: 'passed', label: 'testRuns.passed', value: 13 },
    { key: 'failed', label: 'testRuns.failed', value: 2 },
    { key: 'blocked', label: 'testRuns.blocked', value: 1 },
    { key: 'notRun', label: 'testRuns.notRun', value: 8 },
  ] as const;

  return (
    <div className="qauth">
      <AuthBackdrop />

      <div className="qauth-shell">
        <aside className="qauth-brand-panel">
          <Link href="/" className="qauth-brand">
            <span className="qauth-brand-mark">
              <BrandMark size={42} />
            </span>
            <span className="qauth-brand-text">
              <strong>QMP</strong>
              <span>{t('landing.nav.brandTag')}</span>
            </span>
          </Link>

          <div className="qauth-brand-copy">
            <span className="qauth-eyebrow">
              <span className="qauth-pulse" aria-hidden="true" />
              {t('auth.login.eyebrow')}
            </span>
            <p className="qauth-headline">{t('auth.login.brandHeadline')}</p>
            <p className="qauth-brand-sub">{t('auth.login.brandSubtitle')}</p>

            <div className="qauth-preview" aria-hidden="true">
              <div className="qauth-preview-head">
                <span className="qauth-preview-icon">
                  <Activity />
                </span>
                <div className="qauth-preview-title">
                  <strong>{t('landing.showcase.mock.run1')}</strong>
                  <span>{t('landing.showcase.mock.runMeta')}</span>
                </div>
                <span className="qauth-preview-status">
                  <i />
                  {t('landing.showcase.mock.runInProgress')}
                </span>
              </div>

              <div className="qauth-preview-progress">
                <div className="qauth-preview-progress-row">
                  <span>{t('landing.showcase.mock.executed', { done: 16, total: 24 })}</span>
                  <b>67%</b>
                </div>
                <div className="qauth-progress">
                  <i style={{ width: '67%' }} />
                </div>
              </div>

              <div className="qauth-preview-stats">
                {previewStats.map((stat) => (
                  <span key={stat.key} className={`qauth-pill qauth-pill-${stat.key}`}>
                    <i />
                    {t(stat.label)}
                    <b>{stat.value}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <ul className="qauth-points">
            {points.map((key) => (
              <li key={key}>
                <span className="qauth-point-check" aria-hidden="true">
                  <Check />
                </span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </aside>

        <main className="qauth-main">
          <div className="qauth-main-top">
            <Link href="/" className="qauth-brand qauth-mobile-brand">
              <span className="qauth-brand-mark">
                <BrandMark size={36} />
              </span>
              <span className="qauth-brand-text">
                <strong>QMP</strong>
                <span>{t('landing.nav.brandTag')}</span>
              </span>
            </Link>

            <div className="qauth-main-top-right">
              <Link href="/" className="qauth-home-link" aria-label={t('auth.login.backHome')}>
                <ArrowLeft aria-hidden="true" />
                <span>{t('auth.login.backHome')}</span>
              </Link>
              <LanguageSelectorLanding />
            </div>
          </div>

          <div className="qauth-card-wrap">
            <span className="qauth-card-aura" aria-hidden="true" />

            <section className="qauth-card" aria-labelledby="qauth-title">
              <header className="qauth-card-head">
                <p className="qauth-card-kicker">
                  <span className="qauth-card-kicker-dot" aria-hidden="true" />
                  {t('auth.login.welcome')}
                </p>
                <h1 id="qauth-title" className="qauth-card-title">
                  {t('auth.login.title')}
                </h1>
                <p className="qauth-card-desc">{t('auth.login.subtitle')}</p>
              </header>

              <form onSubmit={handleLogin} className="qauth-form">
                <div className="qauth-field">
                  <label htmlFor="qauth-email" className="qauth-label">
                    {t('auth.email')}
                  </label>
                  <div className="qauth-input-wrap">
                    <Mail className="qauth-input-icon" aria-hidden="true" />
                    <input
                      id="qauth-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('auth.emailPlaceholder')}
                      className="qauth-input"
                    />
                  </div>
                </div>

                <div className="qauth-field">
                  <div className="qauth-label-row">
                    <label htmlFor="qauth-password" className="qauth-label">
                      {t('auth.password')}
                    </label>
                    <Link
                      href={'/auth/forgot-password?lang=' + locale}
                      className="qauth-inline-link"
                    >
                      {t('auth.forgotPassword')}
                    </Link>
                  </div>
                  <div className="qauth-input-wrap has-toggle">
                    <Lock className="qauth-input-icon" aria-hidden="true" />
                    <input
                      id="qauth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('auth.passwordPlaceholder')}
                      className="qauth-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="qauth-eye"
                      aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                      aria-pressed={showPassword}
                      title={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" />
                      ) : (
                        <Eye aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading}
                  className="qauth-submit"
                >
                  {loading ? (
                    <>
                      <Loader2 className="qauth-spin" aria-hidden="true" />
                      <span>{t('auth.signingIn')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('auth.signIn')}</span>
                      <ArrowRight className="qauth-submit-arrow" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <p className="qauth-switch">
                <span>{t('auth.noAccount')}</span>{' '}
                <Link
                  href={'/auth/signup?lang=' + locale}
                  className="qauth-switch-link"
                >
                  {t('auth.createOne')}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </p>
            </section>

            <p className="qauth-footer-note">{t('landing.footer.rights')}</p>
          </div>
        </main>
      </div>
    </div>
  );
}
