'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import Link from 'next/link';
import {
  CheckCircle2, PlayCircle, AlertCircle, BarChart3,
  ArrowUpRight, Plus, Activity, ArrowRight, Layers,
  Users, Zap, AlertTriangle, FolderKanban, Flag, FileText,
  Calendar, CheckSquare, Bug, GitFork,
  Sparkles, Settings,
} from 'lucide-react';

interface DashboardStats {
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

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      setStats({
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
    } catch (e) {
      console.error('Failed to fetch dashboard stats:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const runPct = stats && stats.testRuns ? Math.round((stats.completedRuns / stats.testRuns) * 100) : 0;
  const caseAutoPct = stats && stats.testCases ? Math.round((stats.automated / stats.testCases) * 100) : 0;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Top Bar with Quick Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">System Overview</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">Quality metrics & health analysis for current release cycle.</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href="/test-runs/new" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-lg transition-colors shadow-sm">
                  <Plus size={16} /> Run Tests
                </Link>
                <Link href="/defects/new" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white hover:bg-slate-800 font-medium text-xs rounded-lg transition-colors shadow-sm">
                  <AlertTriangle size={16} /> Report Bug
                </Link>
              </div>
            </div>

            {/* Metric Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wider">Test Suite Size</span>
                  <Layers size={18} />
                </div>
                <div className="my-3">
                  <div className="text-3xl font-extrabold">{loading ? '—' : stats?.testCases}</div>
                  <div className="text-xs text-slate-500 mt-1">Total defined cases</div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-semibold text-emerald-600">{caseAutoPct}%</span>
                  <span className="text-slate-400">automated</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wider">Pass Rate</span>
                  <Activity size={18} />
                </div>
                <div className="my-3">
                  <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {loading ? '—' : stats?.passRate === null ? '—' : `${stats.passRate}%`}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Overall verification score</div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500">{stats?.passed || 0} passed</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-rose-500 font-medium">{stats?.failed || 0} failed</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wider">Active Defects</span>
                  <AlertTriangle size={18} />
                </div>
                <div className="my-3">
                  <div className="text-3xl font-extrabold text-rose-600 dark:text-rose-400">
                    {loading ? '—' : stats?.openDefects}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Requiring developer attention</div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-rose-600 font-semibold">{stats?.criticalDefects} Critical</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-amber-600">{stats?.majorDefects} Major</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wider">Runs Completed</span>
                  <CheckCircle2 size={18} />
                </div>
                <div className="my-3">
                  <div className="text-3xl font-extrabold">{loading ? '—' : stats?.completedRuns}</div>
                  <div className="text-xs text-slate-500 mt-1">Out of {stats?.testRuns} total runs</div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-semibold text-indigo-600">{runPct}%</span>
                  <span className="text-slate-400">total completion</span>
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Execution Status Donut */}
              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between lg:col-span-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Execution Status</h3>
                  <p className="text-xs text-slate-500">Breakdown of recent execution outcomes</p>
                </div>

                <div className="my-6 flex justify-center">
                  <HighFidelityPieChart
                    passed={stats?.passed ?? 0}
                    failed={stats?.failed ?? 0}
                    blocked={stats?.blocked ?? 0}
                    notRun={stats?.notRun ?? 0}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Passed</span>
                    <span className="ml-auto text-xs font-bold">{stats?.passed}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Failed</span>
                    <span className="ml-auto text-xs font-bold">{stats?.failed}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Blocked</span>
                    <span className="ml-auto text-xs font-bold">{stats?.blocked}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Not Run</span>
                    <span className="ml-auto text-xs font-bold">{stats?.notRun}</span>
                  </div>
                </div>
              </div>

              {/* Automation Ratio */}
              <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Automation Ratio</h3>
                  <p className="text-xs text-slate-500">Manual vs. Automated test distribution</p>
                </div>

                <div className="my-auto space-y-6">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-2">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-600"></span> Automated
                      </span>
                      <span>{stats?.automated} ({caseAutoPct}%)</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${caseAutoPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-2">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-slate-400"></span> Manual
                      </span>
                      <span>{stats?.manual} ({100 - caseAutoPct}%)</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-slate-400 rounded-full transition-all duration-500" style={{ width: `${100 - caseAutoPct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg text-xs text-slate-500">
                  High automation coverage improves regression cycle speed.
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between lg:col-span-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Activity</h3>
                  <Link href="/reports" className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-0.5">
                    View all <ArrowRight size={12} />
                  </Link>
                </div>
                <p className="text-xs text-slate-500">Live events across all projects</p>
              </div>

              <div className="space-y-3 my-4">
                {stats?.recent?.length ? (
                  stats.recent.slice(0, 5).map((a, i) => (
                    <div key={i} className="flex items-start gap-3 text-xs">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{a.title}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider">{a.type}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {a.date ? new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-slate-400">No recent events recorded.</div>
                )}
              </div>

              <Link href="/test-cases" className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-center text-xs font-semibold rounded-lg transition-colors">
                Go to Test Cases
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// High-Fidelity Pie Chart Component
function HighFidelityPieChart({ passed, failed, blocked, notRun }: { passed: number, failed: number, blocked: number, notRun: number }) {
  const total = passed + failed + blocked + notRun;
  if (total === 0) return (
    <div className="flex flex-col items-center justify-center h-48 w-48 mx-auto text-slate-400">
      <div className="w-10 h-10 mb-2 opacity-20">📊</div>
      <span className="text-xs font-medium">No Data Available</span>
    </div>
  );

  const slices = [
    { value: passed, color: '#10b981', label: 'Passed' },
    { value: failed, color: '#f43f5e', label: 'Failed' },
    { value: blocked, color: '#fbbf24', label: 'Blocked' },
    { value: notRun, color: '#94a3b8', label: 'Not Run' }
  ].filter(s => s.value > 0);

  let cumulativePercent = 0;

  function getCoordinatesForPercent(percent: number) {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  }

  return (
    <div className="relative flex items-center justify-center p-4">
      <svg viewBox="-1.15 -1.15 2.3 2.3" className="w-44 h-44 -rotate-90">
        {slices.map((slice, i) => {
          const [startX, startY] = getCoordinatesForPercent(cumulativePercent);
          cumulativePercent += slice.value / total;
          const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
          const largeArcFlag = slice.value / total > 0.5 ? 1 : 0;
          const pathData = [
            `M ${startX} ${startY}`,
            `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
            `L 0 0`,
          ].join(' ');
          return (
            <path
              key={i}
              d={pathData}
              fill={slice.color}
              className="transition-all duration-300 hover:opacity-80"
              stroke="white"
              strokeWidth="0.03"
            />
          );
        })}
        <circle r="0.65" className="fill-white dark:fill-slate-900" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{total}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Tests</span>
      </div>
    </div>
  );
}