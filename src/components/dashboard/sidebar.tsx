'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import {
  LayoutDashboard, FolderKanban, Flag, FileText, ClipboardList, Layers,
  ListChecks, PlayCircle, Bug, GitBranch, BarChart3, Sparkles, ScrollText, Settings, X,
} from 'lucide-react';
import { BrandMark } from '@/components/landing/BrandMark';

let cachedCollapsed: boolean | null = null;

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
  ]},
];

function NavContent({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { tx } = useTranslation();
  const [orgRole, setOrgRole] = useState<string | null>(null);
  useEffect(() => {
    fetch('/api/organizations', { cache: 'no-store' })
      .then((r) => r.json().catch(() => ({})))
      .then((data) => {
        const list = Array.isArray(data?.organizations) ? data.organizations : Array.isArray(data) ? data : [];
        setOrgRole(list[0]?.role ? String(list[0].role) : 'unknown');
      })
      .catch(() => setOrgRole('unknown'));
  }, []);
  return (
    <nav className="qmp-nav flex-1 overflow-y-auto flex flex-col">
      {groups.map((g) => (
        <div key={g.label} className="shrink-0">
          <p className={`qmp-nav-label ${collapsed ? 'sr-only' : ''}`}>{tx(g.label)}</p>
          <div className="flex flex-col gap-0.5">
            {g.items.filter((item) => !['/ai-assistant', '/audit-log'].includes(item.href) || (orgRole !== null && orgRole !== 'viewer')).map(({ href, label, Icon }) => {
              const active = pathname === href || pathname?.startsWith(href + '/');
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  aria-label={collapsed ? tx(label) : undefined}
                  title={collapsed ? tx(label) : undefined}
                  className={`qmp-nav-item ${active ? 'is-active' : ''} ${collapsed ? 'is-collapsed' : ''}`}
                >
                  <Icon strokeWidth={1.8} className="h-5 w-5 shrink-0" />
                  <span className={collapsed ? 'sr-only' : 'truncate'}>{tx(label)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarLogo({ collapsed = false }: { collapsed?: boolean }) {
  const { tx } = useTranslation();
  return (
    <Link href="/dashboard" aria-label={tx('QMP home')} className={`qmp-brand ${collapsed ? 'justify-center' : ''}`}>
      <BrandMark size={34} />
      <span className={`qmp-brand-text ${collapsed ? 'sr-only' : 'min-w-0'}`}>
        <span className="qmp-brand-name">QMP</span>
        <span className="qmp-brand-sub">{tx('QA Management')}</span>
      </span>
    </Link>
  );
}

function SidebarFooter({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { tx } = useTranslation();
  const active = pathname === '/settings' || pathname?.startsWith('/settings/');
  return (
    <div className="qmp-nav-footer shrink-0">
      <Link
        href="/settings"
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? tx('Settings') : undefined}
        title={collapsed ? tx('Settings') : undefined}
        className={`qmp-nav-item ${active ? 'is-active' : ''} ${collapsed ? 'is-collapsed' : ''}`}
      >
        <Settings strokeWidth={1.8} className="h-5 w-5 shrink-0" />
        <span className={collapsed ? 'sr-only' : 'truncate'}>{tx('Settings')}</span>
      </Link>
      {!collapsed && (
        <div className="qmp-nav-footer-meta">
          <span>QMP</span>
          <span className="qmp-nav-version">v1.0</span>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { tx } = useTranslation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => cachedCollapsed ?? false);
  const collapsedRef = useRef(collapsed);
  useEffect(() => {
    const saved = localStorage.getItem('qa_sidebar_collapsed') === '1';
    cachedCollapsed = saved;
    collapsedRef.current = saved;
    document.documentElement.classList.toggle('qa-sidebar-collapsed', saved);
    setCollapsed(saved);
  }, []);
  useEffect(() => {
    const toggle = () => {
      if (window.matchMedia('(min-width: 1024px)').matches) {
        const next = !collapsedRef.current;
        collapsedRef.current = next;
        cachedCollapsed = next;
        localStorage.setItem('qa_sidebar_collapsed', next ? '1' : '0');
        document.documentElement.classList.toggle('qa-sidebar-collapsed', next);
        setCollapsed(next);
      } else {
        setOpen((v) => !v);
      }
    };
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
      {/* Desktop sidebar */}
      <aside className={`qmp-sidebar qmp-sidebar-desktop hidden lg:flex ${collapsed ? 'w-16' : 'w-64'} shrink-0 h-screen flex-col overflow-hidden transition-[width] duration-200`}>
        <div className={`qmp-sidebar-head h-[3.75rem] shrink-0 flex items-center border-b border-[var(--app-border)] ${collapsed ? 'px-2 justify-center' : 'px-4'}`}>
          <SidebarLogo collapsed={collapsed} />
        </div>
        <NavContent collapsed={collapsed} />
        <SidebarFooter collapsed={collapsed} />
      </aside>
      {/* Mobile drawer */}
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[0.125rem] lg:hidden" />}
      <aside ref={(el) => { if (el) (el as HTMLElement & { inert: boolean }).inert = !open; }} className={`qmp-sidebar fixed inset-y-0 left-0 z-50 w-[17.5rem] max-w-[calc(100vw-1rem)] flex flex-col transition-transform duration-200 lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-[3.75rem] shrink-0 flex items-center px-4 border-b border-[var(--app-border)]">
          <SidebarLogo />
          <button type="button" aria-label={tx('Close menu')} onClick={() => setOpen(false)} className="qmp-icon-btn ml-auto w-10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <NavContent onNavigate={() => setOpen(false)} />
        <SidebarFooter onNavigate={() => setOpen(false)} />
      </aside>
    </>
  );
}
