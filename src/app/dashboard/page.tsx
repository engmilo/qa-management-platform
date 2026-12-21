"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { LayoutDashboard, ListChecks, PlayCircle, Bug, TrendingUp, Plus, ArrowRight, Activity, Building2 } from 'lucide-react';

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
  const passColor = passRateVal === null ? '' : passRateVal >= 80 ? 'is-green' : passRateVal >= 50 ? 'is-amber' : 'is-red';

  if (orgLoading) {
    return (
      <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-4 sm:p-7 flex items-center justify-center">
            <p className="text-sm text-[var(--app-muted)]">Loading your workspace...</p>
          </main>
        </div>
      </div>
    );
  }

  if (!hasOrg) {
    return (
      <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
          <main className="flex-1 overflow-y-auto p-4 sm:p-7">
            <div className="w-full max-w-2xl">
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
                  <LayoutDashboard className="w-5 h-5 text-[var(--app-accent-text)]" />
                </div>
                <div>
                  <h1 className="text-[var(--app-text)]">Dashboard</h1>
              <p className="text-[0.8125rem] text-[var(--app-muted)] mt-1">Overview of your testing activity.</p>
                </div>
              </div>
              <div className="qmp-card p-8 text-center">
                <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="text-[0.9375rem] font-semibold text-[var(--app-text)]">Create your organization to start</h2>
                <p className="mx-auto mt-2 max-w-lg text-[0.8125rem] leading-relaxed text-[var(--app-muted)]">An organization is your workspace. It isolates your projects, repositories, test runs, defects, and team members from other users. Each organization has its own projects, its own members, and its own settings. Create one with any name, then return to your first project.</p>
                <p className="mt-4 text-[0.8125rem] font-medium text-[var(--app-accent-text)]">Use the Create Organization button in the top right header to create your organization.</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const recent = d?.recent ?? [];

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div className="w-full max-w-none">
            <div className="flex items-center gap-2.5 mb-6">
                <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
                  <LayoutDashboard className="w-5 h-5 text-[var(--app-accent-text)]" />
                </div>
              <div>
                <h1 className="text-[var(--app-text)]">Dashboard</h1>
              <p className="text-[0.8125rem] text-[var(--app-muted)] mt-1">Overview of your testing activity.</p>
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5 items-stretch">
              <Link href="/test-cases" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">Test Cases</span>
                  <span className="qmp-stat-icon"><ListChecks className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.testCases}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : `${d?.manual} manual · ${d?.automated} automated`}</p>
                <div className="qmp-progress"><span style={{ width: `${caseAutoPct}%` }} /></div>
                <span className="qmp-stat-foot">View test cases <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href="/test-runs" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">Test Runs</span>
                  <span className="qmp-stat-icon is-green"><PlayCircle className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.testRuns}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : `${d?.completedRuns} completed · ${d?.inProgressRuns} in progress`}</p>
                <div className="qmp-progress"><span className="is-green" style={{ width: `${runPct}%` }} /></div>
                <span className="qmp-stat-foot">View test runs <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href="/defects" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">Open Defects</span>
                  <span className="qmp-stat-icon is-red"><Bug className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.openDefects}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : `${d?.openDefects} open of ${d?.totalDefects} total · ${d?.fixedDefects} fixed`}</p>
                <p className="qmp-stat-meta !mt-1">{loading ? '' : `${d?.criticalDefects} Critical · ${d?.majorDefects} Major (total)`}</p>
                <p className="text-xs text-[var(--app-muted)] mt-2 truncate">{d?.latestDefect ? `Latest: ${d.latestDefect.key ? `${d.latestDefect.key} — ` : ''}${d.latestDefect.title}` : 'No open defects'}</p>
                <span className="qmp-stat-foot">View defects <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href={d?.lastPassed?.runId ? `/test-runs/${d.lastPassed.runId}` : '/test-runs'} className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">Pass Rate</span>
                  <span className="qmp-stat-icon is-amber"><TrendingUp className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.passRate === null ? <span className="text-[1.25rem] text-[var(--app-muted)] font-medium tracking-normal">No data yet</span> : `${d?.passRate}%`}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : `${d?.passed} passed · ${d?.failed} failed`}</p>
                <p className="qmp-stat-meta !mt-1">{loading ? '' : `${d?.blocked} blocked · ${d?.notRun} not run`}</p>
                <div className="qmp-progress"><span className={passColor} style={{ width: `${passPct}%` }} /></div>
                <p className="text-xs text-[var(--app-muted)] mt-2 truncate">{d?.lastPassed ? `Passed: ${d.lastPassed.testCaseCode} — ${d.lastPassed.testCaseTitle}` : 'No passed cases yet'}</p>
                <span className="qmp-stat-foot">View test runs <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
              {/* Quick links */}
              <section className="qmp-card p-5 lg:col-span-2">
                <h2 className="qmp-section-title">Quick Links</h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
                  <Link href="/test-cases/new" className="qmp-quick-link">
                    <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                    <span className="flex-1">New Test Case</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                  </Link>
                  <Link href="/test-runs/new" className="qmp-quick-link">
                    <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                    <span className="flex-1">New Test Run</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                  </Link>
                  <Link href="/defects/new" className="qmp-quick-link">
                    <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                    <span className="flex-1">New Defect</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                  </Link>
                </div>
                <div className="mt-5 pt-4 border-t border-[var(--app-border)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.78125rem] font-medium text-[var(--app-text-2)]">Run progress</span>
                    <span className="text-xs text-[var(--app-muted)]">{d ? `${runPct}%` : ''}</span>
                  </div>
                  <p className="text-xs text-[var(--app-muted)] mt-1">{d ? `${d.completedRuns} of ${d.testRuns} runs completed.` : ''}</p>
                  <div className="qmp-progress"><span className="is-green" style={{ width: `${runPct}%` }} /></div>
                </div>
              </section>

              {/* Recent activity */}
              <section className="qmp-card p-5 lg:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="qmp-section-title">Recent Activity</h2>
                  <Activity className="h-4 w-4 text-[var(--app-muted)]" />
                </div>
                <div className="mt-4">
                  {recent.length ? (
                    recent.map((a, i) => (
                      <div key={i} className="qmp-activity-row">
                        <div className="min-w-0">
                          <span className="qmp-activity-type">{a.type}</span>
                          <p className="qmp-activity-title truncate">{a.title}</p>
                        </div>
                        <span className="qmp-activity-date">{a.date ? new Date(a.date).toLocaleDateString() : ''}</span>
                      </div>
                    ))
                  ) : (
                    <div className="qmp-empty">No recent activity yet.</div>
                  )}
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
