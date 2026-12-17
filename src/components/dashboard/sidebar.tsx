'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, FolderKanban, Flag, FileText, ClipboardList, Layers,
  ListChecks, PlayCircle, Bug, GitBranch, BarChart3, Sparkles, ScrollText, Settings, X,
} from 'lucide-react';
import { LanguageSelectorSimple } from '@/components/ui/language-selector';

// PHASE 1 FIX — Branding restored to 60a8d609
// BEFORE (wrong Phase 1): green check + "QA Management Platform" + footer "Test Management v2.4"
// AFTER (correct): QMP pill logo + footer "QMP v1.0", same light/dark sidebar as 60a8d609
// Desktop + drawer both use the SAME QMP branding. No other change.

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

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 overflow-y-auto flex flex-col px-3 py-3 gap-3">
      {groups.map((g) => (
        <div key={g.label} className="shrink-0">
          <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-1">{g.label}</p>
          <div className="flex flex-col gap-0.5">
            {g.items.map(({ href, label, Icon }) => {
              const active = pathname === href || pathname?.startsWith(href + '/');
              return (
                <Link key={href} href={href} onClick={onNavigate}
                  className={`min-h-[44px] lg:min-h-0 lg:h-9 flex items-center gap-2.5 px-2.5 rounded-xl text-[13px] font-normal transition-colors ${active ? 'bg-[#667eea] text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B] hover:text-slate-900 dark:hover:text-white'}`}>
                  <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      <div className="shrink-0">
      </div>
    </nav>
  );
}

function SidebarLogo() {
  return (
    <Link href="/dashboard" aria-label="QMP home" className="flex w-full">
      <span className="flex w-full items-center justify-center h-9 px-3.5 rounded-full bg-[#667eea] text-white text-xs font-bold tracking-wide leading-none">QMP</span>
    </Link>
  );
}

function SidebarFooter() {
  return (
    <div className="shrink-0 px-4 py-2.5 border-t-[0.5px] border-[#e9edf1] dark:border-[#1e293b]/60 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-normal text-slate-500 dark:text-slate-400">QMP</span>
        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#1E293B] px-1.5 py-0.5 rounded">v1.0</span>
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const toggle = () => setOpen((v) => !v);
    const close = () => setOpen(false);
    window.addEventListener('qa:toggle-sidebar', toggle);
    window.addEventListener('qa:close-sidebar', close);
    return () => { window.removeEventListener('qa:toggle-sidebar', toggle); window.removeEventListener('qa:close-sidebar', close); };
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  return (
    <>
      {/* DESKTOP — QMP branding, same as 60a8d609 */}
      <aside className="hidden lg:flex w-60 shrink-0 h-screen flex-col bg-white dark:bg-[#141d28] border-r-[0.5px] border-[#e9edf1] dark:border-[#1e293b]/60 overflow-hidden">
        <div className="h-16 shrink-0 flex items-center px-4 border-b-[0.5px] border-[#e9edf1] dark:border-[#1e293b]/60">
          <SidebarLogo />
        </div>
        <NavContent />
        <SidebarFooter />
      </aside>
      {/* MOBILE DRAWER — same QMP branding */}
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/50 lg:hidden" />}
      <aside ref={(el) => { if (el) (el as HTMLElement & { inert: boolean }).inert = !open; }} className={`fixed inset-y-0 left-0 z-50 w-[280px] max-w-[calc(100vw-1rem)] flex flex-col bg-white dark:bg-[#141d28] border-r-[0.5px] border-[#e9edf1] dark:border-[#1e293b]/60 transition-transform duration-200 lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-16 shrink-0 flex items-center px-4 border-b-[0.5px] border-[#e9edf1] dark:border-[#1e293b]/60">
          <SidebarLogo />
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="ml-auto w-11 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E293B]"><X className="w-5 h-5" /></button>
        </div>
        <NavContent onNavigate={() => setOpen(false)} />
        <SidebarFooter />
      </aside>
    </>
  );
}