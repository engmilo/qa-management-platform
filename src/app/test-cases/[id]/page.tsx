"use client";
import { useOrgRole } from '@/lib/use-org-role';

import Link from "next/link";
import { useTranslation } from '@/lib/i18n';
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ArrowLeft, Trash2 } from "lucide-react";
import { AutoGrowTextarea } from '@/components/ui/auto-grow-textarea';
import CommentsSection from '@/components/comments/CommentsSection';

interface ProjectRow {
  id: string;
  name?: string;
  key?: string;
  [key: string]: unknown;
}

interface RequirementRow {
  id: string;
  req_key?: string;
  title?: string;
  [key: string]: unknown;
}

type StepRaw = string | {
  action?: string;
  step?: string;
  description?: string;
  expected?: string;
  expectedResult?: string;
  expected_result?: string;
  result?: string;
  status?: string;
  [key: string]: unknown;
};

interface TestCaseRow {
  id?: string;
  case_key?: string;
  key?: string;
  case_id?: string;
  test_case_key?: string;
  title?: string;
  project_id?: string;
  project?: { id?: string; [key: string]: unknown };
  priority?: string;
  status?: string;
  type?: string;
  test_type?: string;
  category?: string;
  preconditions?: string;
  description?: string;
  comment?: string;
  comments?: string;
  steps?: StepRaw[];
  [key: string]: unknown;
}


