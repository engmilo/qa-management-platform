import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface TestCaseStepRow {
  id: string;
  step_number: number;
  action: string;
  expected_result: string;
  status?: string;
  actual_result?: string;
  comments?: string;
  test_case_step_id?: string;
}

interface ExecutionStepRow {
  test_execution_id: string;
  test_case_step_id: string | null;
  step_number: number;
  action: string;
  expected_result: string;
  status: string;
  actual_result: string;
  comments: string;
}

// P1.3 Per-step execution — API only
// GET  /api/test-executions/[id]/steps  — returns steps for one execution
// PATCH /api/test-executions/[id]/steps — saves per-step results + updates overall execution status
// AUTO-COMPLETE: if every execution in the run is decided (not not_run),
// the run is marked completed automatically.

function overallFromSteps(steps: { status: string }[]): string {
  if (steps.length === 0) return 'not_run';
  if (steps.some((s) => s.status === 'failed')) return 'failed';
  if (steps.some((s) => s.status === 'blocked')) return 'blocked';
  if (steps.every((s) => s.status === 'passed')) return 'passed';
  if (steps.some((s) => s.status === 'retest')) return 'retest';
  if (steps.every((s) => s.status === 'not_run')) return 'not_run';
  return 'not_run';
}

export async function GET(_req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: exec, error: execErr } = await supabase
    .from('test_executions')
    .select('id, test_case_id, test_runs(organization_id)')
    .eq('id', params.id)
    .maybeSingle();
  if (execErr || !exec) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });

  const runRaw = (exec as any)?.test_runs;
  const run = Array.isArray(runRaw) ? runRaw[0] : runRaw;
  if (!run?.organization_id) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });

  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', run.organization_id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!membership || membership.role === 'viewer') return NextResponse.json({ error: 'Read-only access.' }, { status: 403 });

  const [{ data: caseSteps, error: caseStepsError }, { data: execSteps, error: execStepsError }] = await Promise.all([
    supabase.from('test_case_steps').select('*').eq('test_case_id', exec.test_case_id).order('step_number'),
    supabase.from('test_execution_steps').select('*').eq('test_execution_id', params.id).order('step_number'),
  ]);
  if (caseStepsError) return NextResponse.json({ error: 'Failed to fetch test case steps.' }, { status: 500 });
  if (execStepsError) return NextResponse.json({ error: 'Failed to fetch execution steps.' }, { status: 500 });

  const savedByNumber = new Map<number, TestCaseStepRow>((execSteps ?? []).map((s: TestCaseStepRow) => [s.step_number, s]));
  const base = (caseSteps ?? []).length > 0 ? caseSteps : (execSteps ?? []);
  if (!base || base.length === 0) {
    return NextResponse.json({ execution: exec, steps: [] });
  }
  const steps = base.map((s: TestCaseStepRow) => {
    const saved = savedByNumber.get(s.step_number);
    return {
      step_number: s.step_number,
      action: saved?.action ?? s.action ?? '',
      expected_result: saved?.expected_result ?? s.expected_result ?? '',
      status: saved?.status ?? s.status ?? 'not_run',
      actual_result: saved?.actual_result ?? s.actual_result ?? '',
      comments: saved?.comments ?? s.comments ?? '',
      test_case_step_id: s.id ?? saved?.test_case_step_id ?? null,
    };
  });

  return NextResponse.json({ execution: exec, steps });
}

export async function PATCH(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Get the execution with its test_run org for authorization - use params.id directly
  const { data: exec, error: execErr } = await supabase
    .from('test_executions')
    .select('id, test_case_id, test_run_id, test_runs(organization_id)')
    .eq('id', params.id)
    .maybeSingle();
  if (execErr || !exec) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });

  const runRaw = (exec as any)?.test_runs;
  const run = Array.isArray(runRaw) ? runRaw[0] : runRaw;
  if (!run?.organization_id) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });

  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', run.organization_id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!membership || membership.role === 'viewer') return NextResponse.json({ error: 'Read-only access.' }, { status: 403 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (!Array.isArray(body.steps)) return NextResponse.json({ error: 'steps array required' }, { status: 400 });

  const rows: ExecutionStepRow[] = (body.steps as unknown[]).map((s: unknown) => {
    const step = s as Record<string, unknown>;
    return {
      test_execution_id: params.id,
      test_case_step_id: (step.test_case_step_id as string) ?? null,
      step_number: Number(step.step_number),
      action: (step.action as string) ?? '',
      expected_result: (step.expected_result as string) ?? '',
      status: ['not_run', 'passed', 'failed', 'blocked', 'retest', 'not_applicable'].includes(step.status as string) ? step.status as string : 'not_run',
      actual_result: (step.actual_result as string) ?? '',
      comments: (step.comments as string) ?? '',
    };
  });

  const { error: upErr } = await supabase
    .from('test_execution_steps')
    .upsert(rows, { onConflict: 'test_execution_id,step_number' });
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  const overall = overallFromSteps(rows);
  const { error: updErr } = await supabase
    .from('test_executions')
    .update({ status: overall, executed_at: new Date().toISOString() })
    .eq('id', params.id);
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

  // AUTO-COMPLETE RUN
  // If this execution is still not_run, run is not done yet, skip.
  // If every execution in this run is decided (passed / failed / blocked / retest / not_applicable),
  // mark the run completed automatically.
  let autoCompleted = false;
  if (overall !== 'not_run' && exec.test_run_id) {
    const { data: allExecs, error: allExecsErr } = await supabase
      .from('test_executions')
      .select('status')
      .eq('test_run_id', exec.test_run_id);
    if (allExecsErr) return NextResponse.json({ error: 'Failed to fetch executions for auto-complete check.' }, { status: 500 });

    const allDecided =
      (allExecs ?? []).length > 0 &&
      (allExecs ?? []).every((e: { status: string }) => e.status !== 'not_run');

    if (allDecided) {
      const { data: run, error: runReadErr } = await supabase
        .from('test_runs')
        .select('id, status')
        .eq('id', exec.test_run_id)
        .maybeSingle();
      if (runReadErr) return NextResponse.json({ error: 'Failed to fetch test run for auto-complete.' }, { status: 500 });

      if (run && run.status !== 'completed') {
        const { error: runErr } = await supabase
          .from('test_runs')
          .update({ status: 'completed', completed_at: new Date().toISOString() })
          .eq('id', exec.test_run_id);
        if (runErr) return NextResponse.json({ error: 'Failed to auto-complete test run.' }, { status: 500 });
        autoCompleted = true;
      }
    }
  }

  return NextResponse.json({ ok: true, overall, autoCompleted });
}