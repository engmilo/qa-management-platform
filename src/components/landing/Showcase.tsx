'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  BarChart3,
  Bug,
  Building2,
  ChevronDown,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Layers,
  ListChecks,
  Lock,
  Pause,
  Play,
  PlayCircle,
  Plus,
  Search,
  Send,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { TranslateFn } from '@/lib/i18n';
import { Reveal } from './Reveal';

export const SHOWCASE_TABS = ['testCases', 'testRuns', 'reports', 'collaboration'] as const;
export type ShowcaseTab = (typeof SHOWCASE_TABS)[number];

const TAB_ICONS: Record<ShowcaseTab, LucideIcon> = {
  testCases: ListChecks,
  testRuns: PlayCircle,
  reports: BarChart3,
  collaboration: Users,
};

const TAB_PATHS: Record<ShowcaseTab, string> = {
  testCases: 'test-cases',
  testRuns: 'test-runs',
  reports: 'reports',
  collaboration: 'settings',
};

const SIDEBAR: { id: string; icon: LucideIcon }[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'projects', icon: FolderKanban },
  { id: 'requirements', icon: FileText },
  { id: 'testPlans', icon: ClipboardList },
  { id: 'testSuites', icon: Layers },
  { id: 'testCases', icon: ListChecks },
  { id: 'testRuns', icon: PlayCircle },
  { id: 'defects', icon: Bug },
  { id: 'reports', icon: BarChart3 },
  { id: 'settings', icon: Settings },
];

/* -------------------------------------------------------------------------- */
/*  Shared app chrome used by every mock screen                               */
/* -------------------------------------------------------------------------- */

