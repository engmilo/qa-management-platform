import { Search } from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { useTranslation } from '@/lib/i18n';

export default function AIAssistantPage() {
  const { tx, locale } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [reqKey, setReqKey] = useState('');
  const [reqTitle, setReqTitle] = useState('');
  const [projectName, setProjectName] = useState('');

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
      setLoading(false);
    });
  }, []);

  const handleGenerate = async () => {
    setMessage('');
    setError('');
    setSaving(true);
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    if (isDemoEmail(user.email)) { setSaving(false); setError('This action is disabled for the demo sandbox account.'); return; }
    try {
      const res = await fetch('/api/ai-assistant/generate-test-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reqKey, reqTitle, projectName, sandbox: isSandboxEmail(user.email) })
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setSaving(false); return; }
      setMessage(data.message || 'Test cases generated.');
      setReqKey(data.reqKey ?? reqKey);
      setReqTitle(data.reqTitle ?? reqTitle);
      setProjectName(data.projectName ?? projectName);
      setSaving(false);
    } catch (err) {
      setError('Could not generate test cases.');
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading...</p>;
  }

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <Link href="/dashboard" className="text-xs text-[#276fbf] dark:text-[#4da3ff] hover:underline">
              {tx('← Back to Dashboard')}
            </Link>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0 mt-1">
              {tx('AI Assistant')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6 font-normal">
              {tx('Ask me to write test cases, summarize a test run, or draft defect descriptions.')}
            </p>

            <form onSubmit={handleGenerate}>
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-bg-[#667eea] text-white text-sm font-normal flex items-center justify-center">
                    <Search className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-normal text-slate-900 dark:text-white">
                      {tx('Tell me what you want to do')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{tx('e.g. Generate test cases for login with 2FA')}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-normal text-slate-700 dark:text-slate-300 mb-1.5">
                      {tx('PROJECT NAME')}
                    </label>
                    <input
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      disabled={isDemoEmail(user.email)}
                      className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded font-normal px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#276fbf]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-normal text-slate-700 dark:text-slate-300 mb-1.5">
                      {tx('REQUIREMENT KEY *')}
                    </label>
                    <input
                      value={reqKey}
                      onChange={(e) => setReqKey(e.target.value)}
                      required
                      className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded font-normal px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#276fbf]"
                      placeholder="e.g. REQ-101"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-normal text-slate-700 dark:text-slate-300 mb-1.5">
                      {tx('REQUIREMENT TITLE *')}
                    </label>
                    <input
                      value={reqTitle}
                      onChange={(e) => setReqTitle(e.target.value)}
                      required
                      className="w-full border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#101622] rounded font-normal px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#276fbf]"
                      placeholder="e.g. Login with 2FA"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="submit"
                    disabled={saving}
                    className="qmp-btn qmp-btn-primary w-full">
                    {saving ? tx('Generating...') : tx('Generate Test Cases')}
                  </button>
                </div>
              </div>
            </form>

            {message && (
              <div className="mt-4 p-2.5 text-xs bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded">
                {message}
              </div>
            )}

            {error && (
              <div className="mt-4 p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">
                {error}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}