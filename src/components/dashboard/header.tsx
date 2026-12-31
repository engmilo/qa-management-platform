'use client';
import { HeaderSearch } from '@/components/ui/header-search';
import { HeaderLanguage } from '@/components/ui/header-language';
import { useTranslation } from '@/lib/i18n';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Building2, ChevronDown, User, LogOut, Moon, Sun, Menu, RotateCcw, Globe, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { isDemoEmail, isSandboxEmail } from '@/lib/demo-account';
import { filterHeaderSearchResults, mapOrganizationResults, type HeaderSearchResult } from '@/lib/header-search';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function asArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  return data.projects ?? data.testCases ?? data.test_cases ?? data.cases ?? data.testPlans ?? data.test_plans ?? data.plans ?? data.defects ?? data.requirements ?? data.data ?? data.items ?? [];
}
function titleOf(item: any): string {
  return item?.title ?? item?.name ?? item?.summary ?? item?.key ?? item?.code ?? String(item?.id ?? '');
}
function subOf(item: any): string {
  return item?.code ?? item?.testCaseCode ?? item?.test_case_code ?? item?.key ?? item?.defect_key ?? item?.status ?? '';
}
function mapItems(items: any[], kind: string, hrefBase: string): HeaderSearchResult[] {
  return items.map((it) => ({ id: String(it?.id ?? ''), title: titleOf(it), subtitle: subOf(it), kind, href: `${hrefBase}/${it?.id}` })).filter((r) => r.id);
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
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
  const [mobileQuery, setMobileQuery] = useState('');
  const [mobileResults, setMobileResults] = useState<HeaderSearchResult[]>([]);
  const [mobileSearching, setMobileSearching] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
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
  const closeMobileSearch = () => {
    setMobileSearchOpen(false);
    setMobileQuery('');
    setMobileResults([]);
    setMobileSearching(false);
    requestAnimationFrame(() => mobileSearchButtonRef.current?.focus());
  };
  const goToMobileResult = (result: HeaderSearchResult) => {
    setMobileSearchOpen(false);
    setMobileQuery('');
    setMobileResults([]);
    setMobileSearching(false);
    router.push(result.href);
  };
  useEffect(() => {
    if (!mobileSearchOpen) return;
    const focusFrame = requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileSearch();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileSearchOpen]);
  useEffect(() => {
    if (!mobileSearchOpen) return;
    const q = mobileQuery.trim();
    if (q.length < 2) {
      setMobileResults([]);
      setMobileSearching(false);
      return;
    }
    setMobileSearching(true);
    const timer = setTimeout(async () => {
      try {
        const [org, pr, tc, tp, df, rq] = await Promise.allSettled([
          fetch('/api/organizations', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/test-cases', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/test-plans', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/defects', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/requirements', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
        ]);
        const all: HeaderSearchResult[] = [
          ...mapOrganizationResults(org.status === 'fulfilled' ? org.value : [], tx('Organization')),
          ...mapItems(pr.status === 'fulfilled' ? asArray(pr.value) : [], tx('Project'), '/projects'),
          ...mapItems(tc.status === 'fulfilled' ? asArray(tc.value) : [], tx('Test Case'), '/test-cases'),
          ...mapItems(tp.status === 'fulfilled' ? asArray(tp.value) : [], tx('Test Plan'), '/test-plans'),
          ...mapItems(df.status === 'fulfilled' ? asArray(df.value) : [], tx('Defect'), '/defects'),
          ...mapItems(rq.status === 'fulfilled' ? asArray(rq.value) : [], tx('Requirement'), '/requirements'),
        ];
        setMobileResults(filterHeaderSearchResults(all, q, 10));
      } catch {
        setMobileResults([]);
      } finally {
        setMobileSearching(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [mobileQuery, mobileSearchOpen]);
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
    <>
      <header className="qmp-header flex min-w-0 items-center justify-between px-3 sm:px-6 gap-2 shrink-0 sticky top-0 z-30">
        {/* Left: mobile menu + desktop search + mobile search trigger */}
        <div className="flex items-center gap-2 flex-none min-w-0 sm:flex-1">
          <button type="button" aria-label={tx('Toggle sidebar')} onClick={() => window.dispatchEvent(new CustomEvent('qa:toggle-sidebar'))} className="qmp-icon-btn -ml-1 shrink-0 w-10">
            <Menu className="w-5 h-5" />
          </button>
          {orgName ? (
            <>
              {/* Desktop: full search bar */}
              <div className="hidden sm:block flex-1 min-w-0 max-w-md">
                <HeaderSearch />
              </div>
              {/* Mobile: search icon stays in the header row and opens a bar below it */}
              <div className="sm:hidden shrink-0">
                <button
                  ref={mobileSearchButtonRef}
                  type="button"
                  onClick={() => setMobileSearchOpen(true)}
                  aria-label={tx('Search')}
                  aria-expanded={mobileSearchOpen}
                  className="qmp-icon-btn w-10 shrink-0"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : <div className="hidden sm:block flex-1" />}
          <div className="hidden lg:block w-2 shrink-0" />
        </div>
        {/* Right: workspace, primary action, theme, account */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 sm:flex-none">
          {orgLoading ? null : orgName ? (
            <Link href="/settings" className="qmp-pill inline-flex flex-1 min-w-0 sm:flex-initial sm:max-w-none" title={orgName}>
              <Building2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{orgName}</span>
            </Link>
          ) : pathname !== '/projects' && pathname !== '/organizations/new' ? (
            <Link href="/organizations/new" className="qmp-btn qmp-btn-primary inline-flex min-w-0 px-2.5 sm:px-3.5">
              <Building2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{tx('Create Organization')}</span>
            </Link>
          ) : null}
          {orgRole === 'viewer' && (
            <span className="qmp-pill hidden sm:inline-flex shrink-0">{tx('Read-only demo')}</span>
          )}
          {isSandboxEmail(email) && orgName && (
            <>
              <span className="qmp-pill hidden md:inline-flex shrink-0">{tx('Sandbox demo')}</span>
              <button type="button" onClick={() => void handleResetSandbox()} disabled={resettingSandbox} aria-label={tx('Reset sandbox')} title={tx('Reset sandbox')} className="qmp-btn shrink-0 px-2.5">
                <RotateCcw className={`w-4 h-4 shrink-0 ${resettingSandbox ? 'animate-spin' : ''}`} />
                <span className="hidden lg:inline">{tx('Reset sandbox')}</span>
              </button>
            </>
          )}
          <button type="button" onClick={toggleTheme} aria-label={tx('Toggle theme')} className="qmp-icon-btn shrink-0">
            {dark ? <Sun className="w-[1.125rem] h-[1.125rem]" /> : <Moon className="w-[1.125rem] h-[1.125rem]" />}
          </button>
          <div ref={menuRef} className="relative shrink-0">
            <button type="button" onClick={() => setOpen((v) => !v)} aria-label={tx('Account menu')} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-1.5 rounded-lg p-0.5 sm:pr-1.5 hover:bg-[var(--app-hover)] transition-colors">
              <span className="qmp-avatar">{initials}</span>
              <ChevronDown className={`w-4 h-4 text-[var(--app-muted)] transition-transform hidden sm:block ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div role="menu" className="qmp-menu absolute right-0 mt-2 w-[min(16rem,calc(100vw-2rem))] sm:w-60 z-50">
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
      {mobileSearchOpen && (
        <div style={{ boxShadow: 'var(--app-shadow-sm)' }} className="qmp-mobile-search relative sm:hidden sticky top-[3.25rem] z-20 border-b border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--app-focus-border)] bg-[var(--app-input-bg)] px-3 shadow-[var(--app-inset)] ring-2 ring-[var(--app-accent-ring)]">
              <Search className="h-4 w-4 shrink-0 text-[var(--app-muted)]" />
              <input
                ref={mobileSearchInputRef}
                autoFocus
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder={tx('Search projects, cases, defects...')}
                aria-label={tx('Search')}
                className="qmp-input-bare h-9 min-w-0 flex-1 bg-transparent text-[0.8125rem] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)]"
              />
              {mobileQuery && (
                <button
                  type="button"
                  aria-label={tx('Clear search')}
                  onClick={() => {
                    setMobileQuery('');
                    setMobileResults([]);
                    setMobileSearching(false);
                    mobileSearchInputRef.current?.focus();
                  }}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={closeMobileSearch}
              aria-label={tx('Close search')}
              className="qmp-icon-btn h-10 w-10 shrink-0 border border-[var(--app-border)] bg-[var(--app-surface)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {mobileQuery.trim().length >= 2 && (
            <div className="qmp-menu absolute left-3 right-3 top-full z-50 mt-1 overflow-hidden p-0">
              {mobileSearching ? (
                <div className="px-3.5 py-3 text-[0.8125rem] text-[var(--app-muted)]">{tx('Searching...')}</div>
              ) : mobileResults.length === 0 ? (
                <div className="px-3.5 py-3">
                  <p className="text-[0.8125rem] text-[var(--app-text-2)]">{tx('No matches for')} &ldquo;{mobileQuery.trim()}&rdquo;</p>
                  <p className="mt-0.5 text-xs text-[var(--app-muted)]">{tx('Try a different search term.')}</p>
                </div>
              ) : (
                <ul className="max-h-80 overflow-y-auto py-1">
                  {mobileResults.map((result) => (
                    <li key={`${result.kind}-${result.id}`}>
                      <button
                        type="button"
                        onClick={() => goToMobileResult(result)}
                        className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[var(--app-hover)]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.8125rem] font-medium text-[var(--app-text)]">{result.title}</span>
                          <span className="block truncate text-xs text-[var(--app-muted)]">{result.subtitle ? `${result.subtitle} • ` : ''}{result.kind}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
