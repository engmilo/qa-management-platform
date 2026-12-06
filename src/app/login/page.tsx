'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from "sonner";
import { qmpToast } from "@/components/ui/qmp-toast";

export const dynamic = 'force-dynamic';

export default function LoginPage() {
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
    if (data.session) { qmpToast.signedIn(); router.replace('/dashboard');  }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif' }}>
      <div className="flex flex-col items-center text-center mb-8">
  <div className="w-12 h-12 rounded-full bg-white text-[#667eea] flex items-center justify-center text-2xl font-bold shrink-0">Q</div>
  <div className="mt-3 text-center">
    <p className="text-2xl font-bold text-white leading-tight whitespace-nowrap text-center">QA Management Platform</p>
    <p className="text-sm text-white/80 text-center">Test Management for your team</p>
  </div>
</div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6">
        <h1 className="text-base font-bold text-slate-900 tracking-tight text-left m-0">Sign in</h1>
        <p className="text-xs text-slate-500 mt-1 mb-5 font-normal">Enter your details below to sign in</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-normal text-slate-700 mb-1.5">EMAIL ADDRESS</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-normal text-slate-700">PASSWORD</label>
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-xs text-[#667eea] font-normal hover:underline">Show password</button>
            </div>
            <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full border border-[#d8dee4] bg-white rounded font-normal px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#667eea]" />
          </div>
          <div className="text-right">
            <Link href="/auth/forgot-password" className="text-xs text-[#667eea] font-normal hover:underline">Forgot password?</Link>
          </div>
          <button type="submit" disabled={loading} className="w-full text-white text-sm font-normal py-2 rounded disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#e2e8f0] text-center">
          <p className="text-xs text-slate-500">No account yet? <Link href="/auth/signup" className="text-[#667eea] font-normal hover:underline">Create one</Link></p>
        </div>
      </div>
      <p className="mt-6 text-xs text-white/70">© 2026 QA Management Platform. All rights reserved.</p>
    </div>
  );
}