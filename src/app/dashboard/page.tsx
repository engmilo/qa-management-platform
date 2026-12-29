"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { SandboxDemoFlow } from '@/components/dashboard/sandbox-demo-flow';
import { useTranslation } from '@/lib/i18n';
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
  recent: { type: string; title: string; date: string; status?: string }[];
};

export default function DashboardPage() {
  const { tx } = useTranslation();
  const [d, setD] = useState<Dash | null>(null);
  const [loading, setLoading] = useState(true);
  const [orgLoading, setOrgLoading] = useState(true);
  const [hasOrg, setHasOrg] = useState(false);
  const [orgRole, setOrgRole] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setOrgLoading(true);
      try {
        const orgsRes = await fetch('/api/organizations', { cache: 'no-store' })
          .then((r) => r.json().catch(() => ({})))
          .catch(() => ({}));
        const orgList = Array.isArray(orgsRes?.organizations) ? orgsRes.organizations : Array.isArray(orgsRes) ? orgsRes : [];
        setOrgRole(orgList[0]?.role ? String(orgList[0].role) : null);
        const has = orgList.length > 0;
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
            <p className="text-sm text-[var(--app-muted)]">{tx('Loading your workspace...')}</p>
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
                  <h1 className="text-[var(--app-text)]">{tx('Dashboard')}</h1>
              <p className="text-[0.8125rem] text-[var(--app-muted)] mt-1">{tx('Overview of your testing activity.')}</p>
                </div>
              </div>
              <SandboxDemoFlow />
              <div className="qmp-card p-4 sm:p-5">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-[var(--app-accent-text)]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[0.9375rem] font-semibold text-[var(--app-text)]">{tx('Create your organization to start')}</h2>
                    <p className="mt-1 text-[0.8125rem] leading-relaxed text-[var(--app-muted)]">{tx('An organization is your workspace. It isolates your projects, repositories, test runs, defects, and team members from other users. Each organization has its own projects, its own members, and its own settings. Create one with any name, then return to your first project.')}</p>
                    <p className="mt-3 text-[0.8125rem] text-[var(--app-muted)]">{tx('Use the Create Organization button in the top right header to get started.')}</p>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const recent = d?.recent ?? [];
  const statusLabel = (status: string) =>
    ({ passed: 'Passed', failed: 'Failed', blocked: 'Blocked' } as Record<string, string>)[status] ?? status;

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
                <h1 className="text-[var(--app-text)]">{tx('Dashboard')}</h1>
              <p className="text-[0.8125rem] text-[var(--app-muted)] mt-1">{tx('Overview of your testing activity.')}</p>
              </div>
            </div>

            <SandboxDemoFlow variant="compact" />

            {/* Stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5 items-stretch">
              <Link href="/test-cases" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">{tx('Test Cases')}</span>
                  <span className="qmp-stat-icon"><ListChecks className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.testCases}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : tx('{manual} manual · {automated} automated', { manual: d?.manual ?? 0, automated: d?.automated ?? 0 })}</p>
                  <p className="qmp-stat-meta !mt-1">{loading ? '\u00a0' : tx('{pct}% automated', { pct: caseAutoPct })}</p>
                <div className="qmp-progress"><span style={{ width: `${caseAutoPct}%` }} /></div>
                <span className="qmp-stat-foot">{tx('View test cases')} <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href="/test-runs" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">{tx('Test Runs')}</span>
                  <span className="qmp-stat-icon is-green"><PlayCircle className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.testRuns}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : tx('{completed} completed · {inProgress} in progress', { completed: d?.completedRuns ?? 0, inProgress: d?.inProgressRuns ?? 0 })}</p>
                  <p className="qmp-stat-meta !mt-1">{loading ? '\u00a0' : tx('{pct}% completed', { pct: runPct })}</p>
                <div className="qmp-progress"><span className="is-green" style={{ width: `${runPct}%` }} /></div>
                <span className="qmp-stat-foot">{tx('View test runs')} <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href="/defects" className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">{tx('Open Defects')}</span>
                  <span className="qmp-stat-icon is-red"><Bug className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.openDefects}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : tx('{open} open of {total} total · {fixed} fixed', { open: d?.openDefects ?? 0, total: d?.totalDefects ?? 0, fixed: d?.fixedDefects ?? 0 })}</p>
                <p className="qmp-stat-meta !mt-1">{loading ? '' : tx('{critical} Critical · {major} Major (total)', { critical: d?.criticalDefects ?? 0, major: d?.majorDefects ?? 0 })}</p>
                <p className="qmp-stat-note text-xs text-[var(--app-muted)] mt-2 truncate">{d?.latestDefect ? tx('Latest: {key}{title}', { key: d.latestDefect.key ? `${d.latestDefect.key} — ` : '', title: d.latestDefect.title }) : tx('No open defects')}</p>
                <span className="qmp-stat-foot">{tx('View defects')} <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>

              <Link href={d?.lastPassed?.runId ? `/test-runs/${d.lastPassed.runId}` : '/test-runs'} className="qmp-stat-card">
                <div className="qmp-stat-head">
                  <span className="qmp-stat-label">{tx('Pass Rate')}</span>
                  <span className="qmp-stat-icon is-amber"><TrendingUp className="h-4 w-4" /></span>
                </div>
                <p className="qmp-stat-value">{loading ? '—' : d?.passRate === null ? <span className="text-[1.25rem] text-[var(--app-muted)] font-medium tracking-normal">{tx('No data yet')}</span> : `${d?.passRate}%`}</p>
                <p className="qmp-stat-meta">{loading ? '\u00a0' : tx('{passed} passed · {failed} failed (executed)', { passed: d?.passed ?? 0, failed: d?.failed ?? 0 })}</p>
                <p className="qmp-stat-meta !mt-1">{loading ? '' : tx('{blocked} blocked · {notRun} not run', { blocked: d?.blocked ?? 0, notRun: d?.notRun ?? 0 })}</p>
                <div className="qmp-progress"><span className={passColor} style={{ width: `${passPct}%` }} /></div>
                <p className="qmp-stat-note text-xs text-[var(--app-muted)] mt-2 truncate">{d?.lastPassed ? (d.lastPassed.testCaseCode ? tx('Passed: {code} — {title}', { code: d.lastPassed.testCaseCode, title: d.lastPassed.testCaseTitle }) : tx('Passed: {title}', { title: d.lastPassed.testCaseTitle })) : tx('No passed cases yet')}</p>
                <span className="qmp-stat-foot">{tx('View test runs')} <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
              {/* Quick links */}
              <section className="qmp-card p-5 lg:col-span-2">
                <h2 className="qmp-section-title">{tx(orgRole === 'viewer' ? 'Explore the Demo' : 'Quick Links')}</h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
                  {orgRole === 'viewer' ? (
                    <>
                      <Link href="/projects" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><ArrowRight className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('Projects')}</span>
                      </Link>
                      <Link href="/test-cases" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><ArrowRight className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('Test Cases')}</span>
                      </Link>
                      <Link href="/test-runs" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><ArrowRight className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('Test Runs')}</span>
                      </Link>
                      <Link href="/defects" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><ArrowRight className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('Defects')}</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link href="/requirements/new" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('New Requirement')}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                      </Link>
                      <Link href="/test-cases/new" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('New Test Case')}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                      </Link>
                      <Link href="/test-runs/new" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('New Test Run')}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                      </Link>
                      <Link href="/defects/new" className="qmp-quick-link">
                        <span className="qmp-quick-link-icon"><Plus className="h-4 w-4" /></span>
                        <span className="flex-1">{tx('New Defect')}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--app-muted)]" />
                      </Link>
                    </>
                  )}
                </div>
              </section>

              {/* Recent activity */}
              <section className="qmp-card p-5 lg:col-span-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="qmp-section-title">{tx('Recent Activity')}</h2>
                  <Activity className="h-4 w-4 text-[var(--app-muted)]" />
                </div>
                <div className="mt-4">
                  {recent.length ? (
                    recent.map((a, i) => (
                      <div key={i} className="qmp-activity-row">
                        <div className="min-w-0">
                          <span className="qmp-activity-type">{tx(a.type)}</span>
                          <p className="qmp-activity-title truncate">{a.status ? `${tx(statusLabel(a.status)).toUpperCase()}: ${a.title}` : a.title}</p>
                        </div>
                        <span className="qmp-activity-date">{a.date ? new Date(a.date).toLocaleDateString('fi-FI') : ''}</span>
                      </div>
                    ))
                  ) : (
                    loading ? <div className="qmp-empty">{tx('Loading…')}</div> : <div className="qmp-empty">{tx('No recent activity yet.')}</div>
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
