'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';

type Msg = { role: 'user' | 'assistant'; text: string };
type Project = { id: string; name: string };
type Requirement = { id: string; label: string; project_id: string };
type GenCase = { title: string; description: string; preconditions: string; steps: { action: string; expected_result: string }[]; priority: string; test_type: string; suggestedCaseKey: string };

interface RawApiResponse {
  id?: unknown;
  name?: unknown;
  title?: unknown;
  projects?: unknown[];
  requirements?: unknown[];
  data?: unknown[];
  project_id?: unknown;
  projectId?: unknown;
  req_key?: unknown;
}

function normProjects(data: unknown): Project[] {
  const raw: RawApiResponse[] = Array.isArray(data)
    ? (data as RawApiResponse[])
    : Array.isArray((data as RawApiResponse)?.projects)
    ? ((data as RawApiResponse).projects as RawApiResponse[])
    : Array.isArray((data as RawApiResponse)?.data)
    ? ((data as RawApiResponse).data as RawApiResponse[])
    : [];
  return raw
    .map((r) => ({ id: String(r?.id ?? ''), name: String(r?.name ?? r?.title ?? '') }))
    .filter((x) => x.id && x.name);
}

function normReqs(data: unknown): Requirement[] {
  const raw: RawApiResponse[] = Array.isArray(data)
    ? (data as RawApiResponse[])
    : Array.isArray((data as RawApiResponse)?.requirements)
    ? ((data as RawApiResponse).requirements as RawApiResponse[])
    : Array.isArray((data as RawApiResponse)?.data)
    ? ((data as RawApiResponse).data as RawApiResponse[])
    : [];
  return raw
    .map((r) => ({
      id: String(r?.id ?? ''),
      project_id: String(r?.project_id ?? r?.projectId ?? ''),
      label: String(r?.req_key ? `${r.req_key} — ${String(r.title ?? r.name ?? '').slice(0, 35)}` : (r?.title ?? r?.name ?? '')),
    }))
    .filter((x) => x.id && x.label);
}

