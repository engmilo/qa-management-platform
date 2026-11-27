'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FolderKanban, Flag, FileText,
  Calendar, Layers, CheckSquare,
  PlayCircle, Bug, GitFork,
  BarChart3, Sparkles, Settings, ShieldCheck,
} from 'lucide-react';

const groups = [
  { label: 'Overview', items: [{ name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }] },
  { label: 'Workspace', items: [
    { name: 'Projects', href: '/projects', icon: FolderKanban },
    { name: 'Milestones', href: '/milestones', icon: Flag },
    { name: 'Requirements', href: '/requirements', icon: FileText },
  ]},
  { label: 'Test Design', items: [
    { name: 'Test Plans', href: '/test-plans', icon: Calendar },
    { name: 'Test Suites', href: '/test-suites', icon: Layers },
    { name: 'Test Cases', href: '/test-cases', icon: CheckSquare },
  ]},
  { label: 'Execution', items: [
    { name: 'Test Runs & Results', href: '/test-runs', icon: PlayCircle },
    { name: 'Defects', href: '/defects', icon: Bug },
    { name: 'Traceability', href: '/traceability', icon: GitFork },
  ]},
  { label: 'Insights', items: [
    { name: 'Reports', href: '/reports', icon: BarChart3 },
    { name: 'AI Assistant', href: '/ai-assistant', icon: Sparkles },
    { name: 'Settings', href: '/settings', icon: Settings },
  ]},
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-64 bg-white dark:bg-[#0b111a] border-r border-slate-200 dark:border-slate-800/60 h-screen flex flex-col justify-between shrink-0 select-none shadow-[1px_0_10px_rgba(0,0,0,0.02)]">
      <div className="overflow-y-auto">
        <div className="h-16 px-6 flex items-center gap-3 shrink-0 border-b border-slate-100 dark:border-slate-800/40">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[2]" />
          </div>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight truncate">QA Platform</span>
        </div>

        <div className="px-3 pb-6">
          {groups.map((group) => (
            <div key={group.label} className="pt-6">
              <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                  const Icon = item.icon;
                  return (
                    <li key={item.name}>
                      <Link href={item.href}
                        className={`flex items-center gap-3 px-3 py-2 text-[13px] rounded-xl transition-all duration-200 font-medium ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400 shadow-sm border border-blue-100/50 dark:border-blue-900/20'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}>
                        <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600'}`} />
                        <span>{item.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 mx-3 mb-4 rounded-2xl bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/50">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold px-1 uppercase tracking-wider">
          <span>Version</span>
          <span className="bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 font-mono shadow-sm">v2.4.0</span>
        </div>
      </div>
    </aside>
  );
}

