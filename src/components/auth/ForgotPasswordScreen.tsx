'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, Mail } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { AuthShell, AuthSuccess } from '@/components/auth/AuthShell';

/**
 * Forgot Password screen for `/auth/forgot-password`.
 * Behaviour is unchanged: resetPasswordForEmail with redirectTo
 * /auth/reset-password, error toast on failure, success toast + confirmation
 * panel, and the Spam / Junk folder note.
 */

export function ForgotPasswordScreen() {
  const { t, locale } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      toast.error(t('auth.supabaseNotConfigured'));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success(t('auth.resetLinkSent'));
  };

  return (
    <AuthShell>
      <section className="qauth-card qauth-card-forgot" aria-labelledby="qauth-title">
        <header className="qauth-card-head">
          <p className="qauth-card-kicker">
            <span className="qauth-card-kicker-dot" aria-hidden="true" />
            {t('auth.forgot.eyebrow')}
          </p>
          <h1 id="qauth-title" className="qauth-card-title">
            {t('auth.forgotPasswordTitle')}
          </h1>
          <p className="qauth-card-desc">{t('auth.forgotPasswordDesc')}</p>
        </header>

        {sent ? (
          <AuthSuccess>
            {t('auth.resetLinkSentTo')}
            <b>{email}</b>. {t('auth.checkInboxSpam')}
          </AuthSuccess>
        ) : (
          <form onSubmit={handleReset} className="qauth-form">
            <div className="qauth-field">
              <label htmlFor="forgot-email" className="qauth-label">
                {t('auth.email')}
              </label>
              <div className="qauth-input-wrap">
                <Mail className="qauth-input-icon" aria-hidden="true" />
                <input
                  id="forgot-email"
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

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="qauth-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="qauth-spin" aria-hidden="true" />
                  <span>{t('auth.sending')}</span>
                </>
              ) : (
                <>
                  <span>{t('auth.sendResetLink')}</span>
                  <ArrowRight className="qauth-submit-arrow" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="qauth-form-note">{t('auth.checkSpam')}</p>
          </form>
        )}

        <p className="qauth-switch">
          <span>{t('auth.rememberPassword')}</span>{' '}
          <Link
            href={'/auth/login?lang=' + locale}
            className="qauth-switch-link"
          >
            {t('auth.returnToSignIn')}
            <ArrowRight aria-hidden="true" />
          </Link>
        </p>
      </section>
    </AuthShell>
  );
}