function AppShell({ activeNav, t, children }: { activeNav: string; t: TranslateFn; children: ReactNode }) {
  return (
    <div className="qmp-app">
      <div className="qmp-app-side">
        <div className="qmp-app-brand">
          <span className="qmp-app-brand-mark">Q</span>
          <span className="qmp-app-brand-text">
            <b>QMP</b>
            <span>QA Management Platform</span>
          </span>
        </div>
        <div className="qmp-app-nav">
          {SIDEBAR.map(({ id, icon: Icon }) => (
            <span key={id} className={`qmp-app-nav-item${id === activeNav ? ' is-active' : ''}`}>
              <Icon aria-hidden="true" />
              <span>{t(`navigation.${id}`)}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="qmp-app-main">{children}</div>
    </div>
  );
}

function AppHead({ title, chip, children }: { title: string; chip?: string; children?: ReactNode }) {
  return (
    <div className="qmp-app-head">
      <span className="qmp-app-title">{title}</span>
      {chip ? <span className="qmp-app-chip">{chip}</span> : null}
      <span className="qmp-app-spacer" />
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 1 — Test Cases                                                     */
/* -------------------------------------------------------------------------- */

const TEST_CASE_ROWS: { id: string; titleKey: string; priority: 'high' | 'medium' | 'low'; steps: number; req: string; focus?: boolean }[] = [
  { id: 'TC-001', titleKey: 'landing.showcase.mock.tc1', priority: 'high', steps: 5, req: 'REQ-101' },
  { id: 'TC-002', titleKey: 'landing.showcase.mock.tc2', priority: 'high', steps: 4, req: 'REQ-101' },
  { id: 'TC-003', titleKey: 'landing.showcase.mock.tc3', priority: 'medium', steps: 11, req: 'REQ-107', focus: true },
  { id: 'TC-004', titleKey: 'landing.showcase.mock.tc4', priority: 'high', steps: 6, req: 'REQ-102' },
  { id: 'TC-005', titleKey: 'landing.showcase.mock.tc5', priority: 'medium', steps: 7, req: 'REQ-103' },
  { id: 'TC-006', titleKey: 'landing.showcase.mock.tc6', priority: 'low', steps: 5, req: 'REQ-104' },
];

function TestCasesScreen({ t }: { t: TranslateFn }) {
  const m = 'landing.showcase.mock';
  return (
    <AppShell activeNav="testCases" t={t}>
      <AppHead title={t('landing.testCases')} chip={t(`${m}.casesCount`, { n: 24 })}>
        <span className="qmp-app-btn">
          <Plus aria-hidden="true" />
          {t('navigation.newTestCase')}
        </span>
      </AppHead>

      <div className="qmp-app-toolbar">
        <span className="qmp-app-search">
          <Search aria-hidden="true" />
          <span>{t(`${m}.searchCases`)}</span>
        </span>
        <span className="qmp-app-filters">
          <span className="qmp-app-filter is-active">{t(`${m}.filterAll`)}</span>
          <span className="qmp-app-filter">{t('priority.high')}</span>
          <span className="qmp-app-filter">{t('priority.medium')}</span>
          <span className="qmp-app-filter">{t('priority.low')}</span>
        </span>
      </div>

      <div className="qmp-app-card qmp-app-table">
        <div className="qmp-app-thead qmp-cases-grid">
          <span>{t(`${m}.colKey`)}</span>
          <span>{t(`${m}.colTitle`)}</span>
          <span>{t(`${m}.colPriority`)}</span>
          <span>{t(`${m}.colSteps`)}</span>
          <span>{t(`${m}.colRequirement`)}</span>
        </div>
        {TEST_CASE_ROWS.map((row, index) => (
          <div
            key={row.id}
            className={`qmp-app-row qmp-cases-grid${row.focus ? ' is-focus' : ''}${index >= 4 ? ' qmp-row-more' : ''}`}
          >
            <span className="qmp-app-key">{row.id}</span>
            <span className="qmp-app-name">{t(row.titleKey)}</span>
            <span>
              <span className={`qmp-badge qmp-badge-${row.priority}`}>{t(`priority.${row.priority}`)}</span>
            </span>
            <span className="qmp-app-muted qmp-col-steps">{t(`${m}.stepsCount`, { n: row.steps })}</span>
            <span>
              <span className="qmp-app-req">
                <FileText aria-hidden="true" />
                {row.req}
              </span>
            </span>
          </div>
        ))}
      </div>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 2 — Test Runs                                                      */
/* -------------------------------------------------------------------------- */

type RunStatus = 'passed' | 'failed' | 'blocked' | 'notRun';

const RUN_STATUS_KEY: Record<RunStatus, string> = {
  passed: 'testRuns.passed',
  failed: 'testRuns.failed',
  blocked: 'testRuns.blocked',
  notRun: 'testRuns.notRun',
};

const RUN_ROWS: { id: string; titleKey: string; assignee: string; tone: string; status: RunStatus; defect?: string }[] = [
  { id: 'TC-001', titleKey: 'landing.showcase.mock.tc1', assignee: 'M. Laine', tone: 'blue', status: 'passed' },
  { id: 'TC-003', titleKey: 'landing.showcase.mock.tc3', assignee: 'S. Virtanen', tone: 'cyan', status: 'failed', defect: 'DEF-014' },
  { id: 'TC-004', titleKey: 'landing.showcase.mock.tc4', assignee: 'J. Berg', tone: 'slate', status: 'blocked' },
  { id: 'TC-007', titleKey: 'landing.showcase.mock.tc7', assignee: 'M. Laine', tone: 'blue', status: 'failed', defect: 'DEF-015' },
  { id: 'TC-005', titleKey: 'landing.showcase.mock.tc5', assignee: 'A. Korhonen', tone: 'violet', status: 'passed' },
  { id: 'TC-009', titleKey: 'landing.showcase.mock.tc9', assignee: 'S. Virtanen', tone: 'cyan', status: 'notRun' },
];

function TestRunsScreen({ t }: { t: TranslateFn }) {
  const m = 'landing.showcase.mock';
  return (
    <AppShell activeNav="testRuns" t={t}>
      <AppHead title={t(`${m}.runScreenTitle`)}>
        <span className="qmp-app-btn">
          <Plus aria-hidden="true" />
          {t('navigation.newTestRun')}
        </span>
      </AppHead>

      <div className="qmp-app-card qmp-run-card">
        <div className="qmp-run-info">
          <div className="qmp-run-heading">
            <span className="qmp-run-name">{t(`${m}.runTitle`)}</span>
            <span className="qmp-run-meta">{t(`${m}.runMeta`)}</span>
          </div>
          <div className="qmp-progress-row">
            <div className="qmp-progress" aria-hidden="true">
              <i style={{ width: '79%' }} />
            </div>
            <span className="qmp-run-executed">{t(`${m}.executed`, { done: 19, total: 24 })}</span>
          </div>
          <div className="qmp-run-counts">
            <span className="qmp-badge qmp-badge-passed">
              {t('testRuns.passed')} · 15
            </span>
            <span className="qmp-badge qmp-badge-failed">
              {t('testRuns.failed')} · 3
            </span>
            <span className="qmp-badge qmp-badge-blocked">
              {t('testRuns.blocked')} · 1
            </span>
            <span className="qmp-badge qmp-badge-notrun">
              {t('testRuns.notRun')} · 5
            </span>
          </div>
        </div>
        <div className="qmp-run-gauge">
          <span className="qmp-donut" style={{ '--p': 79 } as CSSProperties}>
            <span>79%</span>
          </span>
          <span className="qmp-run-gauge-label">{t(`${m}.executedLabel`)}</span>
        </div>
      </div>

      <div className="qmp-app-card qmp-app-table">
        <div className="qmp-app-thead qmp-runs-grid">
          <span>{t(`${m}.colKey`)}</span>
          <span>{t(`${m}.colTest`)}</span>
          <span>{t('testRuns.assignee')}</span>
          <span>{t('testRuns.status')}</span>
        </div>
        {RUN_ROWS.map((row, index) => (
          <div key={row.id} className={`qmp-app-row qmp-runs-grid${index >= 4 ? ' qmp-row-more' : ''}`}>
            <span className="qmp-app-key">{row.id}</span>
            <span className="qmp-app-name">{t(row.titleKey)}</span>
            <span className="qmp-app-assignee">
              <i className={`qmp-avatar qmp-avatar-${row.tone}`} aria-hidden="true">
                {row.assignee.charAt(0)}
              </i>
              <span className="qmp-assignee-name">{row.assignee}</span>
            </span>
            <span className="qmp-app-statuscell">
              <span className={`qmp-badge qmp-badge-${row.status.toLowerCase()}`}>{t(RUN_STATUS_KEY[row.status])}</span>
              {row.defect ? (
                <span className="qmp-app-defect">
                  <Bug aria-hidden="true" />
                  {row.defect}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 3 — Reports                                                        */
/* -------------------------------------------------------------------------- */

// Ordered and coloured like the real Reports page (statusColor in reports/page.tsx):
// New → slate, Open → red, In Progress → amber, Fixed/Closed → green.
const DEFECT_STATUS_BARS: { key: string; count: number; width: string; color: string }[] = [
  { key: 'landing.showcase.mock.statusNew', count: 2, width: '67%', color: '#94a3b8' },
  { key: 'status.open', count: 3, width: '100%', color: '#ef4444' },
  { key: 'status.inProgress', count: 2, width: '67%', color: '#eab308' },
  { key: 'status.fixed', count: 1, width: '33%', color: '#22c55e' },
  { key: 'status.closed', count: 1, width: '33%', color: '#22c55e' },
];

const RECENT_RUNS: {
  nameKey: string;
  passed: number;
  total: number;
  width: string;
  completed: boolean;
}[] = [
  { nameKey: 'landing.showcase.mock.run1', passed: 15, total: 24, width: '63%', completed: false },
  { nameKey: 'landing.showcase.mock.run2', passed: 6, total: 6, width: '100%', completed: true },
  { nameKey: 'landing.showcase.mock.run3', passed: 21, total: 24, width: '88%', completed: true },
];

function ReportsScreen({ t }: { t: TranslateFn }) {
  const m = 'landing.showcase.mock';
  return (
    <AppShell activeNav="reports" t={t}>
      <AppHead title={t('landing.reports')}>
        <span className="qmp-app-select">
          <FolderKanban aria-hidden="true" />
          <span>{t(`${m}.reportsProject`)}</span>
          <ChevronDown aria-hidden="true" />
        </span>
      </AppHead>

      <div className="qmp-app-tiles">
        <div className="qmp-app-card qmp-app-tile">
          <span className="qmp-app-tile-label">{t(`${m}.totalRequirements`)}</span>
          <span className="qmp-app-tile-value">12</span>
        </div>
        <div className="qmp-app-card qmp-app-tile">
          <span className="qmp-app-tile-label">{t(`${m}.coverage`)}</span>
          <span className="qmp-app-tile-value">67%</span>
        </div>
        <div className="qmp-app-card qmp-app-tile">
          <span className="qmp-app-tile-label">{t(`${m}.fixedDefects`)}</span>
          <span className="qmp-app-tile-value">2</span>
        </div>
        <div className="qmp-app-card qmp-app-tile">
          <span className="qmp-app-tile-label">{t(`${m}.openDefects`)}</span>
          <span className="qmp-app-tile-value">7</span>
        </div>
      </div>

      <div className="qmp-app-report-grid">
        <div className="qmp-app-card qmp-app-report-card">
          <div className="qmp-app-card-title">{t(`${m}.coverage`)}</div>
          <div className="qmp-report-donut-wrap">
            <span className="qmp-donut qmp-donut-lg" style={{ '--p': 67 } as CSSProperties}>
              <span>67%</span>
            </span>
          </div>
          <p className="qmp-report-note">{t(`${m}.coverageMeta`, { covered: 8, total: 12 })}</p>
        </div>

        <div className="qmp-app-card qmp-app-report-card">
          <div className="qmp-app-card-title">{t(`${m}.defectsByStatus`)}</div>
          <div className="qmp-bars">
            {DEFECT_STATUS_BARS.map((bar) => (
              <div key={bar.key} className="qmp-bar-row">
                <span className="qmp-bar-label">{t(bar.key)}</span>
                <span className="qmp-bar" aria-hidden="true">
                  <i style={{ width: bar.width, background: bar.color }} />
                </span>
                <span className="qmp-bar-count">{bar.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="qmp-app-card qmp-app-report-card">
          <div className="qmp-app-card-title">{t(`${m}.recentRuns`)}</div>
          <div className="qmp-recent-runs">
            {RECENT_RUNS.map((run) => (
              <div key={run.nameKey} className="qmp-recent-run">
                <div className="qmp-recent-run-top">
                  <span className="qmp-recent-run-name">{t(run.nameKey)}</span>
                  <span className={`qmp-badge ${run.completed ? 'qmp-badge-completed' : 'qmp-badge-progress'}`}>
                    {t(run.completed ? `${m}.runDone` : `${m}.runInProgress`)}
                  </span>
                </div>
                <div className="qmp-progress-row">
                  <div className="qmp-progress qmp-progress-sm" aria-hidden="true">
                    <i style={{ width: run.width }} />
                  </div>
                  <span className="qmp-recent-run-meta">
                    {t(`${m}.runSummary`, { passed: run.passed, total: run.total })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 4 — Collaboration                                                  */
/* -------------------------------------------------------------------------- */

const MEMBERS: { initials: string; name: string; email: string; role: string; tone: string }[] = [
  { initials: 'AK', name: 'Anna Korhonen', email: 'anna.korhonen@qmp.team', role: 'Org Admin', tone: 'violet' },
  { initials: 'ML', name: 'Mika Laine', email: 'mika.laine@qmp.team', role: 'QA Manager', tone: 'blue' },
  { initials: 'SV', name: 'Sofia Virtanen', email: 'sofia.virtanen@qmp.team', role: 'QA Engineer', tone: 'cyan' },
  { initials: 'JB', name: 'Jonas Berg', email: 'jonas.berg@qmp.team', role: 'Developer', tone: 'slate' },
];

const COMMENTS: { initials: string; name: string; time: string; textKey: string; tone: string }[] = [
  { initials: 'ML', name: 'Mika Laine', time: '2 h', textKey: 'landing.showcase.mock.comment1', tone: 'blue' },
  { initials: 'AK', name: 'Anna Korhonen', time: '1 h', textKey: 'landing.showcase.mock.comment2', tone: 'violet' },
  { initials: 'JB', name: 'Jonas Berg', time: '12 min', textKey: 'landing.showcase.mock.comment3', tone: 'slate' },
];

function CollaborationScreen({ t }: { t: TranslateFn }) {
  const m = 'landing.showcase.mock';
  return (
    <AppShell activeNav="settings" t={t}>
      <AppHead title={t('navigation.settings')} chip={t(`${m}.membersCount`)}>
        <span className="qmp-app-chip qmp-app-chip-org">
          <Building2 aria-hidden="true" />
          {t(`${m}.collabOrg`)}
        </span>
      </AppHead>

      <div className="qmp-app-collab">
        <div className="qmp-app-card qmp-collab-card">
          <div className="qmp-app-card-head">
            <span className="qmp-app-card-title">{t('settings.members')}</span>
          </div>
          {MEMBERS.map((member) => (
            <div key={member.email} className="qmp-app-member">
              <i className={`qmp-avatar qmp-avatar-lg qmp-avatar-${member.tone}`} aria-hidden="true">
                {member.initials}
              </i>
              <span className="qmp-app-member-text">
                <b>{member.name}</b>
                <span>{member.email}</span>
              </span>
              <span className={`qmp-role qmp-role-${member.tone}`}>{member.role}</span>
            </div>
          ))}
        </div>

        <div className="qmp-app-card qmp-collab-card">
          <div className="qmp-app-card-head">
            <span className="qmp-app-card-title">{t(`${m}.commentsTitle`)}</span>
          </div>
          <div className="qmp-app-comment-target">
            <ListChecks aria-hidden="true" />
            <span>{t(`${m}.commentsOn`)}</span>
          </div>
          <div className="qmp-app-comments">
            {COMMENTS.map((comment) => (
              <div key={comment.textKey} className="qmp-app-comment">
                <i className={`qmp-avatar qmp-avatar-${comment.tone}`} aria-hidden="true">
                  {comment.initials}
                </i>
                <div className="qmp-app-comment-body">
                  <div className="qmp-app-comment-meta">
                    <b>{comment.name}</b>
                    <span>{comment.time}</span>
                  </div>
                  <p>{t(comment.textKey)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="qmp-app-composer">
            <span className="qmp-app-composer-placeholder">{t(`${m}.commentPlaceholder`)}</span>
            <span className="qmp-app-send">
              <Send aria-hidden="true" />
              {t(`${m}.send`)}
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Showcase shell: tabs, browser frame, autoplay tour, pointer tilt          */
/* -------------------------------------------------------------------------- */

type ShowcaseProps = {
  t: TranslateFn;
  active: ShowcaseTab;
  playing: boolean;
  /** How long each step of the automatic tour stays on screen. */
  intervalMs: number;
  onSelect: (tab: ShowcaseTab) => void;
  onAdvance: () => void;
  onTogglePlay: () => void;
};

export function Showcase({
  t,
  active,
  playing,
  intervalMs,
  onSelect,
  onAdvance,
  onTogglePlay,
}: ShowcaseProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const browserRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<ShowcaseTab, HTMLButtonElement | null>>>({});
  const tiltFrame = useRef(0);
  const tiltPoint = useRef<{ x: number; y: number } | null>(null);

  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // Only run the tour while the showcase is actually on screen.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance the tour when it is playing, visible and not being hovered or
  // keyboard-focused. The timer restarts cleanly whenever one of those changes.
  useEffect(() => {
    if (!playing || !inView || hovered || focused) return;
    const id = window.setInterval(onAdvance, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, inView, hovered, focused, onAdvance, intervalMs]);

  useEffect(() => () => cancelAnimationFrame(tiltFrame.current), []);

  // On narrow screens the tab strip scrolls horizontally. Keep the selected tab
  // visible when the tour or a feature card changes it programmatically.
  useEffect(() => {
    const container = tabsRef.current;
    const tab = tabRefs.current[active];
    if (!container || !tab) return;
    const cRect = container.getBoundingClientRect();
    const tRect = tab.getBoundingClientRect();
    const pad = 8;
    let delta = 0;
    if (tRect.left < cRect.left + pad) delta = tRect.left - cRect.left - pad;
    else if (tRect.right > cRect.right - pad) delta = tRect.right - cRect.right + pad;
    if (!delta) return;

    let behavior: ScrollBehavior = 'smooth';
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior = 'auto';
    } catch {
      behavior = 'auto';
    }
    container.scrollTo({ left: container.scrollLeft + delta, behavior });
  }, [active]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % SHOWCASE_TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + SHOWCASE_TABS.length) % SHOWCASE_TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = SHOWCASE_TABS.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const nextTab = SHOWCASE_TABS[next];
    tabRefs.current[nextTab]?.focus();
    onSelect(nextTab);
  };

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovered(true);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovered(false);
    tiltPoint.current = null;
    const browser = browserRef.current;
    if (browser) {
      browser.style.setProperty('--tilt-x', '0deg');
      browser.style.setProperty('--tilt-y', '0deg');
    }
  };

  const applyTilt = useCallback(() => {
    tiltFrame.current = 0;
    const browser = browserRef.current;
    const point = tiltPoint.current;
    if (!browser || !point) return;
    browser.style.setProperty('--tilt-y', `${point.x.toFixed(2)}deg`);
    browser.style.setProperty('--tilt-x', `${point.y.toFixed(2)}deg`);
  }, []);

  // Subtle 3D tilt that follows a fine pointer on desktop. Skipped on touch
  // devices and for users who prefer reduced motion.
  const handleTilt = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    try {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    tiltPoint.current = {
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 3.2,
      y: -((event.clientY - rect.top) / rect.height - 0.5) * 2.2,
    };
    if (!tiltFrame.current) tiltFrame.current = window.requestAnimationFrame(applyTilt);
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('.qmp-tour-btn')) return;
    // Pause the tour only for keyboard focus, not for mouse clicks.
    if (target.matches(':focus-visible')) setFocused(true);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  const caption = t(`landing.showcase.captions.${active}`);

  return (
    <section id="product" className="qmp-section qmp-showcase" aria-labelledby="qmp-showcase-title">
      <div className="qmp-container">
        <Reveal className="qmp-section-head qmp-showcase-head">
          <span className="qmp-eyebrow">
            <i className="qmp-eyebrow-dot" aria-hidden="true" />
            {t('landing.showcase.eyebrow')}
          </span>
          <h2 id="qmp-showcase-title" className="qmp-section-title">
            {t('landing.showcase.title')}
          </h2>
          <p className="qmp-section-sub">{t('landing.showcase.subtitle')}</p>
        </Reveal>

        <Reveal className="qmp-showcase-reveal" delay={60}>
          <div
            ref={stageRef}
            className="qmp-stage"
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
          >
            <div className="qmp-tabs-row">
              <div ref={tabsRef} className="qmp-tabs" role="tablist" aria-label={t('landing.showcase.tabListLabel')}>
                {SHOWCASE_TABS.map((tab, index) => {
                  const Icon = TAB_ICONS[tab];
                  const selected = active === tab;
                  return (
                    <button
                      key={tab}
                      ref={(el) => {
                        tabRefs.current[tab] = el;
                      }}
                      id={`qmp-tab-${tab}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls="qmp-panel"
                      tabIndex={selected ? 0 : -1}
                      className="qmp-tab"
                      onClick={() => onSelect(tab)}
                      onKeyDown={(event) => handleKeyDown(event, index)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{t(`landing.${tab}`)}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="qmp-tour-btn"
                onClick={onTogglePlay}
                aria-label={playing ? t('landing.showcase.pauseTour') : t('landing.showcase.playTour')}
                title={playing ? t('landing.showcase.pauseTour') : t('landing.showcase.playTour')}
              >
                {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              </button>
            </div>

            <div
              id="qmp-panel"
              role="tabpanel"
              aria-labelledby={`qmp-tab-${active}`}
              tabIndex={0}
              className="qmp-browser-wrap"
              onPointerMove={handleTilt}
            >
              <div className="qmp-browser-glow" aria-hidden="true" />

              <div className="qmp-browser" ref={browserRef}>
                <div className="qmp-browser-bar" aria-hidden="true">
                  <span className="qmp-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="qmp-url">
                    <Lock aria-hidden="true" />
                    <span className="qmp-url-host">app.qmp.team</span>
                    <span className="qmp-url-path">/{TAB_PATHS[active]}</span>
                  </span>
                  <span className="qmp-browser-spacer" />
                </div>

                {/* All four screens share one grid cell so the frame height stays
                    constant while the active screen cross-fades. */}
                <div className="qmp-browser-body" aria-hidden="true">
                  <div className={`qmp-screen${active === 'testCases' ? ' is-active' : ''}`}>
                    <TestCasesScreen t={t} />
                  </div>
                  <div className={`qmp-screen${active === 'testRuns' ? ' is-active' : ''}`}>
                    <TestRunsScreen t={t} />
                  </div>
                  <div className={`qmp-screen${active === 'reports' ? ' is-active' : ''}`}>
                    <ReportsScreen t={t} />
                  </div>
                  <div className={`qmp-screen${active === 'collaboration' ? ' is-active' : ''}`}>
                    <CollaborationScreen t={t} />
                  </div>
                </div>
              </div>

              {/* Decorative signals floating around the frame */}
              <div className="qmp-frame-chips" aria-hidden="true">
                <div className="qmp-float qmp-frame-chip-a">
                  <span className="qmp-float-icon qmp-float-icon-blue">
                    <PlayCircle />
                  </span>
                  <span className="qmp-float-text">
                    <span className="qmp-float-label">{t('testRuns.status')}</span>
                    <span className="qmp-run-counts qmp-run-counts-compact">
                      <span className="qmp-badge qmp-badge-passed">{t('testRuns.passed')} · 15</span>
                      <span className="qmp-badge qmp-badge-failed">{t('testRuns.failed')} · 3</span>
                    </span>
                  </span>
                </div>
                <div className="qmp-float qmp-frame-chip-b">
                  <span className="qmp-ring qmp-ring-lg" style={{ '--p': 67 } as CSSProperties}>
                    <span>67%</span>
                  </span>
                  <span className="qmp-float-text">
                    <span className="qmp-float-label">{t('landing.showcase.mock.coverage')}</span>
                    <span className="qmp-float-value">{t('landing.showcase.mock.coverageMeta', { covered: 8, total: 12 })}</span>
                  </span>
                </div>
              </div>
            </div>

            <p key={active} className="qmp-showcase-caption">
              {caption}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
