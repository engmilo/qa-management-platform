'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { useQmpLang } from '@/components/auth/use-qmp-lang';

export const dynamic = 'force-dynamic';

export default function SignupPage() {
  const lang = useQmpLang();
  const { t } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router, supabase]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif' }}>
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
          <div className="mt-3 text-center">
            <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">{t('auth.signUp')}</p>
            <p className="text-sm text-white/80 text-center">{t('common.teamTagline')}</p>
          </div>
        </div>
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
          <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">Create an account</h1>
          <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">Enter your details below to get started</p>
          <form className="space-y-4">
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Full Name</label>
              <input type="text" required placeholder="Your Name" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Email</label>
              <input type="email" required placeholder="you@company.com" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Password</label>
              <input type="password" required placeholder="••••••••" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
              <p className="text-xs text-slate-400 mt-1">Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character</p>
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Confirm Password</label>
              <input type="password" required placeholder="••••••••" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <button type="submit" className="w-full text-white text-sm font-normal py-2 rounded" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
              Create account
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
            <p className="text-xs text-slate-500">Already have an account? <Link href="/auth/login" className="text-[#667eea] font-normal hover:underline">Sign In</Link></p>
          </div>
        </div>
      </div>
    );
  }

  if (!supabase) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
          <p className="text-sm text-red-500 text-center">Supabase not configured. Please check your .env.local file.</p>
        </div>
      </div>
    );
  }

  const passwordError = (() => {
    if (!password) return "";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(password)) return "Password needs 1 uppercase letter";
    if (!/[a-z]/.test(password)) return "Password needs 1 lowercase letter";
    if (!/[0-9]/.test(password)) return "Password needs 1 number";
    if (!/[^A-Za-z0-9]/.test(password)) return "Password needs 1 special character (e.g. !@#$)";
    return "";
  })();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordError) { toast.error(passwordError); return; }
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    if (data.session) { toast.success('Account created!'); router.replace('/dashboard'); return; }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif' }}>
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
        <div className="mt-3 text-center">
          <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">{t('auth.signUp')}</p>
          <p className="text-sm text-white/80 text-center">{lang === 'fi' ? 'Testienhallintaa tiimillesi' : 'Test Management for your team'}</p>
        </div>
      </div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
        <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">{t('auth.signUp')}</h1>
        <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">{t('auth.enterDetails')}</p>

        {sent ? (
          <div className="p-3 text-xs bg-green-50 text-green-700 border border-green-200 rounded">{t('auth.accountCreated')} <b>{email}</b>. {t('auth.checkInbox')}</div>
        ) : (
          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.fullName')}</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('auth.fullNamePlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.email')}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.password')}</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
              {password && passwordError && (
                <p className="text-xs text-red-500 mt-1">{passwordError}</p>
              )}
              {password && !passwordError && (
                <p className="text-xs text-green-600 mt-1">{t('auth.strongPassword')}</p>
              )}
              <p className="text-xs text-slate-400 mt-1">{t('auth.passwordRequirements')}</p>
            </div>
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.confirmPassword')}</label>
              <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={t('auth.passwordPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
            <button type="submit" disabled={loading} className="w-full text-white text-sm font-normal py-2 rounded disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
              {loading ? t('auth.creatingAccount') : t('auth.signUp')}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
          <p className="text-xs text-slate-500">{t('auth.hasAccount')} <Link href="/auth/login" className="text-[#667eea] font-normal hover:underline">{t('auth.signIn')}</Link></p>
        </div>
      </div>
      <p className="mt-6 text-xs text-white/70">© 2026 QA Management Platform. All rights reserved.</p>
    </div>
  );
}