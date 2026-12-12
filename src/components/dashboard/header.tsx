'use client';
import { HeaderSearch } from '@/components/ui/header-search';
import { HeaderLanguage } from '@/components/ui/header-language';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Building2, Plus, ChevronDown, User, LogOut, Moon, Sun, Menu } from 'lucide-react';
// PHASE 1 FIX 2 — Header: "New Project" must show at 375px
// BEFORE (wrong): <span>QA Platform</span> + New Project<span>New</span> -> at 375px showed "New" only
// AFTER: No QA Platform text at all. Button always says "New Project", compact so it fits 375px.
// Desktop unchanged.

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [dark, setDark] = useState(false);
  const [initials, setInitials] = useState('MH');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('Milo Haireche');
  const [orgName, setOrgName] = useState<string | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('qa_theme') : null;
    const isDark = saved ? saved === 'dark' : document.documentElement.classList.contains('dark');
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);
  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('qa_theme', next ? 'dark' : 'light');
  };
  useEffect(() => {
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setEmail(user.email ?? '');
      const name = String(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Milo Haireche');
      setFullName(name);
      const parts = name.trim().split(/\s+/);
      setInitials(((parts[0]?.[0] || 'M') + (parts[1]?.[0] || 'H')).toUpperCase());
    });
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/organizations', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        const list = Array.isArray(data?.organizations) ? data.organizations : Array.isArray(data) ? data : [];
        const first = list[0];
        const name = first?.organization?.name ?? first?.name ?? first?.organization_name ?? first?.organizations?.name ?? first?.org?.name ?? null;
        setOrgName(name ? String(name) : null);
      } catch { setOrgName(null); } finally { setOrgLoading(false); }
    })();
  }, []);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true); setOpen(false);
    try {
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      await supabase.auth.signOut();
      window.location.href = '/auth/login';
    } catch { window.location.href = '/auth/login'; }
  };
  const goToProfile = () => { setOpen(false); window.location.href = '/profile'; };
  return (
    <header className="h-14 sm:h-16 bg-white/80 dark:bg-[#0b111a]/80 backdrop-blur-md border-b border-[#d8dee4] dark:border-[#28374d] flex min-w-0 items-center justify-between px-2 sm:px-6 gap-1 sm:gap-2 shrink-0 sticky top-0 z-30">
      {/* LEFT — hamburger only. No "QA Platform" text — that was the Phase 1 mistake. */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        <button type="button" aria-label="Open menu" onClick={() => window.dispatchEvent(new CustomEvent('qa:toggle-sidebar'))} className="lg:hidden w-11 h-9 -ml-2 shrink-0 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
          <Menu className="w-5 h-5" />
        </button>
      <HeaderSearch />
        <div className="hidden lg:block flex-1" />
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {orgLoading ? (
          <span className="hidden sm:flex items-center gap-2 h-9 px-3 sm:px-4 rounded-xl bg-[#f5f7f9] dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] text-xs font-normal text-slate-700 dark:text-white animate-pulse min-w-0 text-slate-700 dark:text-white"><Building2 className="w-4 h-4 shrink-0" /> <span className="truncate max-w-[120px] sm:max-w-[180px]">Loading...</span></span>
        ) : orgName ? (
          <Link href="/settings" className="hidden sm:flex items-center gap-2 h-9 px-3 sm:px-4 rounded-xl bg-[#f5f7f9] dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] hover:bg-[#e2e8f0] dark:hover:bg-[#28374d]/70 text-xs font-normal text-slate-700 dark:text-white transition-all max-w-[120px] sm:max-w-[180px] truncate min-w-0 lg:text-[13px] lg:leading-5 lg:tracking-normal"><Building2 className="w-4 h-4 shrink-0" /> <span className="truncate text-slate-700 dark:text-white">{orgName}</span></Link>
        ) : (
          <Link href="/organizations/new" className="hidden sm:flex items-center gap-2 h-9 px-3 sm:px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal shadow-lg shadow-[#667eea]/20 transition-all lg:text-[13px] lg:leading-5 lg:tracking-normal"><Building2 className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Create Organization</span></Link>
        )}
        <HeaderLanguage />
        {pathname !== '/projects' && (
          <Link href="/projects/new" className="flex items-center gap-1.5 h-9 px-3 sm:px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal shadow-lg shadow-[#667eea]/20 transition-all whitespace-nowrap shrink-0 lg:text-[13px] lg:leading-5 lg:tracking-normal">
            <Plus className="w-4 h-4 shrink-0" /> New Project
          </Link>
        )}
        <button type="button" onClick={toggleTheme} aria-label="Toggle theme" className="w-11 h-9 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal">{dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}</button>
        <div ref={menuRef} className="relative ml-1">
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Account menu" className="flex items-center gap-2 hover:opacity-80 transition-opacity min-h-[44px] sm:min-h-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[11px] font-normal flex items-center justify-center shadow-md">{initials}</div>
            <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''} hidden sm:block`} />
          </button>
          {open && (
            <div className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-[16rem] sm:w-56 bg-white dark:bg-[#182232] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50 p-2">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700/50 mb-1">
                <p className="text-xs font-normal text-slate-900 dark:text-white truncate">{fullName}</p>
                {email && <p className="text-[11px] text-slate-700 dark:text-white truncate mt-0.5 break-all">{email}</p>}
              </div>
              <button type="button" onClick={goToProfile} className="w-full flex items-center gap-3 px-3 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-normal text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-left transition-colors lg:text-[13px] lg:leading-5 lg:tracking-normal"><User className="w-4 h-4" /> My Profile</button>
              <button type="button" onClick={() => void handleSignOut()} disabled={signingOut} className="w-full flex items-center gap-3 px-3 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-normal text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl text-left transition-colors"><LogOut className="w-4 h-4" /> {signingOut ? 'Signing out...' : 'Sign Out'}</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}