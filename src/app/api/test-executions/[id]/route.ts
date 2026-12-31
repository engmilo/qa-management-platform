import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

type StepStatus = 'passed' | 'failed' | 'blocked' | 'retest' | 'not_run' | 'untested';

function deriveOverall(steps: { status: string }[]): StepStatus | null {
  if (!steps.length) return null;
  const norm = (s: string) => (s === 'untested' ? 'not_run' : s);
  const statuses = steps.map((s) => norm(s.status));
  if (statuses.every((s) => s === 'not_run')) return 'not_run';
  if (statuses.some((s) => s === 'failed')) return 'failed';
  if (statuses.every((s) => s === 'passed')) return 'passed';
  if (statuses.some((s) => s === 'blocked')) return 'blocked';
  if (statuses.some((s) => s === 'retest')) return 'retest';
  return 'retest';
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const __segments = new URL(request.url).pathname.split('/').filter(Boolean);
  const __execId = __segments[__segments.length - 1];
  const { data: __exec, error: __execError } = await supabase.from('test_executions').select('id, test_runs(organization_id)').eq('id', __execId).maybeSingle();
  if (__execError) return NextResponse.json({ error: 'Failed to fetch execution for authorization.' }, { status: 500 });
  const __runRaw = (__exec as any)?.test_runs;
  const __run = Array.isArray(__runRaw) ? __runRaw[0] : __runRaw;
  if (!__exec || !__run?.organization_id) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });
  const { data: __membership, error: __membershipError } = await supabase.from('organization_members').select('role').eq('organization_id', __run.organization_id).eq('user_id', user.id).maybeSingle();
  if (__membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!__membership || __membership.role === 'viewer') return NextResponse.json({ error: 'Read-only access.' }, { status: 403 });

  const executionId = params.id;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const { data: execution, error: execError } = await supabase
    .from('test_executions')
    .select('id, test_case_id, status')
    .eq('id', executionId)
    .maybeSingle();
  if (execError || !execution) return NextResponse.json({ error: 'Execution not found.' }, { status: 404 });

  const { data: templateSteps, error: templateStepsError } = await supabase
    .from('test_case_steps')
    .select('step_number')
    .eq('test_case_id', execution.test_case_id);
  if (templateStepsError) return NextResponse.json({ error: 'Failed to fetch test case steps.' }, { status: 500 });
  const hasSteps = (templateSteps?.length ?? 0) > 0;

  let finalStatus: string = typeof body.status === 'string' ? body.status : execution.status;
  let statusWasOverridden = false;

  if (hasSteps) {
    const { data: stepRows, error: stepRowsError } = await supabase
      .from('test_execution_steps')
      .select('step_number, status')
      .eq('test_execution_id', executionId)
      .order('step_number', { ascending: true });
    if (stepRowsError) return NextResponse.json({ error: 'Failed to fetch execution steps.' }, { status: 500 });
    const byNumber = new Map<number, string>();
    (stepRows ?? []).forEach((r) => byNumber.set(r.step_number, r.status));
    const allStatuses = (templateSteps ?? []).map((t) => ({ status: byNumber.get(t.step_number) ?? 'not_run' }));
    const derived = deriveOverall(allStatuses);
    if (derived) {
      if (derived !== finalStatus) statusWasOverridden = true;
      finalStatus = derived;
    }
  }

  const patch: Record<string, unknown> = { status: finalStatus };
  if (typeof body.actual_result !== 'undefined') patch.actual_result = body.actual_result;
  else if (typeof (body as { actualResult?: unknown }).actualResult !== 'undefined') patch.actual_result = (body as { actualResult: unknown }).actualResult;
  if (typeof body.comments !== 'undefined') patch.comments = body.comments;
  patch.executed_at = finalStatus === 'not_run' ? null : new Date().toISOString();

  const { data: updated, error: updateError } = await supabase
    .from('test_executions')
    .update(patch)
    .eq('id', executionId)
    .select()
    .single();
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });

  return NextResponse.json({
    execution: updated,
    derivedStatus: finalStatus,
    statusWasOverridden,
    note: statusWasOverridden ? 'Manual status ignored — case has steps, so status is derived from steps.' : undefined,
  });
}