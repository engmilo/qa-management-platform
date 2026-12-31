import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { createServiceSupabaseClient } from '@/lib/supabase/service-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { updateTestRunSchema, normalizeExecutionStatus } from '@/lib/schemas';

interface TestExecutionRow {
  id?: string;
  test_case_id?: string;
  status: string;
  [key: string]: unknown;
}

interface TestRunRow {
  id: string;
  organization_id: string;
  assigned_to?: string | null;
  [key: string]: unknown;
}

interface ProfileRow {
  full_name: string | null;
  email: string | null;
}

function stats(executions: TestExecutionRow[]) {
  const total = executions.length;
  const by = (s: string) => executions.filter((e) => e.status === s).length;
  const passed = by('passed'), failed = by('failed'), blocked = by('blocked'), retest = by('retest'), notRun = by('not_run'), na = by('not_applicable');
  const done = total - notRun;
  return { total, passed, failed, blocked, retest, notRun, notApplicable: na, completed: done, progress: total ? Math.round((done / total) * 100) : 0, passRate: total ? Math.round((passed / total) * 100) : null };
}

export async function GET(_req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  const { data: runData, error } = await supabase.from('test_runs').select('*, projects(id,name,key), test_plans(id,title)').eq('id', params.id).maybeSingle();
  const run = runData as TestRunRow | null;
  if (error || !run) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, run.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  // FIX: include case_key — was only (id,title)
  const { data: executionsData, error: execsError } = await supabase.from('test_executions').select('id,test_case_id,status,actual_result,executed_at,test_cases(id,title,case_key)').eq('test_run_id', params.id);
  if (execsError) return NextResponse.json({ error: 'Failed to fetch executions.' }, { status: 500 });
  const list = (executionsData ?? []) as TestExecutionRow[];
  let assignee_name: string | null = null, assignee_email: string | null = null;
  if (run.assigned_to) {
    const { data: profData, error: profError } = await (createServiceSupabaseClient() ?? supabase).from('profiles').select('full_name,email').eq('id', run.assigned_to).maybeSingle();
    if (profError) return NextResponse.json({ error: 'Failed to fetch assignee profile.' }, { status: 500 });
    const prof = profData as ProfileRow | null;
    if (prof) { assignee_name = prof.full_name; assignee_email = run.assigned_to === user.id ? prof.email : null; }
  }
  const runWithName = { ...run, assignee_name, assignee_email };
  return NextResponse.json({ testRun: runWithName, run: runWithName, test_run: runWithName, data: runWithName, stats: stats(list), executions: list, test_cases: list });
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const parsed = updateTestRunSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const body = parsed.data;
  const { data: runData, error } = await supabase.from('test_runs').select('id, organization_id, status').eq('id', params.id).maybeSingle();
  const run = runData as TestRunRow | null;
  if (error || !run) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, run.organization_id, 'canExecuteTests'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  // FIX: per-case result — { test_case_id / execution_id, status/result }
  if (body.test_case_id || body.execution_id) {
    const rawStatus = typeof (body.status ?? body.result) === 'string' ? String(body.status ?? body.result).toLowerCase().trim() : '';
    const execStatus = normalizeExecutionStatus(rawStatus);
    let q = supabase.from('test_executions').update({ status: execStatus, executed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('test_run_id', params.id);
    if (body.execution_id) q = q.eq('id', String(body.execution_id));
    else q = q.eq('test_case_id', String(body.test_case_id));
    const { data: updatedRows, error: updErr } = await q.select('id');
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
    if (!updatedRows || updatedRows.length === 0) return NextResponse.json({ error: 'Execution not found in this test run.' }, { status: 404 });
    const { data: execsData, error: reQueryErr } = await supabase.from('test_executions').select('id,test_case_id,status,test_cases(id,title,case_key)').eq('test_run_id', params.id);
    if (reQueryErr) return NextResponse.json({ error: 'Failed to fetch updated executions.' }, { status: 500 });
    const execs = (execsData ?? []) as TestExecutionRow[];
    return NextResponse.json({ executions: execs, stats: stats(execs) });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.configuration === 'string') patch.configuration = body.configuration.trim() || null;
  if (typeof body.assignedTo === 'string' && body.assignedTo) patch.assigned_to = body.assignedTo;
  const s = typeof body.status === 'string' ? body.status.toLowerCase().trim().replace(' ', '_') : '';
  if (s === 'completed' || s === 'complete') { patch.status = 'completed'; patch.completed_at = new Date().toISOString(); }
  if (s === 'in_progress' || s === 'inprogress') { patch.status = 'in_progress'; patch.completed_at = null; }
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { data: updated, error: updErr } = await supabase.from('test_runs').update(patch).eq('id', params.id).select().single();
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 400 });
  return NextResponse.json({ testRun: updated, run: updated, data: updated });
}

export async function DELETE(_req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  const { data: runData } = await supabase.from('test_runs').select('id, organization_id').eq('id', params.id).maybeSingle();
  const run = runData as TestRunRow | null;
  if (!run) return NextResponse.json({ error: 'Test run not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, run.organization_id, 'canCreateTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  
  // Trash: soft-delete unless ?permanent=true - same as Projects
  const { searchParams: __sp } = new URL(_req.url);
  const __permanent = __sp.get('permanent') === 'true';
  if (!__permanent) {
    const { error: __softError } = await supabase.from('test_runs').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
    if (__softError) return NextResponse.json({ error: __softError.message }, { status: 400 });
    return NextResponse.json({ deleted: true, trashed: true });
  }
const { data: __existing } = await supabase.from('test_runs').select('*').eq('id', params.id).maybeSingle();
  const { error } = await supabase.from('test_runs').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logAudit(supabase, {
    organizationId: ( __existing as any)?.organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'test_run.delete_permanent',
    entityType: 'test_run',
    entityId: params.id,
    entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',
    details: {},
  });
  return NextResponse.json({ deleted: true });
}