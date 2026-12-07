"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Building2 } from 'lucide-react';

interface DashboardData {
  testCases: number;
  manual: number;
  automated: number;
  testRuns: number;
  completedRuns: number;
  inProgressRuns: number;
  openDefects: number;
  totalDefects: number;
  fixedDefects: number;
  criticalDefects: number;
  majorDefects: number;
  latestDefect: { key: string; title: string } | null;
  passed: number;
  failed: number;
  blocked: number;
  notRun: number;
  passRate: number | null;
  lastPassed: {
    runId: string | null;
    testCaseCode: string;
    testCaseTitle: string;
    runName: string;
  } | null;
  recent: { type: string; title: string; date: string }[];
}

function _Donut({ value }: { value: number | null }) {
  const pct = value ?? 0;
  const r = 24;
  const C = 2 * Math.PI * r;
  const color =
    value === null ? '#475569' : value >= 80 ? '#22c55e' : value >= 50 ? '#eab308' : '#ef4444';
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#334155" strokeWidth="7" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-normal text-white">
          {value === null ? '—' : `${value}%`}
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [d, setD] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState(true);
  const [orgLoading, setOrgLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const orgRes = await fetch('/api/organizations', { cache: 'no-store' });
        const orgData = await orgRes.json().catch(() => ({}));
        const orgList = Array.isArray(orgData?.organizations) ? orgData.organizations : Array.isArray(orgData) ? orgData : [];
        if (orgList.length === 0) {
          setHasOrg(false);
          setOrgLoading(false);
          setLoading(false);
          return;
        }
        setHasOrg(true);
        setOrgLoading(false);
        const res = await fetch('/api/dashboard', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        setD({
          testCases: data.testCases ?? 0,
          manual: data.manual ?? 0,
          automated: data.automated ?? 0,
          testRuns: data.testRuns ?? 0,
          completedRuns: data.completedRuns ?? 0,
          inProgressRuns: data.inProgressRuns ?? 0,
          openDefects: data.openDefects ?? 0,
          totalDefects: data.totalDefects ?? 0,
          fixedDefects: data.fixedDefects ?? 0,
          criticalDefects: data.criticalDefects ?? 0,
          majorDefects: data.majorDefects ?? 0,
          latestDefect: data.latestDefect ?? null,
          passed: data.passed ?? 0,
          failed: data.failed ?? 0,
          blocked: data.blocked ?? 0,
          notRun: data.notRun ?? 0,
          passRate: data.passRate ?? null,
          lastPassed: data.lastPassed ?? null,
          recent: data.recent ?? [],
        });
      } catch {
        setD(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const runPct = d?.testRuns ? Math.round(((d.completedRuns ?? 0) / d.testRuns) * 100) : 0;
  const caseAutoPct = d?.testCases ? Math.round(((d.automated ?? 0) / d.testCases) * 100) : 0;

  const lastPassedText = (() => {
    if (!d?.lastPassed) return 'No passed cases yet';
    const code = (d.lastPassed.testCaseCode ?? '').trim();
    let title = (d.lastPassed.testCaseTitle ?? '').trim();
    if (code && title.startsWith(code)) title = title.slice(code.length).trim();
    return `Passed: ${code ? `${code} ` : ''}${title}`;
  })();

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none">
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0">Dashboard</h1>
            <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
              Overview of your testing activity.
            </p>

            {!orgLoading && !hasOrg ? (
              <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-8 text-center">
                <div className="mx-auto w-11 h-11 rounded-full bg-[#eef2ff] dark:bg-[#667eea]/20 flex items-center justify-center mb-3">
                  <Building2 className="w-5 h-5 text-[#667eea] dark:text-[#8ea2ff]" />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Create your organization to start</p>
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">Organizations isolate your projects, repositories, and test runs. Create one with any name, then create your first project.</p>
                <Link href="/organizations/new" className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal rounded shadow-sm transition">Create Organization</Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4 flex flex-col transition">
                    <p className="text- font-normal text-slate-500 text-center">TEST CASES</p>
                    <p className="text-4xl font-normal text-slate-900 dark:text-white mt-2 leading-none text-center">
                      {loading ? '—' : d?.testCases}
                    </p>
                    <p className="text-xs font-normal text-slate-500 mt-2 text-center">
                      {loading ? '' : `${d?.manual} manual · ${d?.automated} automated`}
                    </p>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-[#667eea]" style={{ width: `${caseAutoPct}%` }} />
                    </div>
                    <Link href="/test-cases" className="text-xs font-normal text-[#667eea] dark:text-[#8ea2ff] mt-auto pt-3 inline-block hover:underline">Click to view →</Link>
                  </div>
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4 flex flex-col transition">
                    <p className="text- font-normal text-slate-500 text-center">TEST RUNS</p>
                    <p className="text-4xl font-normal text-slate-900 dark:text-white mt-2 leading-none text-center">
                      {loading ? '—' : d?.testRuns}
                    </p>
                    <p className="text-xs font-normal text-slate-500 mt-2 text-center">
                      {loading ? '' : `${d?.completedRuns} completed · ${d?.inProgressRuns} in progress`}
                    </p>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-green-500" style={{ width: `${runPct}%` }} />
                    </div>
                    <Link href="/test-runs" className="text-xs font-normal text-[#667eea] dark:text-[#8ea2ff] mt-auto pt-3 inline-block hover:underline">Click to view →</Link>
                  </div>
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4 flex flex-col transition">
                    <p className="text- font-normal text-slate-500 text-center">OPEN DEFECTS</p>
                    <p className="text-4xl font-normal text-slate-900 dark:text-white mt-2 leading-none text-center">
                      {loading ? '—' : d?.openDefects}
                    </p>
                    <p className="text-xs font-normal text-slate-500 mt-2 text-center">
                      {loading ? '' : `${d?.openDefects} open of ${d?.totalDefects} total · ${d?.fixedDefects} fixed`}
                    </p>
                    <p className="text-xs font-normal text-slate-500 mt-1">
                      {loading ? '' : (<>{d?.criticalDefects} <span className="text-red-600 dark:text-red-400">Critical</span> · {d?.majorDefects} <span className="text-orange-600 dark:text-orange-400">Major</span> (total)</>)}
                    </p>
                    <p className="text-xs font-normal text-slate-600 dark:text-slate-400 mt-2 whitespace-normal break-words leading-relaxed">
                      {d?.latestDefect
                        ? `Latest: ${d.latestDefect.key ? `${d.latestDefect.key} — ` : ''}${d.latestDefect.title}`
                        : 'No open defects'}
                    </p>
                    <Link href="/defects" className="text-xs font-normal text-[#667eea] dark:text-[#8ea2ff] mt-auto pt-3 inline-block hover:underline">Click to view →</Link>
                  </div>
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4 flex flex-col transition">
                    <p className="text- font-normal text-slate-500 text-center">PASS RATE</p>
                    <p className="text-4xl font-normal text-slate-900 dark:text-white mt-2 leading-none text-center">
                      {loading ? '—' : !d || d.passRate == null ? '—' : `${d.passRate}%`}
                    </p>
                    <p className="text-xs font-normal text-slate-500 mt-2 text-center">
                      {loading ? '' : `${d?.passed} passed · ${d?.failed} failed`}
                    </p>
                    <p className="text-xs font-normal text-slate-600 dark:text-slate-400 text-center">
                      {loading ? '' : `${d?.blocked} blocked · ${d?.notRun} not run`}
                    </p>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-[#667eea]" style={{ width: `${d?.passRate ?? 0}%` }} />
                    </div>
                    <p title={lastPassedText} className="text-xs font-normal text-green-600 dark:text-green-400 mt-2 whitespace-normal break-words leading-relaxed">
                      {lastPassedText}
                    </p>
                    <Link href={d?.lastPassed?.runId ? `/test-runs/${d.lastPassed.runId}` : '/test-runs'} className="text-xs font-normal text-[#667eea] dark:text-[#8ea2ff] mt-auto pt-3 inline-block hover:underline">Click to view →</Link>
                  </div>
                </div>
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4">
                    <h2 className="text-xs font-normal text-slate-900 dark:text-white mb-3">Quick Links</h2>
                    <div className="flex flex-wrap gap-2">
                      <Link href="/test-cases/new" className="bg-[#667eea] hover:bg-[#5a6fd6] transition-colors text-white text-xs font-normal px-3 py-1.5 rounded">New Test Case</Link>
                      <Link href="/test-runs/new" className="bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal px-3 py-1.5 rounded transition-colors">New Test Run</Link>
                      <Link href="/defects/new" className="bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal px-3 py-1.5 rounded transition-colors">New Defect</Link>
                    </div>
                    <p className="text-xs font-normal text-slate-500 mt-3">{d ? `${d.completedRuns} of ${d.testRuns} runs completed.` : ''}</p>
                    <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-green-500" style={{ width: `${runPct}%` }} />
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md p-4">
                    <h2 className="text-xs font-normal text-slate-900 dark:text-white mb-3">Recent Activity</h2>
                    {d?.recent?.length ? (
                      d.recent.map((a: { type: string; title: string; date: string }, i: number) => (
                        <div key={i} className="flex justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                          <span className="text-xs font-normal text-slate-900 dark:text-white truncate">
                            <span className="text-slate-500 dark:text-slate-400 mr-1">{a.type}</span>
                            {a.title}
                          </span>
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400 shrink-0">
                            {a.date ? new Date(a.date).toLocaleDateString() : ''}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs font-normal text-slate-500">No recent activity yet.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
