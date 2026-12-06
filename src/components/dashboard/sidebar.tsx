"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FolderKanban, Flag, FileText,
  Calendar, Layers, CheckSquare,
  PlayCircle, Bug, GitFork,
  BarChart3, Sparkles, ScrollText, Settings, ShieldCheck,
  PanelLeftClose, PanelLeftOpen,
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
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`${collapsed ? 'w-[68px]' : 'w-72'} relative h-screen shrink-0 flex flex-col bg-white dark:bg-[#0b111a] border-r border-[#d8dee4] dark:border-[#28374d]/70 transition-[width] duration-200 ease-out select-none`}
      aria-label="Primary navigation"
    >
      <div className={`${collapsed ? 'justify-center px-2' : 'gap-3 px-4'} h-16 shrink-0 flex items-center border-b border-[#d8dee4] dark:border-[#28374d]/70`}>
        <div className="w-8 h-8 rounded-full bg-[#667eea] text-white flex items-center justify-center font-bold">Q</div>
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">QA Management</div>
            <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">Platform</div>
          </div>
        )}
                <Button variant="ghost" size="sm" type="button" className="border-0 shadow-none outline-none ring-0 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </Button>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3" aria-label="Workspace">
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.label}>
              {!collapsed && (
                <h2 className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-500">
                  {group.label}
                </h2>
              )}
              <ul className="space-y-0.5">
                {group.items.map(({ name, href, icon: Icon }) => {
                  const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        title={collapsed ? name : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex h-9 items-center rounded-md text-[13px] transition-colors ${collapsed ? 'justify-center px-0' : 'gap-3 px-2.5'} ${
                          active
                            ? 'bg-[var(--qa-primary)] text-white dark:text-[#66d95a] font-medium before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-[var(--qa-primary)] dark:before:bg-[#32722b]'
                            : 'text-[#4f6174] dark:text-[#64748b] hover:bg-[var(--qa-secondary)] dark:hover:bg-[#28374d]/70 hover:text-[#1d2d3e]'
                        }`}
                      >
                        <Icon className={`h-[17px] w-[17px] shrink-0 ${active ? 'text-white dark:text-[#66d95a]' : 'text-[#64748b] dark:text-[#64748b]'}`} strokeWidth={1.8} />
                        {!collapsed && <span className="truncate">{name}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </nav>

      <div className={`${collapsed ? 'justify-center px-1' : 'justify-between px-4'} h-12 shrink-0 border-t border-[#d8dee4] dark:border-[#28374d]/70 flex items-center`}>
        {!collapsed && <span className="text-[11px] text-slate-500 dark:text-slate-400">QA Management Platform</span>}
        <span className="rounded border border-[#d8dee4] dark:border-[#28374d] bg-[#f5f7f9] dark:bg-[#182232] px-1.5 py-0.5 text-[10px] font-medium text-[#64748b] dark:text-[#a3a6b9]">v1.0</span>
      </div>
    </aside>
  );
}
