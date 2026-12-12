'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, FileText, ClipboardList, Bug, FolderOpen } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

// SEARCH FIX: match any field, hyphen-insensitive, so TC-001 finds code TC-001 / TC001 / tc-001
const normQ = (v: any) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const matchesQuery = (item: any, q: string) => {
  if (!q) return false;
  const nq = normQ(q);
  const raw = String(q).toLowerCase().trim();
  if (!nq) return false;
  const vals: any[] = [];
  const collect = (o: any) => {
    if (o == null) return;
    if (typeof o === 'string' || typeof o === 'number') { vals.push(o); return; }
    if (Array.isArray(o)) { o.forEach(collect); return; }
    if (typeof o === 'object') { Object.values(o).forEach(collect); }
  };
  collect(item);
  return vals.some((v) => {
    const s = String(v).toLowerCase();
    return s.includes(raw) || normQ(v).includes(nq);
  });
};

const normCode = (v: any) => {
  const n = normQ(v);
  // tc001 -> tc1, tc01 -> tc1, so TC-001 matches TC-1
  return n.replace(/([a-z]+)0+(\d+)/g, '$1$2');
};
const matchesQueryDeep = (item: any, q: string) => {
  if (!q) return false;
  if (matchesQuery(item, q)) return true;
  // Also check generated codes from numeric fields: number / sequence / index -> TC-001
  const num = item?.number ?? item?.sequence ?? item?.seq ?? item?.index ?? item?.order ?? null;
  if (num != null && String(num).trim() !== '') {
    const gen1 = 'TC-' + String(num).padStart(3, '0');
    const gen2 = 'TC-' + String(num);
    if (matchesQuery({ code: gen1 }, q) || matchesQuery({ code: gen2 }, q)) return true;
  }
  // If raw is wrapped, check raw too
  if (item?.raw && matchesQuery(item.raw, q)) return true;
  return false;
};



type Result = { id: string; title: string; subtitle: string; kind: string; href: string; raw?: any; code?: string; };;

function asArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  return data.testCases ?? data.test_cases ?? data.cases ?? data.testPlans ?? data.test_plans ?? data.plans ?? data.defects ?? data.requirements ?? data.data ?? data.items ?? [];
}
function titleOf(item: any): string {
  return item?.title ?? item?.name ?? item?.summary ?? item?.case_key ?? item?.req_key ?? item?.defect_key ?? item?.key ?? item?.code ?? String(item?.id ?? '');
}
function subOf(item: any): string {
  return item?.case_key ?? item?.req_key ?? item?.defect_key ?? item?.code ?? item?.testCaseCode ?? item?.test_case_code ?? item?.key ?? item?.case_id ?? item?.test_case_key ?? item?.status ?? '';
}
function mapItems(items: any[], kind: string, hrefBase: string): Result[] {
  return items.map((it) => ({ id: String(it?.id ?? ''), title: titleOf(it), subtitle: subOf(it), kind, href: `${hrefBase}/${it?.id}`, raw: it, code: String(it?.case_key ?? it?.req_key ?? it?.defect_key ?? it?.code ?? it?.testCaseCode ?? it?.test_case_code ?? it?.key ?? it?.custom_id ?? it?.case_code ?? '') })).filter((r) => r.id);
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
  const placeholder = isFi ? 'Hae testitapauksia, suunnitelmia, vikoja...' : 'Search test cases, plans, defects...';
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
        const [tc, tp, df, rq] = await Promise.allSettled([
          fetch('/api/test-cases', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/test-plans', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/defects', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
          fetch('/api/requirements', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
        ]);
        const ql = q.toLowerCase();
        const all: Result[] = [
          ...mapItems(tc.status === 'fulfilled' ? asArray(tc.value) : [], isFi ? 'Testitapaus' : 'Test Case', '/test-cases'),
          ...mapItems(tp.status === 'fulfilled' ? asArray(tp.value) : [], isFi ? 'Testisuunnitelma' : 'Test Plan', '/test-plans'),
          ...mapItems(df.status === 'fulfilled' ? asArray(df.value) : [], isFi ? 'Vika' : 'Defect', '/defects'),
          ...mapItems(rq.status === 'fulfilled' ? asArray(rq.value) : [], isFi ? 'Vaatimus' : 'Requirement', '/requirements'),
        ];
        const filtered = all.filter((r: any) => matchesQueryDeep(r.raw ?? r, query) || matchesQueryDeep(r, query) || normCode(r.title).includes(normCode(query)) || normCode(r.subtitle).includes(normCode(query)) || normCode(r.code ?? '').includes(normCode(query)) || normCode(r.id).includes(normCode(query))).slice(0, 10);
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
    if (kind.toLowerCase().includes('plan')) return <ClipboardList className="h-4 w-4 shrink-0 text-[#667eea]" />;
    if (kind.toLowerCase().includes('defect') || kind.toLowerCase().includes('vika')) return <Bug className="h-4 w-4 shrink-0 text-red-500" />;
    if (kind.toLowerCase().includes('requirement') || kind.toLowerCase().includes('vaatimus')) return <FolderOpen className="h-4 w-4 shrink-0 text-emerald-500" />;
    return <FileText className="h-4 w-4 shrink-0 text-slate-500" />;
  };
  const list = (
    <div className="overflow-hidden rounded-lg">
      {loading ? (<div className="px-3 py-3 text-[13px] text-slate-500 dark:text-slate-400">{searchingText}</div>) : results.length === 0 ? (
        <div className="px-3 py-3"><p className="text-[13px] text-slate-600 dark:text-slate-300">{noMatchText} &ldquo;{query.trim()}&rdquo;</p><p className="mt-0.5 text-xs text-slate-400">{isFi ? 'Kokeile toista hakusanaa.' : 'Try a different search term.'}</p></div>
      ) : (
        <ul className="max-h-80 overflow-y-auto py-1">
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.id}`}>
              <button type="button" onClick={() => go(r)} onMouseEnter={() => setActive(i)} className={`flex w-full items-start gap-2.5 px-3 py-2 text-left ${i === active ? 'bg-slate-100 dark:bg-slate-800' : ''}`}>
                {iconFor(r.kind)}
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-slate-900 dark:text-white">{r.title}</span><span className="block truncate text-xs text-slate-500 dark:text-slate-400">{r.subtitle ? `${r.subtitle} • ` : ''}{r.kind}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  const inputCls = "h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] pl-9 pr-8 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#667eea]/40";
  return (
    <>
      <div ref={boxRef} className="relative hidden w-full max-w-xs flex-1 md:block lg:max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (query.trim().length >= 2) setOpen(true); }} onKeyDown={onKey} placeholder={placeholder} aria-label={placeholder} className={inputCls} />
        {query && (<button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setResults([]); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X className="h-4 w-4" /></button>)}
        {open && query.trim().length >= 2 && (<div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] shadow-lg">{list}</div>)}
        {query.trim().length === 1 && open && (<div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] px-3 py-2 text-[13px] text-slate-500 shadow-lg">{hintText}</div>)}
      </div>
      <div className="md:hidden">
        <button type="button" aria-label={placeholder} onClick={() => setMobileOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] text-slate-700 dark:text-slate-300"><Search className="h-4 w-4" /></button>
      </div>
      {mobileOpen && (
        <div className="fixed inset-x-0 top-0 z-50 md:hidden">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101622] px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey} placeholder={placeholder} aria-label={placeholder} className="h-9 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] px-3 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none" />
            <button type="button" aria-label="Close search" onClick={() => { setMobileOpen(false); setQuery(''); setOpen(false); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"><X className="h-4 w-4" /></button>
          </div>
          {query.trim().length >= 2 && (<div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] shadow-lg max-h-[60vh] overflow-y-auto">{list}</div>)}
          {query.trim().length === 1 && (<div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#182232] px-3 py-2 text-[13px] text-slate-500 shadow-lg">{hintText}</div>)}
        </div>
      )}
    </>
  );
}