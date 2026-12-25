'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';

type StepStatus = 'passed' | 'failed' | 'blocked' | 'retest' | 'not_run' | 'untested';

type Step = {
  step_number: number;
  action: string;
  expected_result: string;
  execution_step_id: string | null;
  status: StepStatus;
  actual_result: string;
};

export type StepChangedUpdate = {
  executionId: string;
  derivedStatus: string;
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  retest: number;
  notRun: number;
  executed: number;
};

const STATUS_BUTTONS: { value: StepStatus; label: string; activeClass: string }[] = [
  { value: 'passed', label: 'Passed', activeClass: 'bg-[var(--app-success)] text-white border-[var(--app-success)]' },
  { value: 'failed', label: 'Failed', activeClass: 'bg-[var(--app-danger)] text-white border-[var(--app-danger)]' },
  { value: 'blocked', label: 'Blocked', activeClass: 'bg-[var(--app-warning)] text-white border-[var(--app-warning)]' },
  { value: 'retest', label: 'Retest', activeClass: 'bg-[var(--app-accent)] text-white border-[var(--app-accent)]' },
  { value: 'not_run', label: 'Not Run', activeClass: 'bg-slate-500 text-white border-slate-500' },
];

function breakdown(list: Step[]) {
  return {
    passed: list.filter((s) => s.status === 'passed').length,
    failed: list.filter((s) => s.status === 'failed').length,
    blocked: list.filter((s) => s.status === 'blocked').length,
    retest: list.filter((s) => s.status === 'retest').length,
    notRun: list.filter((s) => s.status === 'not_run' || s.status === 'untested').length,
    executed: list.filter((s) => s.status !== 'not_run' && s.status !== 'untested').length,
  };
}

