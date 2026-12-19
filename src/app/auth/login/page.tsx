'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from "sonner";
import { useTranslation } from '@/lib/i18n';


export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const { t, locale } = useTranslation();
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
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
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: 'var(--font-text)' }}>
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
          <div className="mt-3 text-center">
            <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">{t('auth.signIn')}</p>
            <p className="text-sm text-white/80 text-center">{t('common.teamTagline')}</p>
          </div>
        </div>
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
          <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">{t('auth.signIn')}</h1>
          <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">Enter your details below to sign in</p>
          <form className="space-y-4">
            <div>
              <label className="block text-xs font-normal text-slate-700 mb-1.5">Email</label>
              <input type="email" required placeholder="you@company.com" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
            </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-normal text-slate-700">Password</label>
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline">{t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}</button>
            </div>
            <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
          </div>
          <div className="text-right">
            <Link href={'/auth/forgot-password?lang=' + locale} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline rounded-lg">{t('auth.forgotPassword')}</Link>
          </div>
            <button type="submit" className="w-full text-white text-sm font-normal py-2 rounded-xl" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
              {loading ? t('auth.signingIn') : t('auth.signIn')}
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
            <p className="text-xs text-slate-500">{t('auth.noAccount')} <Link href={'/auth/signup?lang=' + locale} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline rounded-lg">{t('auth.createOne')}</Link></p>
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    if (data.session) { router.replace('/dashboard'); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: 'var(--font-text)' }}>
      <div className="flex flex-col items-center text-center mb-8">
  <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
  <div className="mt-3 text-center">
    <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">{t('auth.signIn')}</p>
    <p className="text-sm text-white/80 text-center">{t('common.teamTagline')}</p>
  </div>
</div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
        <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">{t('auth.signIn')}</h1>
        <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">{t('auth.enterDetails')}</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-normal text-slate-700 mb-1.5">{t('auth.email')}</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.emailPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-normal text-slate-700">{t('auth.password')}</label>
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline">{t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}</button>
            </div>
            <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth.passwordPlaceholder')} className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
          </div>
          <div className="flex items-center justify-between">
            <Link href={'/auth/forgot-password?lang=' + locale} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline rounded-lg">{t('auth.forgotPassword')}</Link>
          </div>
          <button type="submit" disabled={loading} className="w-full text-white text-sm font-normal py-2 rounded-xl disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
            {loading ? t('auth.signingIn') : t('auth.signIn')}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
          <p className="text-xs text-slate-500">{t('auth.noAccount')} <Link href={'/auth/signup?lang=' + locale} className="font-[inherit] text-xs text-[#667eea] font-normal hover:underline rounded-lg">{t('auth.createOne')}</Link></p>
        </div>
      </div>
      <p className="mt-6 text-xs text-white/70">© 2026 QA Management Platform. All rights reserved.</p>
    </div>
  );
}