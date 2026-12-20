'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { AuthMissing, AuthShell, AuthSuccess } from '@/components/auth/AuthShell';

/**
 * Sign Up screen for `/auth/signup`.
 * Behaviour is unchanged: existing sessions go to /dashboard, password rules
 * and match check show toasts, signUp passes full_name metadata, and either
 * a session redirects to /dashboard or the confirmation panel is shown.
 */

export function SignupScreen() {
  const { t, locale } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router, supabase]);

  if (!supabase) {
    return <AuthMissing title={t('auth.signUp')} />;
  }

  const passwordError = (() => {
    if (!password) return '';
    if (password.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(password)) return 'Password needs 1 uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password needs 1 lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password needs 1 number';
    if (!/[^A-Za-z0-9]/.test(password)) return 'Password needs 1 special character (e.g. !@#$)';
    return '';
  })();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordError) {
      toast.error(passwordError);
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success('Account created!');
      router.replace('/dashboard');
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell>
      <section className="qauth-card qauth-card-signup" aria-labelledby="qauth-title">
        <header className="qauth-card-head">
          <p className="qauth-card-kicker">
            <span className="qauth-card-kicker-dot" aria-hidden="true" />
            {t('auth.signup.eyebrow')}
          </p>
          <h1 id="qauth-title" className="qauth-card-title">
            {t('auth.signup.title')}
          </h1>
          <p className="qauth-card-desc">{t('auth.signup.subtitle')}</p>
        </header>

        {sent ? (
          <AuthSuccess>
            {t('auth.accountCreated')}
            <b>{email}</b>. {t('auth.checkInbox')}
          </AuthSuccess>
        ) : (
          <form onSubmit={handleSignup} className="qauth-form qauth-form-compact">
            <div className="qauth-field">
              <label htmlFor="signup-fullname" className="qauth-label">
                {t('auth.fullName')}
              </label>
              <div className="qauth-input-wrap">
                <User className="qauth-input-icon" aria-hidden="true" />
                <input
                  id="signup-fullname"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('auth.fullNamePlaceholder')}
                  className="qauth-input"
                />
              </div>
            </div>

            <div className="qauth-field">
              <label htmlFor="signup-email" className="qauth-label">
                {t('auth.email')}
              </label>
              <div className="qauth-input-wrap">
                <Mail className="qauth-input-icon" aria-hidden="true" />
                <input
                  id="signup-email"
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
              <label htmlFor="signup-password" className="qauth-label">
                {t('auth.password')}
              </label>
              <div className="qauth-input-wrap has-toggle">
                <Lock className="qauth-input-icon" aria-hidden="true" />
                <input
                  id="signup-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  aria-describedby="signup-password-hint"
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
                  aria-controls="signup-password"
                  title={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </button>
              </div>
              <div id="signup-password-hint" className="qauth-hints">
                {password && passwordError && (
                  <p className="qauth-hint qauth-hint-error" role="alert">
                    {passwordError}
                  </p>
                )}
                {password && !passwordError && (
                  <p className="qauth-hint qauth-hint-ok">{t('auth.strongPassword')}</p>
                )}
                <p className="qauth-hint">{t('auth.passwordRequirements')}</p>
              </div>
            </div>

            <div className="qauth-field">
              <label htmlFor="signup-confirm" className="qauth-label">
                {t('auth.confirmPassword')}
              </label>
              <div className="qauth-input-wrap has-toggle">
                <Lock className="qauth-input-icon" aria-hidden="true" />
                <input
                  id="signup-confirm"
                  name="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  className="qauth-input"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="qauth-eye"
                  aria-label={`${t(showConfirm ? 'auth.hidePassword' : 'auth.showPassword')} (${t('auth.confirmPassword')})`}
                  aria-pressed={showConfirm}
                  aria-controls="signup-confirm"
                  title={t(showConfirm ? 'auth.hidePassword' : 'auth.showPassword')}
                >
                  {showConfirm ? (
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
                  <span>{t('auth.creatingAccount')}</span>
                </>
              ) : (
                <>
                  <span>{t('auth.signUp')}</span>
                  <ArrowRight className="qauth-submit-arrow" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        )}

        <p className="qauth-switch">
          <span>{t('auth.hasAccount')}</span>{' '}
          <Link
            href={'/auth/login?lang=' + locale}
            className="qauth-switch-link"
          >
            {t('auth.signIn')}
            <ArrowRight aria-hidden="true" />
          </Link>
        </p>
      </section>
    </AuthShell>
  );
}