export function StepExecutionPanel({ executionId, onChanged }: { executionId: string; onChanged?: (u: StepChangedUpdate) => void }) {
  const { tx } = useTranslation();
  const [steps, setSteps] = useState<Step[]>([]);
  const [testCaseId, setTestCaseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingStep, setSavingStep] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const report = useCallback((list: Step[], derivedStatus?: string) => {
    if (!onChanged) return;
    const b = breakdown(list);
    onChanged({ executionId, derivedStatus: derivedStatus ?? '', total: list.length, ...b });
  }, [executionId, onChanged]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/test-executions/${executionId}/steps`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load steps.');
      if (data.syncError) throw new Error(`${tx('Step loaded but case status could not sync:')} ${data.syncError}`);
      const list: Step[] = data.steps ?? [];
      setSteps(list);
      setTestCaseId(data.execution?.test_case_id ?? '');
      setDrafts(Object.fromEntries(list.map((s) => [s.step_number, s.actual_result ?? ''])));
      report(list, data.derivedStatus ?? data.execution?.status);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load steps.');
    } finally {
      setLoading(false);
    }
  }, [executionId, report]);

  useEffect(() => { void load(); }, [load]);

  const saveStep = async (step: Step, nextStatus: StepStatus, nextActual: string) => {
    setSavingStep(step.step_number);
    setError('');
    try {
      const res = await fetch(`/api/test-executions/${executionId}/steps`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stepNumber: step.step_number, status: nextStatus, actualResult: nextActual }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save step.');
      const list: Step[] = data.steps ?? steps.map((s) => s.step_number === step.step_number ? { ...s, status: nextStatus, actual_result: nextActual } : s);
      setSteps(list);
      setDrafts((d) => ({ ...d, [step.step_number]: nextActual }));
      report(list, data.derivedStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save step.');
    } finally {
      setSavingStep(null);
    }
  };

  if (loading) return <p className="text-xs text-[var(--app-muted)] px-4 py-3">{tx('Loading steps…')}</p>;
  if (error) return <p role="alert" className="text-xs text-[var(--app-danger-text)] px-4 py-3">{error.startsWith('Step loaded but case status could not sync: ') ? `${tx('Step loaded but case status could not sync:')} ${error.slice('Step loaded but case status could not sync: '.length)}` : tx(error)}</p>;
  if (!steps.length) {
    return (
      <div className="px-4 py-3 border-t border-[var(--app-border)] flex flex-wrap items-center gap-2">
        <p className="text-xs text-[var(--app-muted)]">{tx('No steps defined for this test case — steps are stored in the test case, not in the description text.')}</p>
        {testCaseId && (<Link href={`/test-cases/${testCaseId}`} className="text-xs font-medium text-[var(--app-accent-text)] hover:underline">{tx('Add steps in test case →')}</Link>)}
      </div>
    );
  }

  const b = breakdown(steps);
  const firstFailed = steps.find((s) => s.status === 'failed');
  const firstBlocked = steps.find((s) => s.status === 'blocked');
  const firstRetest = steps.find((s) => s.status === 'retest');

  return (
    <div className="border-t border-[var(--app-border)] bg-[var(--app-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--app-surface-2)] border-b border-[var(--app-border)] text-sm">
        <p className="text-xs font-medium text-[var(--app-text)]">
          {tx('Steps')} — {b.passed} {tx('passed')} • {b.failed} {tx('failed')} • {b.blocked} {tx('blocked')} • {b.retest} {tx('retest')} • {b.notRun} {tx('not run')} — {steps.length} {tx('total')}
        </p>
        <p className="text-[0.71875rem] text-[var(--app-muted)]">{tx('Priority: Failed > Blocked > Retest > Passed / Not Run')}</p>
      </div>
      {firstFailed && <p className="px-4 py-2 text-xs font-medium bg-[var(--app-danger-soft)] text-[var(--app-danger-text)] border-b border-[var(--app-danger-border)]">{tx('Overall is Failed because Step')} {firstFailed.step_number} {tx('is Failed.')}</p>}
      {!firstFailed && firstBlocked && <p className="px-4 py-2 text-xs font-medium bg-[var(--app-warning-soft)] text-[var(--app-warning-text)] border-b border-[var(--app-warning-border)]">{tx('Overall is Blocked because Step')} {firstBlocked.step_number} {tx('is Blocked (Blocked outranks Retest).')}</p>}
      {!firstFailed && !firstBlocked && firstRetest && <p className="px-4 py-2 text-xs font-medium bg-[var(--app-accent-soft)] text-[var(--app-accent-text)] border-b border-[var(--app-border)]">{tx('Overall is Retest because Step')} {firstRetest.step_number} {tx('is Retest and no step is Failed / Blocked.')}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[var(--app-surface-2)] text-left text-[0.6875rem] uppercase tracking-wider text-[var(--app-muted)] border-b border-[var(--app-border)]">
              <th className="px-3.5 py-2.5 font-medium w-10">#</th>
              <th className="px-3.5 py-2.5 font-medium">{tx('Action')}</th>
              <th className="px-3.5 py-2.5 font-medium">{tx('Expected Result')}</th>
              <th className="px-3.5 py-2.5 font-medium w-56">{tx('Status — click to set')}</th>
              <th className="px-3.5 py-2.5 font-medium w-56">{tx('Actual Result — this step only')}</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step) => (
              <tr key={step.step_number} className="border-b border-[var(--app-border)] last:border-0 align-top">
                <td className="px-3.5 py-3 font-medium text-[var(--app-text-2)]">{step.step_number}</td>
                <td className="px-3.5 py-3 text-[var(--app-text)] whitespace-pre-wrap">{step.action}</td>
                <td className="px-3.5 py-3 text-[var(--app-text-2)] whitespace-pre-wrap">{step.expected_result}</td>
                <td className="px-3.5 py-3">
                  <div className="flex flex-wrap gap-1">
                    {STATUS_BUTTONS.map((btn) => (
                      <button
                        key={btn.value}
                        type="button"
                        disabled={savingStep === step.step_number}
                        onClick={() => void saveStep(step, btn.value, drafts[step.step_number] ?? '')}
                        className={`px-2.5 py-1 rounded-md border text-[0.71875rem] font-medium transition-colors disabled:opacity-50 ${step.status === btn.value ? btn.activeClass : 'bg-[var(--app-surface)] text-[var(--app-text-2)] border-[var(--app-border-strong)] hover:bg-[var(--app-hover)]'}`}
                      >
                        {tx(btn.label)}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="px-3.5 py-3">
                  <textarea
                    value={drafts[step.step_number] ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [step.step_number]: e.target.value }))}
                    rows={2}
                    placeholder={tx('What happened on this step…')}
                    className="w-full px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingStep === step.step_number || (drafts[step.step_number] ?? '') === (step.actual_result ?? '')}
                    onClick={() => void saveStep(step, step.status, drafts[step.step_number] ?? '')}
                    className="mt-1.5 text-xs font-medium text-[var(--app-accent-text)] hover:underline disabled:opacity-40 disabled:no-underline"
                  >
                    {savingStep === step.step_number ? tx('Saving…') : tx('Save actual result')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}