export default function TestCaseDetailPage() {
  const { canWrite } = useOrgRole();
  useEffect(() => { document.body.classList.toggle('qmp-readonly-form', !canWrite); return () => { document.body.classList.remove('qmp-readonly-form'); }; }, [canWrite]);
  const { tx } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [testCase, setTestCase] = useState<TestCaseRow | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [stepToRemove, setStepToRemove] = useState<number | null>(null);
  const [showRemoveStepConfirm, setShowRemoveStepConfirm] = useState(false);
  const [removingStep, setRemovingStep] = useState(false);

  const [form, setForm] = useState({
    title: "",
    project: "QA Studio",
    priority: "medium",
    status: "approved",
    type: "functional",
    category: "Authentication",
    preconditions: "",
    description: "",
    comment: "",
  });
  const [steps, setSteps] = useState<{ action: string; expected: string; status: string }[]>([]);
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [allRequirements, setAllRequirements] = useState<RequirementRow[]>([]);

  // AUTO_DISMISS_BANNERS - success banners disappear after 4s, no refresh needed
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 4000); return () => clearTimeout(t); }, [saved]);
  useEffect(() => {
    const projId = testCase?.project_id ?? testCase?.project?.id ?? '';
    if (!projId) return;
    fetch(`/api/requirements?projectId=${projId}`, { cache: 'no-store' }).then((r) => r.json()).then((rd) => setAllRequirements(rd.requirements ?? [])).catch(() => {});
  }, [testCase?.project_id, testCase?.project?.id]);

  useEffect(() => { fetch('/api/projects', { cache: 'no-store' }).then(r => r.json()).then(j => setProjects(j.projects ?? j.data ?? j ?? [])).catch(() => {}); }, []);
  const load = useCallback(async () => {
    const res = await fetch(`/api/test-cases/${id}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load test case.");
    const d = (data.testCase ?? data.test_case ?? (data as unknown as TestCaseRow)) as TestCaseRow;
    setTestCase(d);
    setLinkedIds(((data.linkedRequirementIds ?? data.requirements?.map((r: RequirementRow) => String(r.id)) ?? []).map((x: unknown) => String(x))));
    setForm({
      title: d.title ?? "",
      project: d.project_id ?? d.project?.id ?? "",
      priority: d.priority ?? "medium",
      status: d.status ?? "approved",
      type: d.type ?? d.test_type ?? "functional",
      category: d.category ?? "Authentication",
      preconditions: d.preconditions ?? "",
      description: d.description ?? "",
      comment: d.comment ?? d.comments ?? "",
    });
    const s = data.steps ?? d.steps ?? [];
    setSteps(
      Array.isArray(s)
        ? s.map((x: StepRaw) =>
            typeof x === "string"
              ? { action: x, expected: "", status: "not_run" }
              : {
                  action: x.action ?? x.step ?? x.description ?? "",
                  expected: x.expected ?? x.expectedResult ?? x.expected_result ?? x.result ?? "",
                  status: x.status ?? x.result ?? "not_run",
                }
          )
        : []
    );
  }, [id]);

  useEffect(() => {
    (async () => {
      try { await load(); } catch (e) { setError(e instanceof Error ? e.message : "Could not load test case."); } finally { setLoading(false); }
    })();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(""); setSaved(false);
    try {
      const res = await fetch(`/api/test-cases/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, project_id: form.project, steps, linkedRequirementIds: linkedIds, requirementIds: linkedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save.");
      setTestCase(data.testCase ?? data); setSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save."); } finally { setSaving(false); }
  };

  const removeTestCase = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/test-cases/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Could not delete."); setShowDeleteConfirm(false); return; }
      router.push("/test-cases");
    } finally { setDeleting(false); }
  };

  const addStep = () => setSteps((prev) => [...prev, { action: "", expected: "", status: "not_run" }]);
  const updateStep = (i: number, field: "action" | "expected" | "status", v: string) =>
    setSteps((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: v } : s)));
  const confirmRemoveStep = async () => {
    if (stepToRemove === null) return;
    setRemovingStep(true);
    try { setSteps((prev) => prev.filter((_, i) => i !== stepToRemove)); setShowRemoveStepConfirm(false); setStepToRemove(null); } finally { setRemovingStep(false); }
  };

  const caseId = testCase?.case_key ?? testCase?.key ?? testCase?.case_id ?? testCase?.test_case_key ?? "TC-001";

  if (loading)
    return (
      <div className="qmp-app flex h-dvh sm:h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100">
        <Sidebar /><div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0"><Header /><main className="flex-1 p-6 text-xs">{tx('Loading...')}</main></div>
      </div>
    );

  return (
    <div className="qmp-app flex h-dvh sm:h-screen bg-[#f5f7f9] dark:bg-[#101622] text-slate-800 dark:text-slate-100 transition-colors">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0">
        <Header />
        <main className="flex-1 overflow-y-auto min-h-0 px-6 pt-6 pb-24 sm:p-6">
          <div className="w-full max-w-none">
            <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 mb-5">
              <Link href="/test-cases" className="text-xs font-normal text-[#667eea] dark:text-blue-400 hover:underline inline-flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> {tx('Test Cases')}</Link>
            </div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white mb-5">{form.title || tx('Test Case')}</h1>
            {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded text-xs">{tx(error)}</div>}
            {saved && <div className="mb-4 p-3 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900 rounded text-xs">{tx('Saved.')}</div>}

            {testCase && (
              <form onSubmit={save}>
                <div className="bg-white dark:bg-[#182232] border border-[#d8dee4] dark:border-[#28374d] rounded-md shadow-sm overflow-hidden">
                  <div className="dark:bg-[#141d28] px-6 py-4 flex justify-between items-start">
                    <div>
                      <span className="inline-flex bg-[#1e2a3d] text-blue-300 text-xs px-2 py-0.5 rounded font-normal">{caseId}</span>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight text-left m-0 mt-2">{tx('Test Case Details')}</h2>
                      <p className="text-xs text-slate-500 mt-1 font-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('Change any field and click Save Changes. There is no separate Edit button.')}</p>
                    </div>
                    <button style={{ display: canWrite ? undefined : 'none',  fontWeight: 400 }} type="button" onClick={() => setShowDeleteConfirm(true)} className="inline-flex items-center gap-1 shrink-0 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-9 min-h-[2.5rem] whitespace-nowrap rounded-xl border border-red-600 justify-center text-[0.8125rem] leading-5 tracking-normal sm:px-4"><Trash2 className="w-3.5 h-3.5" />{tx('Move to Trash')}</button>
                  </div>

                  <div className="p-6 space-y-5">
                    <div><label className="block text-xs font-normal mb-1.5">{tx('Title *')}</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf]" /></div>
                    <div><label className="block text-xs font-normal mb-1.5">{tx('Project')}</label><select value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200">{projects.map((p: ProjectRow) => (<option key={String(p.id)} value={String(p.id)}>{p.key ? `${p.key} — ${p.name}` : p.name}</option>))}</select></div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div><label className="block text-xs font-normal mb-1.5">{tx('Priority')}</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200"><option value="low">{tx('Low')}</option><option value="medium">{tx('Medium')}</option><option value="high">{tx('High')}</option><option value="urgent">{tx('Urgent')}</option><option value="critical">{tx('Critical')}</option></select></div>
                      <div><label className="block text-xs font-normal mb-1.5">{tx('Status')}</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200">
  <option value="draft">{tx('Draft')}</option>
  <option value="in_review">{tx('In Review')}</option>
  <option value="ready">{tx('Ready')}</option>
  <option value="approved">{tx('Approved')}</option>
  <option value="archived">{tx('Archived')}</option>
  </select></div>
                      <div><label className="block text-xs font-normal mb-1.5">{tx('Type')}</label><select value={form.type} onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'center' })} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200"><option value="functional">{tx('Functional')}</option><option value="regression">{tx('Regression')}</option><option value="smoke">{tx('Smoke')}</option><option value="usability">{tx('Usability')}</option><option value="security">{tx('Security')}</option><option value="performance">{tx('Performance')}</option><option value="integration">{tx('Integration')}</option><option value="ui">UI</option><option value="api">API</option><option value="automation">{tx('Automation')}</option><option value="e2e">E2E</option><option value="uat">UAT</option><option value="system">{tx('System')}</option><option value="exploratory">{tx('Exploratory')}</option></select></div>
                    </div>
                    <div><label className="block text-xs font-normal mb-1.5">{tx('Category')}</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf]" /></div>
                    <div><label className="block text-xs font-normal mb-1.5">{tx('Preconditions')}</label><AutoGrowTextarea value={form.preconditions} onChange={(e) => setForm({ ...form, preconditions: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }} rows={2} placeholder={tx('e.g. User account exists, app is on login page')} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] resize-none overflow-hidden" /></div>
                    <div><label className="block text-xs font-normal mb-1.5">{tx('Description')}</label><AutoGrowTextarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} rows={3} className="w-full border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] resize-none overflow-hidden" /></div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2 text-[0.8125rem] leading-5 tracking-normal font-normal"><span className="font-semibold text-slate-900 dark:text-white text-[0.8125rem] leading-5 tracking-normal font-normal">{tx('Steps & Expected Result')}</span><button type="button" onClick={addStep} className="inline-flex items-center justify-center shrink-0 bg-[#667eea] hover:bg-[#667eea] text-white font-normal px-3 h-9 min-h-[2.5rem] whitespace-nowrap rounded-xl text-[0.8125rem] leading-5 tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{tx('+ Add Step')}</button></div>
                      <div className="space-y-2">
                        {steps.map((step, index) => (
                          <div key={index} className="grid grid-cols-[auto_1fr] gap-2 items-start">
                            <span className="text-xs text-slate-500 pt-2 w-4 shrink-0">{index + 1}.</span>
                            <AutoGrowTextarea value={step.action} onChange={(e) => updateStep(index, "action", e.target.value)} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }} placeholder={tx('Action')} rows={1} className="flex-1 border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] resize-none overflow-hidden min-h-[2.25rem]" />
                            <AutoGrowTextarea value={step.expected} onChange={(e) => updateStep(index, "expected", e.target.value)} onInput={(e) => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'; }} ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }} placeholder={tx('Expected result')} rows={1} className="col-start-2 flex-1 border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#276fbf] resize-none overflow-hidden min-h-[2.25rem]" />
                            <button type="button" onClick={() => { setStepToRemove(index); setShowRemoveStepConfirm(true); }} style={{ display: canWrite ? undefined : 'none',  fontWeight: 400 }} className="col-start-2 justify-self-end inline-flex items-center justify-center bg-[#dc2626] hover:bg-[#b91c1c] text-white font-normal px-3 h-8 min-h-[2.25rem] whitespace-nowrap rounded-xl text-[0.8125rem] leading-5 tracking-normal">{tx('Remove')}</button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div><label className="block text-xs font-normal mb-1.5">{tx('Linked Requirements')}</label><div className="border border-[#d8dee4] dark:border-[#28374d] rounded px-3 py-1.5 text-[0.8125rem] bg-white dark:bg-[#101622] space-y-1">{allRequirements.length === 0 ? (<p className="text-xs text-slate-500">{tx('No requirements in this project.')}</p>) : (allRequirements.map((req: RequirementRow) => (<label key={String(req.id)} className="flex items-center gap-2 text-xs font-normal"><input type="checkbox" checked={linkedIds.includes(String(req.id))} onChange={(e) => { const rid = String(req.id); setLinkedIds((prev) => e.target.checked ? [...prev, rid] : prev.filter((x) => x !== rid)); }} className="accent-[#276fbf]" /> {req.req_key} — {req.title}</label>)))}</div></div>

                  </div>
                </div>

                
            {testCase && <CommentsSection entityType="test_case" entityId={id} />}
  <div className="mt-6 flex gap-2">
  <button disabled={saving} className="flex-1 bg-[#667eea] hover:bg-[#667eea] text-white text-xs font-normal py-2 rounded-xl disabled:opacity-50 lg:text-[0.8125rem] lg:leading-5 lg:tracking-normal" style={canWrite ? undefined : { display: 'none' }}>{saving ? tx('Saving...') : tx('Save Changes')}</button>
  <Link href="/test-cases" className="qmp-btn qmp-btn-secondary flex-1">{tx('Cancel')}</Link>
</div>

              </form>
            )}
          </div>

          <ConfirmDialog open={showRemoveStepConfirm} title={tx('Remove this step?')} message={tx('This will remove this step.')} confirmLabel={tx('Remove step')} deleting={removingStep} onConfirm={confirmRemoveStep} onCancel={() => { setShowRemoveStepConfirm(false); setStepToRemove(null); }} />
          <ConfirmDialog open={showDeleteConfirm} title={tx('Move this test case to Trash?')} message={tx('This will move this test case to Trash. You can restore it from Trash.')} confirmLabel={tx('Move to Trash')} deleting={deleting} onConfirm={removeTestCase} onCancel={() => setShowDeleteConfirm(false)} />
        </main>
      </div>
    </div>
  );
}