export default function AIAssistantPage() {
  const { tx } = useTranslation();
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', text: tx('Hi! I can help you write test cases, summarize a test run, or draft defect descriptions. What do you want to do?') },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Phase B — Generate + Save
  const [projects, setProjects] = useState<Project[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [genProjectId, setGenProjectId] = useState('');
  const [genReqId, setGenReqId] = useState('');
  const [genCases, setGenCases] = useState<GenCase[]>([]);
  const [genSelected, setGenSelected] = useState<string[]>([]);
  const [genLoading, setGenLoading] = useState(false);
  const [genCreating, setGenCreating] = useState(false);
  const [genMsg, setGenMsg] = useState('');
  const [genError, setGenError] = useState('');

  useEffect(() => {
    fetch('/api/projects', { cache: 'no-store' }).then((r) => r.json()).then((d) => { const list = normProjects(d); setProjects(list); if (list.length) setGenProjectId(list[0].id); }).catch(() => {});
    fetch('/api/requirements', { cache: 'no-store' }).then((r) => r.json()).then((d) => setRequirements(normReqs(d))).catch(() => {});
  }, []);

  const filteredReqs = useMemo(() => genProjectId ? requirements.filter((r) => !r.project_id || r.project_id === genProjectId) : requirements, [genProjectId, requirements]);
  useEffect(() => {
    if (filteredReqs.length && !filteredReqs.some((r) => r.id === genReqId)) setGenReqId(filteredReqs[0].id);
    if (!filteredReqs.length) setGenReqId('');
  }, [filteredReqs, genReqId]);

  const autoGrow = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  useEffect(() => { autoGrow(); }, [input]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  interface AiResponse {
  reply?: string;
  message?: string;
  answer?: string;
  error?: string;
}

const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = input.trim();
    if (!q || sending) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setSending(true);
    try {
      const res = await fetch('/api/ai-assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: q }) });
      const text = await res.text();
      let data: AiResponse = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
      if (!res.ok) throw new Error(data.error || 'Could not get a reply.');
      const reply = data.reply || data.message || data.answer || tx('No reply.');
      setMessages((m) => [...m, { role: 'assistant', text: reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : tx('Could not get a reply.');
      setMessages((m) => [...m, { role: 'assistant', text: `${tx('Sorry, I could not reply:')} ${msg}` }]);
    } finally {
      setSending(false);
    }
  };

  const clear = () => {
    setMessages([{ role: 'assistant', text: tx('Cleared. What do you want to do next?') }]);
  };

  interface GenerateResponse {
  cases?: GenCase[];
  error?: string;
}

const generate = async () => {
    setGenError(''); setGenMsg(''); setGenCases([]); setGenSelected([]);
    if (!genProjectId) { setGenError('Select a project.'); return; }
    if (!genReqId) { setGenError('Select a requirement.'); return; }
    setGenLoading(true);
    try {
      const res = await fetch('/api/ai-assistant/generate-test-cases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: genProjectId, requirementId: genReqId }) });
      const data = (await res.json().catch(() => ({}))) as GenerateResponse;
      if (!res.ok) throw new Error(data.error || 'Could not generate test cases.');
      const cases = data.cases || [];
      setGenCases(cases);
      setGenSelected(cases.map((c) => c.suggestedCaseKey));
      setGenMsg(`${cases.length} ${tx('cases generated. Tick the ones you want, then Create Selected.')}`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : tx('Could not generate test cases.'));
    } finally { setGenLoading(false); }
  };

  const toggleGen = (key: string) => {
    setGenSelected((prev) => prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]);
  };

  const createSelected = async () => {
    setGenError(''); setGenMsg('');
    const toCreate = genCases.filter((c) => genSelected.includes(c.suggestedCaseKey));
    if (!toCreate.length) { setGenError('Tick at least one case.'); return; }
    setGenCreating(true);
    try {
      let created = 0;
      for (const c of toCreate) {
        const res = await fetch('/api/test-cases', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: genProjectId, project_id: genProjectId,
            caseKey: c.suggestedCaseKey, case_key: c.suggestedCaseKey,
            title: c.title, description: c.description, preconditions: c.preconditions,
            steps: c.steps, priority: c.priority, testType: ['functional','regression','integration','system','api','ui','performance','security','exploratory','uat'].includes(c.test_type) ? c.test_type : 'functional', type: ['functional','regression','integration','system','api','ui','performance','security','exploratory','uat'].includes(c.test_type) ? c.test_type : 'functional',
            status: 'draft', category: 'General',
            requirementIds: [genReqId], requirement_ids: [genReqId],
          }),
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || `${tx('Could not create')} ${c.suggestedCaseKey}`);
        created++;
      }
      setGenMsg(`${created} ${tx('test case(s) created — open Test Cases to see them, already linked to the requirement.')}`);
      setGenCases([]); setGenSelected([]);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : tx('Could not create test cases.'));
    } finally { setGenCreating(false); }
  };

  const prompts = [
    tx('Write test cases for login with 2FA'),
    tx('Summarize open defects for this week'),
    tx('Draft a test plan for checkout'),
  ];

  return (
    <div className="qmp-app flex h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0"><Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="w-full max-w-none flex flex-col h-full">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h1 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0"><div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#667eea]" />
              </div> {tx('AI Assistant')}</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-normal">{tx('Generate test cases, summaries, and defect drafts.')}</p>
              </div>
              <button onClick={clear} className="bg-white hover:bg-slate-50 dark:bg-[#1f2c3f] text-slate-700 dark:text-slate-200 border border-[#d8dee4] dark:border-[#28374d] font-normal px-3 py-1.5 rounded-xl inline-flex items-center gap-1 h-9 px-4 sm:h-9 sm:px-4 sm:min-h-0 sm:py-0 text-[0.8125rem] leading-5 tracking-normal"><Trash2 className="w-3.5 h-3.5" /> {tx('Clear Chat')}</button>
            </div>

            {/* Phase B — Generate + Save */}
            <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-4 mb-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0">{tx('Generate Test Cases from a Requirement')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">{tx('Pick Project + Requirement, Generate full coverage, tick the ones you want, Create Selected — they appear in Test Cases, already linked.')}</p>
              <div className="flex flex-wrap gap-2 items-end">
                <div className="min-w-0 flex-[0.9] sm:flex-none">
                  <label className="block text-xs font-normal mb-1">{tx('Project')}</label>
                  <select value={genProjectId} onChange={(e) => setGenProjectId(e.target.value)} className="min-w-0 border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded px-2 py-2 text-xs w-full sm:w-[11.25rem] max-w-full truncate qmp-ai-select compact-select">
                    <button type="button" className="min-w-0 max-w-full overflow-hidden text-left"><span className="block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{projects.find((p) => p.id === genProjectId)?.name ?? ''}</span></button>
                    {projects.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
                <div className="min-w-0 flex-[1.25] sm:flex-none">
                  <label className="block text-xs font-normal mb-1">{tx('Requirement')}</label>
                  <select value={genReqId} onChange={(e) => setGenReqId(e.target.value)} className="min-w-0 border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded px-2 py-2 text-xs w-full sm:w-[16.25rem] max-w-full truncate qmp-ai-select compact-select">
                    <button type="button" className="min-w-0 max-w-full overflow-hidden text-left"><span className="block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{filteredReqs.find((r) => r.id === genReqId)?.label ?? tx('No requirements for this project')}</span></button>
                    {filteredReqs.length === 0 && (<option value="">{tx('No requirements for this project')}</option>)}
                    {filteredReqs.map((r) => (<option key={r.id} value={r.id}>{r.label}</option>))}
                  </select>
                </div>
                <button onClick={generate} disabled={genLoading || !genProjectId || !genReqId} className="bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white text-xs font-normal px-3 py-2 rounded-xl inline-flex items-center gap-1 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal max-sm:basis-full max-sm:justify-center"><Sparkles className="w-3.5 h-3.5" /> {genLoading ? tx('Generating...') : tx('Generate')}</button>
              </div>
              {genError && (<p className="text-xs text-red-600 dark:text-red-400 mt-2">{genError}</p>)}
              {genMsg && (<p className="text-xs text-green-700 dark:text-green-400 mt-2">{genMsg}</p>)}
              {genCases.length > 0 && (
                <div className="mt-3 border border-[#d8dee4] dark:border-[#28374d] rounded p-3 space-y-2">
                  {genCases.map((c) => (
                    <label key={c.suggestedCaseKey} className="flex items-start gap-2 text-xs font-normal cursor-pointer">
                      <input type="checkbox" checked={genSelected.includes(c.suggestedCaseKey)} onChange={() => toggleGen(c.suggestedCaseKey)} className="accent-[#276fbf] mt-0.5" />
                      <span><b>{c.suggestedCaseKey}</b> — {c.title} <span className="text-slate-500">[{tx(c.priority)} / {tx(c.test_type)}] — {c.steps.length} {tx('steps')}</span><br /><span className="text-slate-500">{c.description}</span></span>
                    </label>
                  ))}
                  <button onClick={createSelected} disabled={genCreating || genSelected.length === 0} className="bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white text-xs font-normal px-3 py-2 rounded-xl mt-2 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal">{genCreating ? tx('Creating...') : `${tx('Create Selected')} (${genSelected.length})`}</button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {prompts.map((p) => (
                <button key={p} onClick={() => { setInput(p); inputRef.current?.focus(); }} className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] text-xs font-normal px-3 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1a2636]">{p}</button>
              ))}
            </div>

            <div className="flex-1 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-4 space-y-3 min-h-[12.5rem]">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded font-normal text-xs leading-relaxed break-words whitespace-pre-wrap ${m.role === 'user' ? 'bg-[#667eea] text-white' : 'bg-slate-100 dark:bg-[#1f2c3f] text-slate-800 dark:text-slate-100 border border-[#e2e8f0] dark:border-[#28374d]'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {sending && <div className="text-xs text-slate-500 dark:text-slate-400">{tx('Thinking...')}</div>}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={send} className="mt-4 bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm p-3 flex items-end gap-2">
              <AutoGrowTextarea
                ref={inputRef}
                value={input}
                onChange={(e) => { setInput(e.target.value); autoGrow(); }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
                placeholder={tx('Ask AI to write test cases, summarize runs, draft defects...')}
                rows={1}
                className="flex-1 border border-[#d8dee4] dark:border-[#28374d] bg-white dark:bg-[#1f2c3f] text-slate-900 dark:text-white rounded font-normal px-3 py-2 text-[0.8125rem] overflow-hidden resize-none"
                style={{ scrollbarWidth: 'none' }}
              />
              <button disabled={sending || !input.trim()} className="bg-[#667eea] hover:bg-[#667eea] disabled:opacity-50 text-white text-xs font-normal px-3 py-2 rounded-xl inline-flex items-center gap-1 shrink-0 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal"><Send className="w-3.5 h-3.5" /> {tx('Send')}</button>
            </form>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{tx('Enter to send · Shift + Enter for new line')}</p>
          </div>
        </main>
      </div>
    </div>
  );
}