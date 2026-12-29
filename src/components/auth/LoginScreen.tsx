'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { AuthMissing, AuthShell } from '@/components/auth/AuthShell';
import { DemoLoginButton } from '@/components/auth/DemoLoginButton';

/**
 * Shared login experience for `/login` and `/auth/login`.
 * Authentication behaviour is unchanged: Supabase password sign-in, session
 * check redirect to /dashboard and error toasts. Only the presentation is new.
 */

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
    return <AuthMissing title={t('auth.signIn')} />;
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

  return (
    <AuthShell>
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

        <DemoLoginButton
          label={t('landing.hero.ctaDemo')}
          className="qauth-submit qauth-demo-submit"
          style={{
            marginTop: 12,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.35)',
            color: 'inherit',
          }}
        />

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
    </AuthShell>
  );
}
