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
    color: 'text-sky-400', // Electric Sky Blue
    items: [{ href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard }],
  },
  {
    label: 'WORKSPACE',
    color: 'text-indigo-400', // Indigo
    items: [
      { href: '/projects', label: 'Projects', Icon: FolderKanban },
      { href: '/milestones', label: 'Milestones', Icon: Flag },
      { href: '/requirements', label: 'Requirements', Icon: FileText },
    ],
  },
  {
    label: 'TEST DESIGN',
    color: 'text-amber-400', // Warm Amber
    items: [
      { href: '/test-plans', label: 'Test Plans', Icon: ClipboardList },
      { href: '/test-suites', label: 'Test Suites', Icon: Layers },
      { href: '/test-cases', label: 'Test Cases', Icon: ListChecks },
    ],
  },
  {
    label: 'EXECUTION',
    color: 'text-emerald-400', // Emerald Green (matches test execution)
    items: [
      { href: '/test-runs', label: 'Test Runs & Results', Icon: PlayCircle },
      { href: '/defects', label: 'Defects', Icon: Bug },
      { href: '/traceability', label: 'Traceability', Icon: GitBranch },
    ],
  },
  {
    label: 'INSIGHTS',
    color: 'text-purple-400', // Purple / AI Violet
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
    <aside className="w-64 shrink-0 h-screen flex flex-col bg-[#0B1220] border-r border-[#1E293B] overflow-hidden select-none">
      {/* Logo */}
      <div className="h-14 shrink-0 flex items-center gap-2.5 px-4 border-b border-[#1E293B]">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#2563EB] via-[#3B82F6] to-[#6366F1] flex items-center justify-center shrink-0 shadow-md shadow-blue-500/30">
          <ShieldCheck className="w-[18px] h-[18px] text-white stroke-[2.2]" />
        </div>
        <span className="text-[14.5px] font-bold text-white tracking-tight whitespace-nowrap">
          QA Management Platform
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-hidden flex flex-col px-3 py-3 gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <div key={g.label} className="shrink-0">
            {/* Illuminated Header with Distinct Color */}
            <p className={`text-[12px] font-bold tracking-wider uppercase px-2 mb-1.5 ${g.color}`}>
              {g.label}
            </p>
            <div className="flex flex-col gap-1">
              {g.items.map(({ href, label, Icon }) => {
                const active = pathname === href || pathname?.startsWith(href + '/');
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`relative h-11 flex items-center gap-3 px-3 rounded-lg text-[15px] transition-all duration-150 ${
                      active
                        ? 'bg-gradient-to-r from-blue-600/25 via-blue-500/15 to-transparent text-white font-medium border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.18)]'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Glowing active indicator bar */}
                    {active && (
                      <span className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-400 rounded-full shadow-[0_0_10px_#38bdf8]" />
                    )}

                    {/* Illuminated icon */}
                    <Icon
                      size={19}
                      strokeWidth={active ? 2.2 : 1.8}
                      className={`shrink-0 transition-all ${
                        active
                          ? 'text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.85)]'
                          : 'text-slate-400'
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
      <div className="shrink-0 px-4 py-3 border-t border-[#1E293B] flex items-center justify-between">
        <span className="text-[14px] font-normal text-slate-400">Test Management</span>
        <span className="text-[12px] font-medium text-slate-300 bg-[#1E293B] border border-slate-700/60 px-1.5 py-0.5 rounded shadow-sm">
          v1.0
        </span>
      </div>
    </aside>
  );
}