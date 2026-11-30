"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FolderKanban,
  Flag,
  FileText,
  ClipboardList,
  Layers,
  ListChecks,
  PlayCircle,
  Bug,
  GitBranch,
  BarChart3,
  Sparkles,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const groups = [
  {
    label: 'OVERVIEW',
    dotColor: 'bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.7)]',
    items: [{ href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard }],
  },
  {
    label: 'WORKSPACE',
    dotColor: 'bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.7)]',
    items: [
      { href: '/projects', label: 'Projects', Icon: FolderKanban },
      { href: '/milestones', label: 'Milestones', Icon: Flag },
      { href: '/requirements', label: 'Requirements', Icon: FileText },
    ],
  },
  {
    label: 'TEST DESIGN',
    dotColor: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]',
    items: [
      { href: '/test-plans', label: 'Test Plans', Icon: ClipboardList },
      { href: '/test-suites', label: 'Test Suites', Icon: Layers },
      { href: '/test-cases', label: 'Test Cases', Icon: ListChecks },
    ],
  },
  {
    label: 'EXECUTION',
    dotColor: 'bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.7)]',
    items: [
      { href: '/test-runs', label: 'Test Runs & Results', Icon: PlayCircle },
      { href: '/defects', label: 'Defects', Icon: Bug },
      { href: '/traceability', label: 'Traceability', Icon: GitBranch },
    ],
  },
  {
    label: 'INSIGHTS',
    dotColor: 'bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.7)]',
    items: [
      { href: '/reports', label: 'Reports', Icon: BarChart3 },
      { href: '/ai-assistant', label: 'AI Assistant', Icon: Sparkles },
      { href: '/settings', label: 'Settings', Icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-64 shrink-0 h-screen flex flex-col bg-white dark:bg-[#0B1220] border-r border-slate-200 dark:border-[#1E293B] transition-colors duration-200 select-none overflow-hidden">
      {/* Header / Logo */}
      <div className="h-12 shrink-0 flex items-center gap-2.5 px-3.5 border-b border-slate-200 dark:border-[#1E293B]">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#2563EB] via-[#3B82F6] to-[#6366F1] flex items-center justify-center shrink-0 shadow-sm">
          <ShieldCheck className="w-4 h-4 text-white stroke-[2.2]" />
        </div>
        <span className="text-[14px] font-bold text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
          QA Management Platform
        </span>
      </div>

      {/* Nav items — Proper visual hierarchy: Headers (14px) > Items (13px) */}
      <nav className="flex-1 overflow-hidden flex flex-col px-3 py-1.5 gap-2 justify-between">
        {groups.map((g) => (
          <div key={g.label} className="shrink-0">
            {/* Header: Prominent 14px uppercase category anchor */}
            <div className="flex items-center gap-2 px-1 mb-1">
              <span className={`w-2 h-2 rounded-full ${g.dotColor} shrink-0`} />
              <span className="text-[14px] font-bold tracking-normal uppercase text-slate-700 dark:text-slate-300">
                {g.label}
              </span>
            </div>
            {/* Subordinate Items: 13px */}
            <div className="flex flex-col gap-[2px]">
              {g.items.map(({ href, label, Icon }) => {
                const active = pathname === href || pathname?.startsWith(href + '/');
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`h-[33px] flex items-center gap-2.5 px-2.5 rounded-md text-[13px] font-normal transition-colors outline-none shrink-0 ${
                      active
                        ? 'bg-slate-100 dark:bg-[#1E293B] text-blue-600 dark:text-blue-400 font-medium'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#1E293B]/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      size={16}
                      strokeWidth={1.8}
                      className={`shrink-0 ${
                        active
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="h-9 shrink-0 px-3.5 border-t border-slate-200 dark:border-[#1E293B] flex items-center justify-between bg-slate-50/50 dark:bg-transparent">
        <span className="text-[12px] font-normal text-slate-500 dark:text-slate-400">Test Management</span>
        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/60 px-1.5 py-0.5 rounded shadow-sm">
          v1.0
        </span>
      </div>
    </aside>
  );
}
