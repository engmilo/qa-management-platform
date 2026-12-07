"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Building2, Plus, ChevronDown, User, LogOut, Moon, Sun } from 'lucide-react';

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
  const [hasOrg, setHasOrg] = useState(false);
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
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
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
        // FIX - root cause found from your API paste:
        // /api/organizations/members returns { members: [...] } with NO organization.name.
        // Old code did: name = data.organization?.name || '' -> '' -> showed Create Organization,
        // even though members.length > 0 and user DID have an org.
        // /api/organizations returns { organizations: [{ role, organization: { name: 'Zamir Oy' } }] }
        // That is where the name actually lives. So fetch BOTH, get has from members, name from organizations.
        const [membersRes, orgsRes] = await Promise.all([
          fetch('/api/organizations/members', { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({})),
          fetch('/api/organizations', { cache: 'no-store' }).then((r) => r.json().catch(() => ({}))).catch(() => ({})),
        ]);
        const members = membersRes.members ?? membersRes.users ?? [];
        const has = members.length > 0;
        // Name from members API if it ever returns it, otherwise from organizations list.
        let name = membersRes.organization?.name || membersRes.org?.name || '';
        if (!name) {
          const list = Array.isArray(orgsRes?.organizations) ? orgsRes.organizations : Array.isArray(orgsRes) ? orgsRes : [];
          const first = list[0];
          name = first?.organization?.name ?? first?.name ?? first?.organization_name ?? first?.organizations?.name ?? '';
        }
        // If we have a name, we have an org even if members list was empty (e.g. JR just created Test Organization).
        const finalHas = has || Boolean(name);
        setHasOrg(finalHas);
        setOrgName(finalHas && name ? String(name) : null);
      } catch {
        setOrgName(null);
        setHasOrg(false);
      } finally {
        setOrgLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setOpen(false);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      await supabase.auth.signOut();
      window.location.href = '/auth/login';
    } catch {
      window.location.href = '/auth/login';
    }
  };

  const goToProfile = () => {
    setOpen(false);
    window.location.href = '/profile';
  };

  return (
    <header className="h-12 bg-white/80 dark:bg-[#0b111a]/80 backdrop-blur-md border-b border-[#d8dee4] dark:border-[#28374d] flex items-center justify-between px-6 shrink-0 sticky top-0 z-40">
      <div className="flex-1"></div>
      <div className="flex items-center gap-3">
        {orgLoading ? (
          <span className="hidden sm:flex items-center gap-2 h-8 px-4 rounded-xl bg-[#f5f7f9] dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] text-xs font-normal text-[#4f6174] dark:text-[#64748b] animate-pulse">
            <Building2 className="w-4 h-4" /> Loading...
          </span>
        ) : hasOrg && orgName ? (
          <Link href="/settings"
            className="hidden sm:flex items-center gap-2 h-8 px-4 rounded-xl bg-[#f5f7f9] dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] hover:bg-[#e2e8f0] dark:hover:bg-[#28374d]/70 text-xs font-normal text-[#4f6174] dark:text-[#64748b] transition-all">
            <Building2 className="w-4 h-4" /> {orgName}
          </Link>
        ) : (
          <Link href="/organizations/new"
            className="hidden sm:flex items-center gap-2 h-8 px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal shadow-lg shadow-[#667eea]/20 transition-all">
            <Building2 className="w-4 h-4" /> Create Organization
          </Link>
        )}
        {hasOrg && pathname !== '/projects' && (
          <Link href="/projects/new"
            className="flex items-center gap-2 h-8 px-4 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-normal shadow-lg shadow-[#667eea]/20 transition-all">
            <Plus className="w-4 h-4" /> New Project
          </Link>
        )}
        <button type="button" onClick={toggleTheme} aria-label="Toggle theme"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <div ref={menuRef} className="relative ml-1">
          <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[11px] font-normal flex items-center justify-center shadow-md">
              {initials}
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && (
            <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-[#182232] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50 p-2">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700/50 mb-1">
                <p className="text-xs font-normal text-slate-900 dark:text-white truncate">{fullName}</p>
                {email && <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{email}</p>}
              </div>
              <button type="button" onClick={goToProfile}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-normal text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-left transition-colors">
                <User className="w-4 h-4" /> My Profile
              </button>
              <button type="button" onClick={() => void handleSignOut()} disabled={signingOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-normal text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg text-left transition-colors">
                <LogOut className="w-4 h-4" /> {signingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
