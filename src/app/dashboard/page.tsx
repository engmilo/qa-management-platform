"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';

type Dash = {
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
  lastPassed: { runId: string | null; testCaseCode: string; testCaseTitle: string; runName: string; } | null;
  recent: { type: string; title: string; date: string }[];
};

// PHASE 2 FIX — Restore your 60a8d609 Dashboard exactly, only grids change
// BEFORE (wrong Phase 2): Donut ring in PASS RATE + font-semibold everywhere = bold
// AFTER: PASS RATE = bar like the other 3 cards, NO donut/ring, font-normal everywhere in cards
// Grids only: stats grid-cols-1 sm:2 lg:4, Quick Links stack on phone, p-4 sm:p-6

export default function DashboardPage() {
  const [d, setD] = useState<Dash | null>(null);
  const [loading, setLoading] = useState(true);
  const [orgLoading, setOrgLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState(false);

  useEffect(() => {
    (async () => {
      setOrgLoading(true);
      try {
        const [membersRes, orgsRes] = await Promise.all([
          fetch('/api/organizations/members', { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({})),
          fetch('/api/organizations', { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({})),
        ]);
        const members = membersRes.members ?? membersRes.users ?? [];
        const orgList = Array.isArray(orgsRes?.organizations) ? orgsRes.organizations : Array.isArray(orgsRes) ? orgsRes : [];
        const has = members.length > 0 || orgList.length > 0;
        setHasOrg(has);
        if (!has) { setD(null); setLoading(false); return; }
        setLoading(true);
        const res = await fetch('/api/dashboard', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        setD({
          testCases: data.testCases ?? 0, manual: data.manual ?? 0, automated: data.automated ?? 0,
          testRuns: data.testRuns ?? 0, completedRuns: data.completedRuns ?? 0, inProgressRuns: data.inProgressRuns ?? 0,
          openDefects: data.openDefects ?? 0, totalDefects: data.totalDefects ?? 0, fixedDefects: data.fixedDefects ?? 0,
          criticalDefects: data.criticalDefects ?? 0, majorDefects: data.majorDefects ?? 0,
          latestDefect: data.latestDefect ?? null, passed: data.passed ?? 0, failed: data.failed ?? 0,
          blocked: data.blocked ?? 0, notRun: data.notRun ?? 0, passRate: data.passRate ?? null,
          lastPassed: data.lastPassed ?? null, recent: data.recent ?? [],
        });
      } catch { setD(null); } finally { setLoading(false); setOrgLoading(false); }
    })();
  }, []);

  const runPct = d && d.testRuns ? Math.round((d.completedRuns / d.testRuns) * 100) : 0;
  const caseAutoPct = d && d.testCases ? Math.round((d.automated / d.testCases) * 100) : 0;
  const passRateVal = d?.passRate ?? null;
  const passPct = passRateVal ?? 0;
  const passColor = passRateVal === null ? 'bg-slate-300 dark:bg-slate-600' : passRateVal >= 80 ? 'bg-green-500' : passRateVal >= 50 ? 'bg-yellow-500' : 'bg-red-500';

  if (orgLoading) {
    return (
      <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading your workspace...</p>
          </main>
        </div>
      </div>
    );
  }

  if (!hasOrg) {
    return (
      <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="w-full max-w-none">
              <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Dashboard</h1>
              <p className="text-[13px] font-normal text-slate-500 dark:text-slate-400 mt-0.5 mb-5">Overview of your testing activity.</p>
              <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] rounded-md p-8 text-center">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Create your organization to start</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">An organization is your workspace. It isolates your projects, repositories, test runs, defects, and team members from other users. Each organization has its own projects, its own members, and its own settings. Create one with any name, then return to your first project.</p>
                <p className="text-xs font-medium text-[#667eea] dark:text-[#a5b4fc] mt-3">Use the Create Organization button in the top right header to create your organization.</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="w-full max-w-none">
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Dashboard</h1>
            <p className="text-[13px] font-normal text-slate-500 dark:text-slate-400 mt-0.5 mb-5">Overview of your testing activity.</p>
            {/* PHASE 2 GRID ONLY: grid-cols-1 sm:grid-cols-2 lg:grid-cols-4, items-stretch */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 items-stretch">
              <Link href="/test-cases" className="dashboard-card flex flex-col bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-xl p-4 hover:border-blue-500 transition lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">
                <p className="text-sm font-normal text-slate-500">TEST CASES</p>
                <p className="text-2xl font-normal text-slate-900 dark:text-white mt-2 leading-none">{loading ? '—' : d?.testCases}</p>
                <p className="text-xs font-normal text-slate-500 mt-2">{loading ? '' : `${d?.manual} manual · ${d?.automated} automated`}</p>
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2"><div className="h-full bg-blue-500" style={{ width: `${caseAutoPct}%` }} /></div>
                <div className="flex-1" />
                <p className="text-xs font-normal text-[#667eea] hover:text-[#5a6fd6] mt-3">Click to view →</p>
              </Link>
              <Link href="/test-runs" className="dashboard-card flex flex-col bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-xl p-4 hover:border-green-500 transition lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">
                <p className="text-sm font-normal text-slate-500">TEST RUNS</p>
                <p className="text-2xl font-normal text-slate-900 dark:text-white mt-2 leading-none">{loading ? '—' : d?.testRuns}</p>
                <p className="text-xs font-normal text-slate-500 mt-2">{loading ? '' : `${d?.completedRuns} completed · ${d?.inProgressRuns} in progress`}</p>
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2"><div className="h-full bg-green-500" style={{ width: `${runPct}%` }} /></div>
                <div className="flex-1" />
                <p className="text-xs font-normal text-[#667eea] hover:text-[#5a6fd6] mt-3">Click to view →</p>
              </Link>
              <Link href="/defects" className="dashboard-card flex flex-col bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-xl p-4 hover:border-red-500 transition lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">
                <p className="text-sm font-normal text-slate-500">OPEN DEFECTS</p>
                <p className="text-2xl font-normal text-slate-900 dark:text-white mt-2 leading-none">{loading ? '—' : d?.openDefects}</p>
                <p className="text-xs font-normal text-slate-500 mt-2">{loading ? '' : `${d?.openDefects} open of ${d?.totalDefects} total · ${d?.fixedDefects} fixed`}</p>
                <p className="text-xs font-normal text-slate-500 mt-1">{loading ? '' : `${d?.criticalDefects} Critical · ${d?.majorDefects} Major (total)`}</p>
                <p className="text-xs font-normal text-slate-400 mt-2 truncate">{d?.latestDefect ? `Latest: ${d.latestDefect.key ? `${d.latestDefect.key} — ` : ''}${d.latestDefect.title}` : 'No open defects'}</p>
                <div className="flex-1" />
                <p className="text-xs font-normal text-[#667eea] hover:text-[#5a6fd6] mt-3">Click to view →</p>
              </Link>
              {/* PASS RATE — BAR, NOT RING. Same layout as other 3 cards: big number, 2 lines, bar, click to view */}
              <Link href={d?.lastPassed?.runId ? `/test-runs/${d.lastPassed.runId}` : '/test-runs'} className="dashboard-card flex flex-col bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-xl p-4 hover:border-emerald-500 transition lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">
                <p className="text-sm font-normal text-slate-500">PASS RATE</p>
                <p className="text-2xl font-normal text-slate-900 dark:text-white mt-2 leading-none">{loading ? '—' : d?.passRate === null ? 'No data yet' : `${d?.passRate}%`}</p>
                <p className="text-xs font-normal text-slate-500 mt-2">{loading ? '' : `${d?.passed} passed · ${d?.failed} failed`}</p>
                <p className="text-xs font-normal text-slate-500 mt-1">{loading ? '' : `${d?.blocked} blocked · ${d?.notRun} not run`}</p>
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2"><div className={`h-full ${passColor}`} style={{ width: `${passPct}%` }} /></div>
                <p className="text-xs font-normal text-slate-400 mt-2 truncate">{d?.lastPassed ? `Passed: ${d.lastPassed.testCaseCode} — ${d.lastPassed.testCaseTitle}` : 'No passed cases yet'}</p>
                <div className="flex-1" />
                <p className="text-xs font-normal text-[#667eea] hover:text-[#5a6fd6] mt-3">Click to view →</p>
              </Link>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="dashboard-card bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-4">
                <h2 className="text-xs font-normal text-slate-900 dark:text-white mb-3">Quick Links</h2>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                  <Link href="/test-cases/new" className="bg-[#667eea] text-white font-normal px-3 py-1.5 rounded-xl min-h-[44px] sm:min-h-0 flex items-center justify-center w-full sm:w-auto text-[13px] leading-5 tracking-normal">New Test Case</Link>
                  <Link href="/test-runs/new" className="bg-[#667eea] text-white font-normal px-3 py-1.5 rounded-xl min-h-[44px] sm:min-h-0 flex items-center justify-center w-full sm:w-auto text-[13px] leading-5 tracking-normal">New Test Run</Link>
                  <Link href="/defects/new" className="bg-[#667eea] text-white font-normal px-3 py-1.5 rounded-xl min-h-[44px] sm:min-h-0 flex items-center justify-center w-full sm:w-auto text-[13px] leading-5 tracking-normal">New Defect</Link>
                </div>
                <p className="text-xs font-normal text-slate-500 mt-3">{d ? `${d.completedRuns} of ${d.testRuns} runs completed.` : ''}</p>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-2"><div className="h-full bg-green-500" style={{ width: `${runPct}%` }} /></div>
              </div>
              <div className="dashboard-card bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-4">
                <h2 className="text-xs font-normal text-slate-900 dark:text-white mb-3">Recent Activity</h2>
                {d?.recent?.length ? (d.recent.map((a, i) => (<div key={i} className="flex justify-between gap-2 py-1.5 border-b border-slate-200 dark:border-slate-700/50 last:border-0"><span className="text-xs font-normal text-slate-900 dark:text-white truncate"><span className="text-slate-400 mr-1">{a.type}</span>{a.title}</span><span className="text-xs font-normal text-slate-400 shrink-0">{a.date ? new Date(a.date).toLocaleDateString() : ''}</span></div>))) : (<p className="text-xs font-normal text-slate-500">No recent activity yet.</p>)}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}