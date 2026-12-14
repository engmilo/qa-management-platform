'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

export const dynamic = 'force-dynamic';

export default function UpdatePasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const passwordError = (() => {
    if (!password) return "";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(password)) return "Password needs 1 uppercase letter";
    if (!/[a-z]/.test(password)) return "Password needs 1 lowercase letter";
    if (!/[0-9]/.test(password)) return "Password needs 1 number";
    if (!/[^A-Za-z0-9]/.test(password)) return "Password needs 1 special character (e.g. !@#$)";
    return "";
  })();

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const checkSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;

      setHasSession(Boolean(data.session) && !sessionError);
      setCheckingSession(false);
    };

    void checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setHasSession(Boolean(session));
      setCheckingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!supabase) {
      toast.error('Could not connect to authentication. Please try again.');
      return;
    }
    setError('');

    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      toast.error('The passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        toast.error(updateError.message);
        return;
      }

      toast.success('Password updated! Please sign in again with your new password.');
      // Global: kill all other sessions after password change
      await supabase.auth.signOut({ scope: 'global' });
      router.replace('/auth/login');
      router.refresh();
    } catch {
      setError('Could not update your password. Please request a new reset link and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#667eea] px-4 py-12">
      {/* TestRail Brand Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 flex items-center justify-center text-white font-normal text-lg">
          TR
        </div>
        <div>
          <h1 className="text-base font-bold text-white tracking-tight text-left m-0">QA Management Platform</h1>
          <p className="text-xs text-[#6e7d8c] font-normal">Enterprise Test Management</p>
        </div>
      </div>

      <div className="w-full max-w-md bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-lg shadow-sm p-8">
        <div className="mb-6 pb-4 border-b border-[#e5e9ec]">
          <h2 className="text-lg font-normal text-[#1d2d3e]">Choose a New Password</h2>
          <p className="text-xs text-[#6e7d8c] mt-0.5">Set a secure password for your account</p>
        </div>

        {checkingSession ? (
          <div className="py-6 text-center text-xs text-[#6e7d8c]">Verifying your reset link...</div>
        ) : !hasSession ? (
          <div className="text-center py-4">
            <p className="text-xs text-[#6e7d8c] mb-4">
              This reset link is invalid or has expired. Please request a new link to continue.
            </p>
            <Link
              href="/auth/forgot-password"
              className="inline-block px-4 py-2 bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal rounded text-sm shadow-sm transition lg:text-[13px] lg:leading-5 lg:tracking-normal"
            >
              Request Another Reset Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs font-normal">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-xs font-normal text-[#4f6174] uppercase tracking-wide mb-1.5">
                New Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded font-normal text-sm text-[#1d2d3e] focus:outline-none focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea] transition placeholder-[#95a5a6]"
                placeholder="••••••••"
                minLength={8}
                required
              />
              {password && passwordError && (
                <p className="text-xs text-red-500 mt-1">{passwordError}</p>
              )}
              {password && !passwordError && (
                <p className="text-xs text-green-600 mt-1">Strong password ✓</p>
              )}
              <p className="text-xs text-slate-400 mt-1">Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character</p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-normal text-[#4f6174] uppercase tracking-wide mb-1.5">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded font-normal text-sm text-[#1d2d3e] focus:outline-none focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea] transition placeholder-[#95a5a6]"
                placeholder="••••••••"
                minLength={8}
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 bg-[#667eea] hover:bg-[#5a6fd6] text-white font-normal rounded text-sm shadow-sm transition disabled:opacity-50 lg:text-[13px] lg:leading-5 lg:tracking-normal"
              >
                {saving ? 'Updating password...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-[#e5e9ec] text-center text-xs text-[#6e7d8c]">
          <Link href="/auth/login" className="text-[#276fbf] hover:underline font-normal">
            Back to Sign In
          </Link>
        </div>
      </div>

      <div className="mt-8 text-center text-xs text-[#8c9ba5]">
        &copy; {new Date().getFullYear()} QA Management Platform. All rights reserved.
      </div>
    </div>
  );
}