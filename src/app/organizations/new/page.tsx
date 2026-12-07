'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Building2, Plus, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewOrganizationPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Could not create the organization.');
        return;
      }

      router.push('/projects/new');
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100 transition-colors">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2 text-xs text-[#6e7d8c] mb-1">
              <Link href="/settings" className="text-[#667eea] dark:text-[#8ea2ff] hover:underline flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> Back to Administration</Link>
            </div>

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#667eea]" />
                  Create Organization
                </h1>
                <p className="text-xs text-[#6e7d8c] mt-0.5 font-normal">
                  Organizations isolate your projects, repositories, and test runs
                </p>
              </div>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] hover:bg-[#667eea] hover:text-white text-[#4f6174] dark:text-slate-200 text-xs font-normal rounded shadow-sm transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Cancel
              </Link>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs font-normal">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-lg shadow-sm p-6 space-y-5">
              <div>
                <label htmlFor="organization-name" className="block text-xs font-normal text-[#4f6174] dark:text-slate-300 uppercase tracking-wide mb-1.5">
                  Organization Name
                </label>
                <input
                  id="organization-name"
                  type="text"
                  value={name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded font-normal text-sm text-[#1d2d3e] dark:text-slate-200 focus:outline-none focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea] transition placeholder-[#95a5a6] dark:placeholder-slate-500"
                  placeholder="e.g. Acme QA Labs"
                  maxLength={255}
                  required
                />
              </div>

              <div>
                <label htmlFor="organization-slug" className="block text-xs font-normal text-[#4f6174] dark:text-slate-300 uppercase tracking-wide mb-1.5">
                  Organization Slug (Identifier)
                </label>
                <input
                  id="organization-slug"
                  type="text"
                  value={slug}
                  onChange={(event) => {
                    setSlugEdited(true);
                    setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, ''));
                  }}
                  className="w-full px-3 py-2 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded font-normal text-sm font-mono text-[#1d2d3e] dark:text-slate-200 focus:outline-none focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea] transition placeholder-[#95a5a6] dark:placeholder-slate-500"
                  placeholder="acme-qa-labs"
                  maxLength={100}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  required
                />
                <p className="text-[11px] text-[#6e7d8c] mt-1">
                  Used in routing and unique identifiers. Lowercase letters, numbers, and hyphens only.
                </p>
              </div>

              <div className="pt-3 border-t border-[#e5e9ec] dark:border-slate-700 flex items-center justify-end gap-3">
                <Link
                  href="/settings"
                  className="px-4 py-2 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] hover:bg-[#667eea] hover:text-white text-[#4f6174] dark:text-slate-200 text-xs font-normal rounded shadow-sm transition"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal rounded shadow-sm transition disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {loading ? 'Creating...' : 'Create Organization'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
