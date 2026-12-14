"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';
import { AlertTriangle } from 'lucide-react';

interface TestCase {
  id: string;
  case_key?: string;
  code?: string;
  title: string;
  suite_id?: string;
  test_suite_id?: string;
  suiteId?: string;
  suite_ids?: string[];
  suites?: unknown[];
  suiteIds?: unknown[];
  suite?: { id: string } | string;
}

interface SuiteData {
  name?: string;
  description?: string;
  cases?: TestCase[];
  testCases?: TestCase[];
  test_cases?: TestCase[];
  testCaseIds?: string[];
  case_ids?: string[];
}

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></svg>
);
// Remove EXACT like Test Cases detail: solid red, white text, just Remove, no x
const removeSolidBtn = "text-xs font-normal bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white rounded-xl px-3 h-9 min-h-[40px] whitespace-nowrap shrink-0 flex items-center justify-center";
// Saved banner EXACT like Project Details: subtle dark green tint, thin green border, green text, inside card
const savedBannerCls = "w-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-normal rounded px-3 py-2.5";
const errorBannerCls = "w-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-normal rounded px-3 py-2.5";

export default function TestSuiteDetailPage({ params }: { params: { id: string } }) {
  const id = params.id;
  const [, setSuite] = useState<SuiteData | null>(null);
  const [cases, setCases] = useState<TestCase[]>([]);
  const [allCases, setAllCases] = useState<TestCase[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showRemove, setShowRemove] = useState(false);
  const [caseToRemove, setCaseToRemove] = useState<TestCase | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [inlineError, setInlineError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [sRes, cRes, suiteCasesRes] = await Promise.all([
          fetch(`/api/test-suites/${id}`, { cache: 'no-store' }),
          fetch('/api/test-cases', { cache: 'no-store' }),
          fetch(`/api/test-suites/${id}/cases`, { cache: 'no-store' }),
        ]);
        const sJ = await sRes.json().catch(() => ({}));
        const s = sJ.testSuite ?? sJ.suite ?? sJ ?? null;
        setSuite(s);
        const cJ = await cRes.json().catch(() => ({}));
        const all = cJ.testCases ?? cJ.cases ?? cJ ?? [];
        const allArr = Array.isArray(all) ? all : [];
        setAllCases(allArr);
        if (s) {
          setForm({ name: s.name ?? '', description: s.description ?? '' });
          const scJ = await suiteCasesRes.json().catch(() => ({}));
          const fromCasesEndpoint = scJ.cases ?? scJ.testCases ?? scJ.test_cases ?? null;
          let found: TestCase[] = [];
          if (Array.isArray(fromCasesEndpoint) && fromCasesEndpoint.length > 0) {
            found = fromCasesEndpoint;
          } else {
            const raw = s.cases ?? s.testCases ?? s.test_cases ?? s.testCaseIds ?? s.case_ids ?? null;
            if (Array.isArray(raw) && raw.length > 0) {
              if (typeof raw[0] === 'object') found = raw;
              else found = raw.map((cid: unknown) => allArr.find((c: TestCase) => String(c.id) === String(cid))).filter(Boolean);
            }
          }
          if (found.length === 0) {
            found = allArr.filter((c: TestCase) => {
              const sid = c.suite_id ?? c.test_suite_id ?? c.suiteId;
              if (sid && String(sid) === String(id)) return true;
              const arr = c.suite_ids ?? c.suites ?? c.suiteIds ?? [];
              if (Array.isArray(arr) && arr.some((x: unknown) => String(typeof x === 'object' && x !== null ? (x as { id?: unknown }).id : x) === String(id))) return true;
              if (c.suite && String(typeof c.suite === 'object' ? c.suite.id : c.suite) === String(id)) return true;
              return false;
            });
          }
          setCases([...found].sort((a, b) => String(a.case_key ?? a.code ?? '').localeCompare(String(b.case_key ?? b.code ?? ''), undefined, { numeric: true })));
        }
      } catch {} finally { setLoading(false); }
    })();
  }, [id]);

  const save = async () => {
    setSaving(true);
    setInlineError('');
    try {
      const res = await fetch(`/api/test-suites/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Save failed');
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 3000);
    } catch (e: unknown) {
      setInlineError(e instanceof Error ? e.message : 'Save failed');
    } finally { setSaving(false); }
  };
  const doDelete = async () => {
    try {
      const res = await fetch(`/api/test-suites/${id}`, { method: 'DELETE' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Delete failed');
      window.location.href = '/test-suites';
    } catch (e: unknown) {
      setInlineError(e instanceof Error ? e.message : 'Delete failed');
    }
  };
  const addCase = async () => {
    if (!selected) return;
    const found = allCases.find((c: TestCase) => String(c.id) === String(selected));
    if (!found) return;
    if (cases.find((c: TestCase) => String(c.id) === String(found.id))) { setSelected(''); return; }
    setInlineError('');
    try {
      const res = await fetch(`/api/test-suites/${id}/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testCaseId: String(found.id) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not add case.');
      setCases([...cases, found].sort((a, b) => String(a.case_key ?? a.code ?? '').localeCompare(String(b.case_key ?? b.code ?? ''), undefined, { numeric: true })));
      setSelected('');
    } catch (e: unknown) {
      setInlineError(e instanceof Error ? e.message : 'Could not add case.');
    }
  };
  const doRemove = async () => {
    if (!caseToRemove) return;
    const keep = cases;
    const removeId = String(caseToRemove.id);
    setCases(cases.filter((x: TestCase) => String(x.id) !== removeId));
    setShowRemove(false);
    setCaseToRemove(null);
    try {
      const res = await fetch(`/api/test-suites/${id}/cases?testCaseId=${encodeURIComponent(removeId)}`, { method: 'DELETE' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Could not remove case.');
    } catch (e: unknown) {
      setCases(keep);
      setInlineError(e instanceof Error ? e.message : 'Could not remove case.');
    }
  };

  const inputCls = "text-xs font-normal bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-2 w-full";
  const labelCls = "text-xs font-semibold text-slate-500 dark:text-slate-400";

  if (loading) return (<div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622]"><Sidebar /><div className="flex-1 flex flex-col overflow-hidden"><Header /><main className="flex-1 p-6 text-xs font-normal">Loading...</main></div></div>);

  return (
    <div className="flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full mx-auto">
            <Link href="/test-suites" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline">← Test Suites</Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white mt-2">{form.name}</h1>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md overflow-hidden mt-3">
              <div className="flex items-start justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700/50">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Test Suite Details</h2>
                  <p className="text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5">{cases.length} test case(s)</p>
                </div>
                <button onClick={() => setShowDelete(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-9 min-h-[40px] whitespace-nowrap rounded-xl border border-red-600 justify-center text-[13px] leading-5 tracking-normal sm:px-4"><TrashIcon /><span>Move to Trash</span></button>
              </div>
              <div className="px-5 py-4 space-y-4">
                {savedFlash && <div className={savedBannerCls}>Saved.</div>}
                {inlineError && <div className={errorBannerCls}>{inlineError}</div>}
                <div><label className={labelCls}>Suite Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls + ' mt-1'} /></div>
                <div><label className={labelCls}>Description</label><AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} style={{ overflow: 'hidden', resize: 'none' }} className={inputCls + ' mt-1 leading-relaxed'} /></div>
              </div>
            </div>
            <div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md p-5 mt-4">
              <h2 className="text-xs font-normal text-slate-900 dark:text-white">Test Cases in this Suite</h2>
              <div className="flex gap-2 mt-3">
                <select value={selected} onChange={(e) => setSelected(e.target.value)} className={inputCls + ' flex-1'}><option value="">Select a test case to add...</option>{allCases.map((c: TestCase) => (<option key={c.id} value={String(c.id)}>{c.case_key ?? c.code} - {c.title}</option>))}</select>
                <button onClick={addCase} className="font-normal bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white rounded-xl px-3 h-9 min-h-[40px] whitespace-nowrap shrink-0 flex items-center justify-center text-[13px] leading-5 tracking-normal">Add Case</button>
              </div>
              <div className="mt-3 space-y-2">
                {cases.map((c: TestCase) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 border border-slate-200 dark:border-slate-700/50 rounded px-3 py-2">
                    <Link href={`/test-cases/${c.id}`} className="text-sm font-normal text-[#667eea] dark:text-blue-400 hover:underline flex-1 min-w-0 truncate">{c.case_key ?? c.code} - {c.title}</Link>
                    <button onClick={() => { setCaseToRemove(c); setShowRemove(true); }} className={removeSolidBtn}>Remove</button>
                  </div>
                ))}
                {cases.length === 0 && <p className="text-xs font-normal text-slate-500">No test cases in this suite yet.</p>}
              </div>
            </div>
            <div className="mt-6 flex gap-2">
  <button onClick={save} disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[13px] lg:leading-5 lg:tracking-normal">{saving ? 'Saving...' : 'Save Changes'}</button>
  <Link href="/test-suites" className="flex-1 text-center bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 px-1.5 py-2 rounded-xl text-[13px] leading-5 tracking-normal font-normal">Cancel</Link>
</div>
          </div>
        </main>
      </div>
      {showDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowDelete(false)} role="dialog" aria-modal="true" aria-label="Move this test suite to Trash?">
          <div className="w-full max-w-[calc(100vw-2rem)] max-w-md bg-white dark:bg-[#182232] rounded-lg p-5 shadow-xl mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-3">
              <div className="shrink-0 w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center" aria-hidden="true">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Move this test suite to Trash?</h3>
                <p className="text-xs font-normal text-slate-400 dark:text-slate-400 mt-1.5 leading-relaxed">This will move this suite to Trash and hide it from the list. Its test cases are kept and will be restored with it. You can restore it from Trash.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-5 justify-end">
              <button onClick={doDelete} className="font-normal bg-red-600 hover:bg-red-700 text-white rounded-xl border border-red-600 px-3.5 py-2.5 min-h-[44px] text-[13px] leading-5 tracking-normal order-1 sm:order-1">Move to Trash</button>
       <button onClick={() => setShowDelete(false)} className="font-normal border border-slate-300 dark:border-slate-600 rounded-xl px-3.5 py-2.5 min-h-[44px] hover:bg-slate-50 dark:hover:bg-slate-700 text-[13px] leading-5 tracking-normal order-2 sm:order-2">Cancel</button>
            </div>
          </div>
        </div>
      )}
      {showRemove && caseToRemove && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => { setShowRemove(false); setCaseToRemove(null); }} role="dialog" aria-modal="true" aria-label="Remove this test case from the suite?">
          <div className="w-full max-w-[calc(100vw-2rem)] max-w-md bg-white dark:bg-[#182232] rounded-lg p-5 shadow-xl mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-3">
              <div className="shrink-0 w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center" aria-hidden="true">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[13px] leading-5 tracking-normal font-semibold text-slate-900 dark:text-white">Remove this test case from the suite?</h3>
                <p className="text-[13px] leading-5 tracking-normal font-normal text-slate-400 dark:text-slate-400 mt-1.5 leading-5">This will remove {caseToRemove.case_key ?? caseToRemove.code} - {caseToRemove.title} from this suite. The test case itself is kept, you can add it back later.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-5 justify-end">
       <button onClick={doRemove} className="font-normal bg-red-600 hover:bg-red-700 text-white rounded-xl px-3.5 py-2.5 min-h-[44px] text-[13px] leading-5 tracking-normal order-1 sm:order-1">Remove case</button>
       <button onClick={() => { setShowRemove(false); setCaseToRemove(null); }} className="font-normal border border-slate-300 dark:border-slate-600 rounded-xl px-3.5 py-2.5 min-h-[44px] hover:bg-slate-50 dark:hover:bg-slate-700 h-9 text-[13px] leading-5 tracking-normal order-2 sm:order-2">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}