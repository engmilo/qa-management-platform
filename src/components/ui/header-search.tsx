'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, FileText, ClipboardList, Bug, FolderOpen, Briefcase, Building2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { filterHeaderSearchResults, mapOrganizationResults, type HeaderSearchResult } from '@/lib/header-search';

type Result = HeaderSearchResult;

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
function mapItems(items: any[], kind: string, hrefBase: string): Result[] {
  return items.map((it) => ({ id: String(it?.id ?? ''), title: titleOf(it), subtitle: subOf(it), kind, href: `${hrefBase}/${it?.id}` })).filter((r) => r.id);
}

export function HeaderSearch() {
  const router = useRouter();
  const { locale } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const isFi = locale === 'fi';
  const placeholder = isFi ? 'Hae organisaatioita, projekteja, testitapauksia, suunnitelmia, vikoja...' : 'Search organizations, projects, test cases, plans, defects...';
  const mobilePlaceholder = isFi ? 'Hae projekteja, tapauksia, vikoja...' : 'Search projects, cases, defects...';
  const noMatchText = isFi ? 'Ei tuloksia haulle' : 'No matches for';
  const searchingText = isFi ? 'Haetaan...' : 'Searching...';
  const hintText = isFi ? 'Kirjoita vähintään 2 merkkiä' : 'Type at least 2 characters';

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setOpen(false); setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const [org, pr, tc, tp, df, rq] = await Promise.allSettled([
          fetch('/api/organizations', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/test-cases', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/test-plans', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/defects', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/requirements', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
        ]);
        const all: Result[] = [
          ...mapOrganizationResults(org.status === 'fulfilled' ? org.value : [], isFi ? 'Organisaatio' : 'Organization'),
          ...mapItems(pr.status === 'fulfilled' ? asArray(pr.value) : [], isFi ? 'Projekti' : 'Project', '/projects'),
          ...mapItems(tc.status === 'fulfilled' ? asArray(tc.value) : [], isFi ? 'Testitapaus' : 'Test Case', '/test-cases'),
          ...mapItems(tp.status === 'fulfilled' ? asArray(tp.value) : [], isFi ? 'Testisuunnitelma' : 'Test Plan', '/test-plans'),
          ...mapItems(df.status === 'fulfilled' ? asArray(df.value) : [], isFi ? 'Vika' : 'Defect', '/defects'),
          ...mapItems(rq.status === 'fulfilled' ? asArray(rq.value) : [], isFi ? 'Vaatimus' : 'Requirement', '/requirements'),
        ];
        const filtered = filterHeaderSearchResults(all, q, 10);
        setResults(filtered); setOpen(true); setActive(-1);
      } catch { setResults([]); setOpen(true); } finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [query, isFi]);

  const go = (r: Result) => { setOpen(false); setMobileOpen(false); setQuery(''); setActive(-1); router.push(r.href); };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { setOpen(false); setMobileOpen(false); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); return; }
    if (e.key === 'Enter' && active >= 0 && results[active]) go(results[active]);
  };
  const iconFor = (kind: string) => {
    if (kind.toLowerCase().includes('organization') || kind.toLowerCase().includes('organisaatio')) return <Building2 className="h-4 w-4 shrink-0 text-[var(--app-accent-text)]" />;
    if (kind.toLowerCase().includes('project') || kind.toLowerCase().includes('projekti')) return <Briefcase className="h-4 w-4 shrink-0 text-[var(--app-accent-text)]" />;
    if (kind.toLowerCase().includes('plan')) return <ClipboardList className="h-4 w-4 shrink-0 text-[var(--app-accent-text)]" />;
    if (kind.toLowerCase().includes('defect') || kind.toLowerCase().includes('vika')) return <Bug className="h-4 w-4 shrink-0 text-[var(--app-danger-text)]" />;
    if (kind.toLowerCase().includes('requirement') || kind.toLowerCase().includes('vaatimus')) return <FolderOpen className="h-4 w-4 shrink-0 text-[var(--app-success-text)]" />;
    return <FileText className="h-4 w-4 shrink-0 text-[var(--app-muted)]" />;
  };
  const list = (
    <div className="overflow-hidden">
      {loading ? (<div className="px-3.5 py-3 text-[0.8125rem] text-[var(--app-muted)]">{searchingText}</div>) : results.length === 0 ? (
        <div className="px-3.5 py-3"><p className="text-[0.8125rem] text-[var(--app-text-2)]">{noMatchText} &ldquo;{query.trim()}&rdquo;</p><p className="mt-0.5 text-xs text-[var(--app-muted)]">{isFi ? 'Kokeile toista hakusanaa.' : 'Try a different search term.'}</p></div>
      ) : (
        <ul className="max-h-80 overflow-y-auto py-1">
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.id}`}>
              <button type="button" onClick={() => go(r)} onMouseEnter={() => setActive(i)} className={`flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors ${i === active ? 'bg-[var(--app-hover)]' : ''}`}>
                <span className="mt-0.5">{iconFor(r.kind)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[0.8125rem] font-medium text-[var(--app-text)]">{r.title}</span><span className="block truncate text-xs text-[var(--app-muted)]">{r.subtitle ? `${r.subtitle} • ` : ''}{r.kind}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  const inputCls = "qmp-input-bare h-9 w-full pl-9 pr-8 text-[0.8125rem] text-[var(--app-text)] placeholder:text-[var(--app-muted)]";
  return (
    <>
      <div ref={boxRef} className="relative hidden w-full min-w-0 max-w-2xl flex-1 rounded-xl border border-[var(--app-input-border)] bg-[var(--app-input-bg)] shadow-[var(--app-inset)] transition md:block focus-within:border-[var(--app-focus-border)] focus-within:ring-2 focus-within:ring-[var(--app-accent-ring)]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--app-muted)]" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (query.trim().length >= 2) setOpen(true); }} onKeyDown={onKey} placeholder={placeholder} aria-label={placeholder} className={inputCls} />
        {query && (<button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setResults([]); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]"><X className="h-4 w-4" /></button>)}
        {open && query.trim().length >= 2 && (<div className="qmp-menu absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden p-0">{list}</div>)}
        {query.trim().length === 1 && open && (<div className="qmp-menu absolute left-0 right-0 top-full z-50 mt-2 px-3.5 py-2.5 text-[0.8125rem] text-[var(--app-muted)]">{hintText}</div>)}
      </div>
      <div className="md:hidden">
        <button type="button" aria-label={placeholder} onClick={() => setMobileOpen(true)} className="qmp-icon-btn">
          <Search className="h-[1.125rem] w-[1.125rem]" />
        </button>
      </div>
      {mobileOpen && (
        <div className="fixed inset-x-0 top-0 z-50 md:hidden">
          <div className="flex items-center gap-2 border-b border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--app-muted)]" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey} placeholder={mobilePlaceholder} aria-label={placeholder} className="h-9 min-w-0 flex-1 px-3 text-[0.8125rem] text-[var(--app-text)] placeholder:text-[var(--app-muted)]" />
            <button type="button" aria-label="Close search" onClick={() => { setMobileOpen(false); setQuery(''); setOpen(false); }} className="qmp-icon-btn shrink-0">
              <X className="h-4 w-4" />
            </button>
          </div>
          {query.trim().length === 0 && (<div className="border-b border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-2 text-xs text-[var(--app-muted)]">{placeholder}</div>)}
          {query.trim().length >= 2 && (<div className="max-h-[70vh] overflow-y-auto border-b border-[var(--app-border)] bg-[var(--app-surface)] shadow-lg">{list}</div>)}
          {query.trim().length === 1 && (<div className="border-b border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-2.5 text-[0.8125rem] text-[var(--app-muted)] shadow-lg">{hintText}</div>)}
        </div>
      )}
    </>
  );
}
