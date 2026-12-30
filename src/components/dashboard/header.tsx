'use client';
import { HeaderSearch } from '@/components/ui/header-search';
import { HeaderLanguage } from '@/components/ui/header-language';
import { useTranslation } from '@/lib/i18n';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Building2, ChevronDown, User, LogOut, Moon, Sun, Menu, RotateCcw, Globe, Search } from 'lucide-react';
import { toast } from 'sonner';
import { isDemoEmail, isSandboxEmail } from '@/lib/demo-account';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Header() {
  const pathname = usePathname();
  const { tx } = useTranslation();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [resettingSandbox, setResettingSandbox] = useState(false);
  const [dark, setDark] = useState(true);
  const [initials, setInitials] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState<string | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const [orgRole, setOrgRole] = useState<string | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('qa_theme') : null;
    const isDark = saved !== 'light';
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
      const name = isSandboxEmail(user.email) ? 'Sandbox User' : isDemoEmail(user.email) ? 'Demo Viewer' : String(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User');
      setFullName(name);
      const parts = name.trim().split(/\s+/).filter(Boolean);
      setInitials((parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] || 'U').slice(0, 2)).toUpperCase());
    });
  }, []);
  useBrowserLayoutEffect(() => {
    let cancelled = false;
    const cachedHasOrg = sessionStorage.getItem('qmp_has_org');
    if (cachedHasOrg !== null) {
      setOrgName(sessionStorage.getItem('qmp_org_name') || null);
      setOrgRole(sessionStorage.getItem('qmp_org_role') || null);
      setOrgLoading(false);
    }
    async function loadOrganization() {
      try {
        const res = await fetch('/api/organizations', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        const list = Array.isArray(data?.organizations) ? data.organizations : Array.isArray(data) ? data : [];
        const first = list[0];
        const name = first?.organization?.name ?? first?.name ?? first?.organization_name ?? first?.organizations?.name ?? first?.org?.name ?? null;
        const role = first?.role ? String(first.role) : null;
        if (cancelled) return;
        setOrgName(name ? String(name) : null);
        setOrgRole(role);
        sessionStorage.setItem('qmp_has_org', list.length > 0 ? '1' : '0');
        sessionStorage.setItem('qmp_org_name', name ? String(name) : '');
        sessionStorage.setItem('qmp_org_role', role ?? '');
      } catch {
        if (!cancelled && cachedHasOrg === null) {
          setOrgName(null);
          setOrgRole(null);
        }
      } finally {
        if (!cancelled) setOrgLoading(false);
      }
    }
    void loadOrganization();
    const onOrganizationChanged = () => { void loadOrganization(); };
    window.addEventListener('qmp:organization-changed', onOrganizationChanged);
    return () => {
      cancelled = true;
      window.removeEventListener('qmp:organization-changed', onOrganizationChanged);
    };
  }, [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  useEffect(() => {
    if (!mobileSearchOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileSearchOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileSearchOpen]);
  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true); setOpen(false);
    try {
      sessionStorage.removeItem('qmp_has_org');
      sessionStorage.removeItem('qmp_org_name');
      sessionStorage.removeItem('qmp_org_role');
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      await supabase.auth.signOut();
      window.location.href = '/auth/login';
    } catch { window.location.href = '/auth/login'; }
  };
  const goToProfile = () => { setOpen(false); window.location.href = '/profile'; };
  const handleResetSandbox = async () => {
    if (resettingSandbox) return;
    setResettingSandbox(true);
    try {
      const res = await fetch('/api/auth/sandbox-login', { method: 'POST' });
      if (!res.ok) throw new Error('sandbox reset failed');
      sessionStorage.removeItem('qmp_has_org');
      sessionStorage.removeItem('qmp_org_name');
      sessionStorage.removeItem('qmp_org_role');
      window.location.href = '/dashboard';
    } catch {
      toast.error(tx('Sandbox reset failed. Please try again.'));
      setResettingSandbox(false);
    }
  };
  return (
    <header className="qmp-header flex min-w-0 items-center justify-between px-3 sm:px-6 gap-2 shrink-0 sticky top-0 z-30">
      {/* Left: mobile menu + global search */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button type="button" aria-label={tx('Toggle sidebar')} onClick={() => window.dispatchEvent(new CustomEvent('qa:toggle-sidebar'))} className="qmp-icon-btn -ml-1 shrink-0 w-10">
          <Menu className="w-5 h-5" />
        </button>
        {orgName ? (
          <>
            {/* Desktop: full search bar */}
            <div className="hidden sm:block flex-1 min-w-0 max-w-md">
              <HeaderSearch />
            </div>
            {/* Mobile: search icon toggles inline search */}
            <div className="sm:hidden flex-1 min-w-0">
              {mobileSearchOpen ? (
                <div className="flex items-center gap-1">
                  <div className="flex-1 min-w-0">
                    <HeaderSearch />
                  </div>
                  <button type="button" onClick={() => setMobileSearchOpen(false)} aria-label={tx('Close search')} className="qmp-icon-btn w-8 h-8 shrink-0">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setMobileSearchOpen(true)} aria-label={tx('Search')} className="qmp-icon-btn w-10">
                  <Search className="w-5 h-5" />
                </button>
              )}
            </div>
          </>
        ) : <div className="flex-1" />}
        <div className="hidden lg:block w-2 shrink-0" />
      </div>
      {/* Right: workspace, primary action, theme, account */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {orgLoading ? null : orgName ? (
          <Link href="/settings" className="qmp-pill inline-flex max-w-[7.5rem] sm:max-w-none" title={orgName}>
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{orgName}</span>
          </Link>
        ) : pathname !== '/projects' && pathname !== '/organizations/new' ? (
          <Link href="/organizations/new" className="qmp-btn qmp-btn-primary inline-flex px-2.5 sm:px-3.5">
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{tx('Create Organization')}</span>
          </Link>
        ) : null}
        {orgRole === 'viewer' && (
          <span className="qmp-pill hidden sm:inline-flex">{tx('Read-only demo')}</span>
        )}
        {isSandboxEmail(email) && orgName && (
          <>
            <span className="qmp-pill hidden md:inline-flex">{tx('Sandbox demo')}</span>
            <button type="button" onClick={() => void handleResetSandbox()} disabled={resettingSandbox} aria-label={tx('Reset sandbox')} title={tx('Reset sandbox')} className="qmp-btn px-2.5">
              <RotateCcw className={`w-4 h-4 shrink-0 ${resettingSandbox ? 'animate-spin' : ''}`} />
              <span className="hidden lg:inline">{tx('Reset sandbox')}</span>
            </button>
          </>
        )}
        <button type="button" onClick={toggleTheme} aria-label={tx('Toggle theme')} className="qmp-icon-btn">
          {dark ? <Sun className="w-[1.125rem] h-[1.125rem]" /> : <Moon className="w-[1.125rem] h-[1.125rem]" />}
        </button>
        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label={tx('Account menu')} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-1.5 rounded-lg p-0.5 sm:pr-1.5 hover:bg-[var(--app-hover)] transition-colors">
            <span className="qmp-avatar">{initials}</span>
            <ChevronDown className={`w-4 h-4 text-[var(--app-muted)] transition-transform hidden sm:block ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && (
            <div role="menu" className="qmp-menu absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-[16rem] sm:w-60 z-50">
              <div className="px-2.5 py-2 mb-1 border-b border-[var(--app-border)]">
                <p className="text-[0.8125rem] font-medium text-[var(--app-text)] truncate">{fullName}</p>
                {email && <p className="text-[0.71875rem] text-[var(--app-muted)] truncate mt-0.5 break-all">{isSandboxEmail(email) ? tx('Sandbox demo') : isDemoEmail(email) ? tx('Read-only demo') : email}</p>}
              </div>
              {/* Language selector moved into account menu */}
              <div className="px-2.5 py-1.5 border-b border-[var(--app-border)]">
                <div className="flex items-center gap-2 text-[0.8125rem] text-[var(--app-text-2)]">
                  <Globe className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{tx('Language')}</span>
                  <span className="-mr-1"><HeaderLanguage compact /></span>
                </div>
              </div>
              <button type="button" role="menuitem" onClick={goToProfile} className="qmp-menu-item">
                <User className="w-4 h-4 shrink-0" /> {tx('My Profile')}
              </button>
              <button type="button" role="menuitem" onClick={() => void handleSignOut()} disabled={signingOut} className="qmp-menu-item is-danger">
                <LogOut className="w-4 h-4 shrink-0" /> {signingOut ? tx('Signing out...') : tx('Sign Out')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
