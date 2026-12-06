"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FolderKanban, Flag, FileText,
  Calendar, Layers, CheckSquare,
  PlayCircle, Bug, GitFork,
  BarChart3, Sparkles, ScrollText, Settings,
} from 'lucide-react';

const groups = [
  {
    label: 'Overview',
    items: [{ name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Workspace',
    items: [
      { name: 'Projects', href: '/projects', icon: FolderKanban },
      { name: 'Milestones', href: '/milestones', icon: Flag },
      { name: 'Requirements', href: '/requirements', icon: FileText },
    ],
  },
  {
    label: 'Test design',
    items: [
      { name: 'Test Plans', href: '/test-plans', icon: Calendar },
      { name: 'Test Suites', href: '/test-suites', icon: Layers },
      { name: 'Test Cases', href: '/test-cases', icon: CheckSquare },
    ],
  },
  {
    label: 'Execution',
    items: [
      { name: 'Test Runs & Results', href: '/test-runs', icon: PlayCircle },
      { name: 'Defects', href: '/defects', icon: Bug },
      { name: 'Traceability', href: '/traceability', icon: GitFork },
    ],
  },
  {
    label: 'Insights',
    items: [
      { name: 'Reports', href: '/reports', icon: BarChart3 },
      { name: 'AI Assistant', href: '/ai-assistant', icon: Sparkles },
      { name: 'Audit Log', href: '/audit-log', icon: ScrollText },
      { name: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="w-64 relative h-screen shrink-0 flex flex-col bg-white dark:bg-[#0b111a] border-r border-[#d8dee4] dark:border-[#28374d]/70 select-none"
      aria-label="Primary navigation"
    >
      <div className="gap-3 px-4 h-16 shrink-0 flex items-center border-b border-[#d8dee4] dark:border-[#28374d]/70">
        <div className="w-10 h-10 rounded-full bg-[#667eea] text-white flex items-center justify-center font-bold text-xl shrink-0">Q</div>
        <span className="min-w-0 flex-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white" title="QA Management Platform">QMP</span>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3" aria-label="Workspace">
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="px-2 mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                {group.label}
              </h2>
              <ul className="space-y-0.5">
                {group.items.map(({ name, href, icon: Icon }) => {
                  const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex h-9 items-center rounded-md text-sm transition-colors gap-3 px-2.5 ${
                          active
                            ? 'bg-[var(--qa-primary)] text-white dark:text-white font-medium before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-r before:bg-[var(--qa-primary)] dark:before:bg-[#667eea]'
                            : 'text-slate-600 dark:text-slate-200 hover:bg-[var(--qa-secondary)] dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white dark:text-white' : 'text-slate-500 dark:text-slate-300'}`} strokeWidth={1.8} />
                        <span className="truncate">{name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </nav>

      <div className="justify-between px-4 h-12 shrink-0 border-t border-[#d8dee4] dark:border-[#28374d]/70 flex items-center">
        <span className="text-xs text-slate-500 dark:text-slate-300">QMP</span>
        <span className="rounded border border-[#d8dee4] dark:border-[#28374d] bg-[#f5f7f9] dark:bg-[#182232] px-1.5 py-0.5 text-xs font-medium text-slate-500 dark:text-slate-300">v1.0</span>
      </div>
    </aside>
  );
}