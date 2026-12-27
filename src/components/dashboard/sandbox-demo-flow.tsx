'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { Play, Check, Loader2, Undo2, Sparkles, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/lib/i18n';
import { isSandboxEmail } from '@/lib/demo-account';

type StepStatus = 'pending' | 'running' | 'done' | 'error';
interface FlowStep { label: string; status: StepStatus }
interface CreatedItems {
  email: string;
  requirementId?: string;
  testCaseId?: string;
  testRunId?: string;
  defectId?: string;
}

const STORAGE_KEY = 'qmp_sandbox_demo_flow';
const STEP_LABELS = [
  'Create requirement',
  'Create linked test case',
  'Create test run',
  'Execute test case (fails)',
  'File defect from failure',
];

async function api(method: string, path: string, body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function SandboxDemoFlow() {
  const { tx } = useTranslation();
  const [email, setEmail] = useState<string | null>(null);
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [running, setRunning] = useState(false);
  const [created, setCreated] = useState<CreatedItems | null>(null);

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    supabase.auth.getUser().then(({ data }) => {
      const userEmail = data.user?.email ?? null;
      if (!isSandboxEmail(userEmail)) return;
      setEmail(userEmail);
      try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as CreatedItems | null;
        if (stored && stored.email === userEmail) {
          setCreated(stored);
          setSteps(STEP_LABELS.map((label) => ({ label, status: 'done' as StepStatus })));
        } else if (stored) {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    });
  }, []);

  if (!email) return null;

  const setStep = (index: number, status: StepStatus) =>
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, status } : s)));

  async function runFlow() {
    if (running || !email) return;
    setRunning(true);
    setCreated(null);
    setSteps(STEP_LABELS.map((label) => ({ label, status: 'pending' as StepStatus })));
    const items: CreatedItems = { email };
    let current = 0;
    try {
      const projectsData = await api('GET', '/api/projects');
      const projects = projectsData.projects ?? projectsData ?? [];
      const projectId = projects[0]?.id;
      if (!projectId) throw new Error('No project found in sandbox.');
      const stamp = Date.now().toString().slice(-6);

      setStep(current, 'running');
      const req = await api('POST', '/api/requirements', {
        projectId,
        reqKey: `DEMO-${stamp}`,
        title: 'Saved-card checkout completes within 3 seconds',
        description: 'Returning customers paying with a saved card should see confirmation within 3 seconds.',
        priority: 'high',
        type: 'functional',
      });
      items.requirementId = req.requirement?.id ?? req.id;
      setStep(current++, 'done');
      await wait(450);

      setStep(current, 'running');
      const tc = await api('POST', '/api/test-cases', {
        projectId,
        title: 'Checkout with saved card completes',
        caseKey: `DEMO-${stamp}`,
        requirementIds: items.requirementId ? [items.requirementId] : [],
        priority: 'high',
        steps: [
          { action: 'Add an item to the cart and go to checkout', expected_result: 'Checkout page shows the saved card' },
          { action: 'Confirm payment with the saved card', expected_result: 'Confirmation appears within 3 seconds' },
        ],
      });
      items.testCaseId = tc.testCase?.id ?? tc.id;
      setStep(current++, 'done');
      await wait(450);

      setStep(current, 'running');
      const run = await api('POST', '/api/test-runs', {
        projectId,
        name: `Demo flow run ${stamp}`,
        description: 'Created by the sandbox demo flow.',
        caseIds: items.testCaseId ? [items.testCaseId] : [],
      });
      items.testRunId = run.testRun?.id ?? run.id;
      setStep(current++, 'done');
      await wait(450);

      setStep(current, 'running');
      const executions = await api('GET', `/api/test-runs/${items.testRunId}/executions`);
      const executionId = executions.executions?.[0]?.id;
      if (!executionId) throw new Error('Test run has no executions.');
      await api('PATCH', `/api/test-executions/${executionId}`, {
        status: 'failed',
        actual_result: 'Payment spinner ran for 6.2 seconds before confirmation appeared.',
        comments: 'Recorded by the sandbox demo flow.',
      });
      setStep(current++, 'done');
      await wait(450);

      setStep(current, 'running');
      const defect = await api('POST', '/api/defects', {
        projectId,
        summary: 'Saved-card checkout spinner exceeds 3 seconds',
        severity: 'major',
        priority: 'high',
        testCaseId: items.testCaseId,
        testExecutionId: executionId,
        description: 'Confirmation took 6.2 seconds with a saved card, over the 3 second requirement.',
        environment: 'Sandbox demo',
        stepsToReproduce: '1. Add an item to the cart. 2. Check out with a saved card. 3. Time the confirmation.',
        expectedResult: 'Confirmation within 3 seconds.',
        actualResult: 'Spinner ran for 6.2 seconds.',
      });
      items.defectId = defect.defect?.id ?? defect.id;
      setStep(current++, 'done');

      setCreated(items);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      toast.success(tx('Demo flow complete'));
    } catch (error) {
      setStep(current, 'error');
      if (items.requirementId || items.testCaseId || items.testRunId || items.defectId) {
        setCreated(items);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      }
      toast.error(error instanceof Error ? error.message : tx('Demo flow failed. Please try again.'));
    } finally {
      setRunning(false);
    }
  }

  async function undoFlow() {
    if (!created || running) return;
    setRunning(true);
    const targets: Array<[string, string | undefined]> = [
      ['/api/defects/', created.defectId],
      ['/api/test-runs/', created.testRunId],
      ['/api/test-cases/', created.testCaseId],
      ['/api/requirements/', created.requirementId],
    ];
    let failures = 0;
    for (const [prefix, id] of targets) {
      if (!id) continue;
      try {
        await api('DELETE', `${prefix}${id}`);
      } catch {
        failures++;
      }
    }
    localStorage.removeItem(STORAGE_KEY);
    setCreated(null);
    setSteps([]);
    setRunning(false);
    if (failures) toast.error(tx('Demo flow failed. Please try again.'));
    else toast.success(tx('Demo flow items removed.'));
  }

  return (
    <section className="qmp-card p-4 sm:p-5 mb-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[var(--app-accent-soft)] border border-[var(--app-border)] flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-[var(--app-accent-text)]" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[0.9375rem] font-semibold text-[var(--app-text)]">{tx('Private sandbox demo')}</h2>
          <p className="text-[0.8125rem] text-[var(--app-muted)] mt-1 max-w-2xl">
            {tx('This workspace is yours alone. Edit anything, reset it from the header, or run the demo flow to create a requirement, test case, run, failure, and defect with real actions.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={() => void runFlow()} disabled={running} className="qmp-btn qmp-btn-primary">
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {running ? tx('Running demo flow...') : tx('Run demo flow')}
          </button>
          {created && (
            <button type="button" onClick={() => void undoFlow()} disabled={running} className="qmp-btn">
              <Undo2 className="w-4 h-4" /> {tx('Undo demo flow')}
            </button>
          )}
        </div>
      </div>
      {steps.length > 0 && (
        <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-2 text-[0.8125rem] text-[var(--app-text)]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-accent-soft)]">
                {step.status === 'done' && <Check className="h-3.5 w-3.5 text-[var(--app-accent-text)]" />}
                {step.status === 'running' && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--app-accent-text)]" />}
                {step.status === 'error' && <span className="text-[0.625rem] font-bold text-red-500">!</span>}
              </span>
              <span className={step.status === 'pending' ? 'text-[var(--app-muted)]' : ''}>{tx(step.label)}</span>
            </li>
          ))}
        </ol>
      )}
      {created?.testRunId && (
        <div className="mt-4 flex flex-wrap gap-4 text-[0.8125rem] font-medium text-[var(--app-accent-text)]">
          <Link href={`/test-runs/${created.testRunId}`} className="inline-flex items-center gap-1 hover:underline">
            {tx('View test run')} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {created.defectId && (
            <Link href={`/defects/${created.defectId}`} className="inline-flex items-center gap-1 hover:underline">
              {tx('View defect')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
