'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { useQmpLang } from '@/components/auth/use-qmp-lang';

export default function ForgotPasswordPage() {
  const lang = useQmpLang();
  const { t } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) { toast.error(t('auth.supabaseNotConfigured')); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
    toast.success(t('auth.resetLinkSent'));
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif' }}>
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
          <div className="mt-3 text-center">
            <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">Reset Password</p>
            <p className="text-sm text-white/80 text-center">{lang === 'fi' ? 'Testienhallintaa tiimillesi' : 'Test Management for your team'}</p>
          </div>
        </div>
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
          <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">Reset Password</h1>
          <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">Enter your email to receive a password reset link</p>
          <form className="space-y-4">
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Email</label>
              <input type="email" required placeholder="you@company.com" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <button type="submit" className="w-full text-white text-sm font-normal py-2 rounded" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
              Send Reset Link
            </button>
            <p className="text-xs text-slate-500 text-center leading-relaxed">
              Can&apos;t find the email? Check your <b>Spam / Junk</b> folder — reset emails sometimes land there.
            </p>
          </form>
          <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
            <p className="text-xs text-slate-500">Remember your password? <Link href="/auth/login" className="text-[#667eea] font-normal hover:underline">Return to sign in</Link></p>
          </div>
        </div>
        <p className="mt-6 text-xs text-white/70">© 2026 QA Management Platform. All rights reserved.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif' }}>
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
        <div className="mt-3 text-center">
          <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">{t('auth.forgotPasswordTitle')}</p>
          <p className="text-sm text-white/80 text-center">Test Management for your team</p>
        </div>
      </div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
        <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">{t('auth.forgotPasswordTitle')}</h1>
        <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">{t('auth.forgotPasswordDesc')}</p>

        {sent ? (
          <div className="p-3 text-xs bg-green-50 text-green-700 border border-green-200 rounded">{t('auth.resetLinkSentTo')} <b>{email}</b>. {t('auth.checkInboxSpam')}</div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.email')}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <button type="submit" disabled={loading} className="w-full text-white text-sm font-normal py-2 rounded disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
              {loading ? t('auth.sending') : t('auth.sendResetLink')}
            </button>
            <p className="text-xs text-slate-500 text-center leading-relaxed">
              {t('auth.checkSpam')}
            </p>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
          <p className="text-xs text-slate-500">{t('auth.rememberPassword')} <Link href="/auth/login" className="text-[#667eea] font-normal hover:underline">{t('auth.returnToSignIn')}</Link></p>
        </div>
      </div>
      <p className="mt-6 text-xs text-white/70">© 2026 QA Management Platform. All rights reserved.</p>
    </div>
  );
}