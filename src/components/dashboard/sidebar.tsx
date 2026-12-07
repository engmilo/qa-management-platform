'use client';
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
  ScrollText,
  Settings,
} from 'lucide-react';

const groups = [
  { label: 'OVERVIEW', items: [{ href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard }] },
  { label: 'WORKSPACE', items: [
    { href: '/projects', label: 'Projects', Icon: FolderKanban },
    { href: '/milestones', label: 'Milestones', Icon: Flag },
    { href: '/requirements', label: 'Requirements', Icon: FileText },
  ]},
  { label: 'TEST DESIGN', items: [
    { href: '/test-plans', label: 'Test Plans', Icon: ClipboardList },
    { href: '/test-suites', label: 'Test Suites', Icon: Layers },
    { href: '/test-cases', label: 'Test Cases', Icon: ListChecks },
  ]},
  { label: 'EXECUTION', items: [
    { href: '/test-runs', label: 'Test Runs & Results', Icon: PlayCircle },
    { href: '/defects', label: 'Defects', Icon: Bug },
    { href: '/traceability', label: 'Traceability', Icon: GitBranch },
  ]},
  { label: 'INSIGHTS', items: [
    { href: '/reports', label: 'Reports', Icon: BarChart3 },
    { href: '/ai-assistant', label: 'AI Assistant', Icon: Sparkles },
    { href: '/audit-log', label: 'Audit Log', Icon: ScrollText },
    { href: '/settings', label: 'Settings', Icon: Settings },
  ]},
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-52 shrink-0 h-screen flex flex-col bg-white dark:bg-[#141d28] border-r border-[#d8dee4] dark:border-[#222e3e] overflow-hidden">
      <div className="h-12 shrink-0 flex items-center px-4 border-b border-[#d8dee4] dark:border-[#222e3e]">
        <Link href="/dashboard" aria-label="QMP home" className="inline-flex">
          <span className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[#667eea] text-white text-[13px] font-extrabold tracking-[0.05em] leading-none shadow-lg shadow-[#667eea]/20">
            QMP
          </span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto flex flex-col px-3 py-3 gap-3">
        {groups.map((g) => (
          <div key={g.label} className="shrink-0">
            {/* UNDERLINE: bottom border under each section header, so headers read as headers, not items */}
            <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-1 pb-1.5 border-b border-slate-200 dark:border-slate-700">{g.label}</p>
            <div className="flex flex-col gap-0.5 mt-1">
              {g.items.map(({ href, label, Icon }) => {
                const active = pathname === href || pathname?.startsWith(href + '/');
                return (
                  <Link key={href} href={href} className={`h-8 flex items-center gap-2.5 px-2.5 rounded-lg text-[13px] font-normal transition-colors ${active ? 'bg-[#667eea] text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B] hover:text-slate-900 dark:hover:text-white'}`}>
                    <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 px-4 py-2.5 border-t border-[#d8dee4] dark:border-[#222e3e] flex items-center justify-between">
        <span className="text-[13px] font-normal text-slate-500 dark:text-slate-400">QMP</span>
        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#1E293B] px-1.5 py-0.5 rounded">v1.0</span>
      </div>
    </aside>
  );
}
