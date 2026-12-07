'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Building2 } from 'lucide-react';

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_name: string | null;
  user_email: string | null;
  created_at: string;
  details: Record<string, unknown> | null;
};

function labelFor(action: string): string {
  if (action === 'test_suite.move_to_trash') return 'Moved to Trash';
  if (action === 'test_suite.restore') return 'Restored from Trash';
  if (action === 'test_suite.delete_forever') return 'Deleted forever';
  return action;
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/audit-logs', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.logs)) setLogs(d.logs as AuditRow[]);
        else if (d?.error) setError(String(d.error));
      })
      .catch(() => setError('Could not load audit log.'))
      .finally(() => setLoading(false));
  }, []);

  const isNoOrg = error.toLowerCase().includes('no organization');

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none pb-48">
            <div className="flex items-center gap-2 text-xs mb-4">
              <Link href="/test-suites" className="text-[#667eea] dark:text-[#8ea2ff] hover:underline">← Back to Test Suites</Link>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md overflow-visible">
              <div className="px-6 py-4">
                <h1 className="text-base font-bold tracking-tight m-0">Audit Log</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">Who moved what to Trash, restored it, or deleted it forever — newest first</p>
              </div>
              <div className="p-6">
                {isNoOrg ? (
                  <div className="text-center py-8">
                    <div className="mx-auto w-11 h-11 rounded-full bg-[#eef2ff] dark:bg-[#667eea]/20 flex items-center justify-center mb-3">
                      <Building2 className="w-5 h-5 text-[#667eea] dark:text-[#8ea2ff]" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">Create your organization to start</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">Organizations isolate your projects, test runs, defects and audit log. Create one and you can start right away.</p>
                    <Link href="/organizations/new" className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal rounded shadow-sm transition">Create Organization</Link>
                  </div>
                ) : (
                  <>
                    {error && (
                      <div className="p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded">{error}</div>
                    )}
                    {loading ? (
                      <p className="text-xs text-slate-500">Loading…</p>
                    ) : logs.length === 0 ? (
                      <p className="text-xs text-slate-500">No audit entries yet. Move a suite to Trash and restore it to create the first entry.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700">
                              <th className="py-2 pr-4 font-medium">Date</th>
                              <th className="py-2 pr-4 font-medium">Action</th>
                              <th className="py-2 pr-4 font-medium">Suite</th>
                              <th className="py-2 pr-4 font-medium">By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {logs.map((row) => (
                              <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800">
                                <td className="py-2 pr-4 whitespace-nowrap">{new Date(row.created_at).toLocaleString()}</td>
                                <td className="py-2 pr-4">{labelFor(row.action)}</td>
                                <td className="py-2 pr-4">{row.entity_name ?? '—'}</td>
                                <td className="py-2 pr-4">{row.user_email ?? '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
