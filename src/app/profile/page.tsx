'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState('');
  const [initialFullName, setInitialFullName] = useState('');
  const [email, setEmail] = useState('');
  const [createdAt, setCreatedAt] = useState('');

  // AUTO_DISMISS_BANNERS - success banners disappear after 4s, no refresh needed
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(t);
  }, [message]);

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) {
        window.location.href = '/auth/login';
        return;
      }
      setEmail(user.email ?? '');
      const name = String(user.user_metadata?.full_name || user.user_metadata?.name || '');
      setFullName(name);
      setInitialFullName(name);
      setCreatedAt(user.created_at ? new Date(user.created_at).toLocaleDateString() : '');
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { error } = await supabase.auth.updateUser({ data: { full_name: fullName } });
    setSaving(false);
    if (error) {
      setError(error.message);
    } else {
      setInitialFullName(fullName);
      setMessage('Profile updated.');
    }
  };

  const handleCancel = () => {
    setFullName(initialFullName);
    router.push('/dashboard');
  };

  const initials = (() => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'MH';
    return ((parts[0][0] || 'M') + (parts[1]?.[0] || 'H')).toUpperCase();
  })();

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <Link href="/dashboard" className="text-xs text-[#276fbf] dark:text-[#4da3ff] hover:underline">
              ← Back to Dashboard
            </Link>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0 mt-1">
              My Profile
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6 font-normal">
              Your logged-in account details.
            </p>

            {loading ? (
              <p className="text-xs text-slate-500">Loading profile...</p>
            ) : (
              <form onSubmit={handleSave}>
                <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-12 h-12 rounded-full bg-[#667eea] text-white text-sm font-normal flex items-center justify-center">
                      {initials}
                    </span>
                    <div>
                      <p className="text-sm font-normal text-slate-900 dark:text-white">{fullName || 'No name set'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{email}</p>
                      {createdAt && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Member since {createdAt}</p>
                      )}
                    </div>
                  </div>

                  {message && (
                    <div className="mb-4 p-2.5 text-xs bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded">
                      {message}
                    </div>
                  )}
                  {error && (
                    <div className="mb-4 p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-normal text-slate-700 dark:text-slate-300 mb-1.5">
                        FULL NAME
                      </label>
                      <input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded font-normal px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#276fbf]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-normal text-slate-700 dark:text-slate-300 mb-1.5">
                        EMAIL ADDRESS
                      </label>
                      <input
                        value={email}
                        disabled
                        className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-slate-50 dark:bg-slate-800/50 rounded font-normal px-3 py-2 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Email cannot be changed here.</p>
                    </div>
                  </div>
                </div>

                {/* Split Action Bar: 50% Blue Save Changes / 50% Neutral Cancel */}
                <div className="mt-6 flex items-center gap-3 w-full">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal px-4 py-2.5 rounded transition-colors disabled:opacity-50 text-center lg:text-[13px] lg:leading-5 lg:tracking-normal"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="flex-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-normal px-4 py-2.5 rounded transition-colors text-center lg:text-[13px] lg:leading-5 lg:tracking-normal"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}