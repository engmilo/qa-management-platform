import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';

const SEVERITIES = ['trivial', 'minor', 'major', 'critical', 'blocker'] as const;
const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
const STATUSES = ['new', 'open', 'in_progress', 'fixed', 'ready_for_retest', 'reopened', 'closed', 'rejected'] as const;

interface DefectRow {
  id: string;
  organization_id: string;
  project_id: string;
  key?: string;
  summary?: string;
  description?: string;
  severity?: string;
  priority?: string;
  status?: string;
  environment?: string;
  steps_to_reproduce?: string;
  expected_result?: string;
  actual_result?: string;
  assigned_to?: string;
  test_case_id?: string;
  test_execution_id?: string;
}

export async function GET(_req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  const { data: d, error: queryError } = await supabase.from('defects').select('*, projects(name,key), test_cases(case_key,title), test_executions(id,status)').eq('id', params.id).maybeSingle();
  if (queryError || !d) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  const defectRow = d as DefectRow;
  try { await requireOrgPermission(supabase, user.id, defectRow.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  return NextResponse.json({ defect: d });
}

export async function PATCH(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  void authError;
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: d } = await supabase.from('defects').select('id, organization_id, project_id, test_case_id, test_execution_id').eq('id', params.id).maybeSingle();
  if (!d) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  const defectRow = d as DefectRow;
  try { await requireOrgPermission(supabase, user.id, defectRow.organization_id, 'canEditDefect'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const patch: Record<string, unknown> = {};
  if (typeof body.summary === 'string' && body.summary.trim()) patch.summary = body.summary.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.severity === 'string' && SEVERITIES.includes(body.severity as typeof SEVERITIES[number])) patch.severity = body.severity;
  if (typeof body.priority === 'string' && PRIORITIES.includes(body.priority as typeof PRIORITIES[number])) patch.priority = body.priority;
  if (typeof body.status === 'string' && STATUSES.includes(body.status as typeof STATUSES[number])) patch.status = body.status;
  if (typeof body.environment === 'string') patch.environment = body.environment.trim() || null;
  if (typeof body.stepsToReproduce === 'string') patch.steps_to_reproduce = body.stepsToReproduce.trim() || null;
  if (typeof body.expectedResult === 'string') patch.expected_result = body.expectedResult.trim() || null;
  if (typeof body.actualResult === 'string') patch.actual_result = body.actualResult.trim() || null;
  if (typeof body.assignedTo === 'string') patch.assigned_to = body.assignedTo || null;
  if (typeof body.testCaseId === 'string') patch.test_case_id = body.testCaseId || null;
  if (typeof body.testExecutionId === 'string') patch.test_execution_id = body.testExecutionId || null;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  // assigned user must be org member
  if (patch.assigned_to) {
    const { data: m } = await supabase.from('organization_members').select('user_id').eq('organization_id', defectRow.organization_id).eq('user_id', patch.assigned_to as string).maybeSingle();
    if (!m) return NextResponse.json({ error: 'Assignee must be a member of this organization.' }, { status: 400 });
  }
  const effectiveTestCaseId = Object.prototype.hasOwnProperty.call(patch, 'test_case_id') ? patch.test_case_id : (defectRow.test_case_id ?? null);
  const effectiveTestExecutionId = Object.prototype.hasOwnProperty.call(patch, 'test_execution_id') ? patch.test_execution_id : (defectRow.test_execution_id ?? null);
  if (effectiveTestCaseId) {
    if (typeof effectiveTestCaseId !== 'string' || !UUID_RE.test(effectiveTestCaseId)) return NextResponse.json({ error: 'Linked test case is invalid.' }, { status: 400 });
    const { data: tc } = await supabase.from('test_cases').select('id').eq('id', effectiveTestCaseId).eq('organization_id', defectRow.organization_id).eq('project_id', defectRow.project_id).is('deleted_at', null).maybeSingle();
    if (!tc) return NextResponse.json({ error: 'Linked test case must belong to this project.' }, { status: 400 });
  }
  if (effectiveTestExecutionId) {
    if (typeof effectiveTestExecutionId !== 'string' || !UUID_RE.test(effectiveTestExecutionId)) return NextResponse.json({ error: 'Linked execution is invalid.' }, { status: 400 });
    const { data: ex } = await supabase.from('test_executions').select('id, test_case_id, test_runs!inner(project_id)').eq('id', effectiveTestExecutionId).maybeSingle();
    const runRaw = (ex as any)?.test_runs;
    const run = Array.isArray(runRaw) ? runRaw[0] : runRaw;
    if (!ex || run?.project_id !== defectRow.project_id) return NextResponse.json({ error: 'Linked execution must belong to this project.' }, { status: 400 });
    if (effectiveTestCaseId && ex.test_case_id !== effectiveTestCaseId) return NextResponse.json({ error: 'Linked execution does not match the linked test case.' }, { status: 400 });
  }
  const { data: updated, error: updateError } = await supabase.from('defects').update(patch).eq('id', params.id).select('*, projects(name,key), test_cases(case_key,title), test_executions(id,status)').single();
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });
  return NextResponse.json({ defect: updated });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  void authError;
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  const { data: d } = await supabase.from('defects').select('id, organization_id').eq('id', params.id).maybeSingle();
  if (!d) return NextResponse.json({ error: 'Defect not found.' }, { status: 404 });
  const defectRow = d as DefectRow;
  try { await requireOrgPermission(supabase, user.id, defectRow.organization_id, 'canDeleteDefect'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  
  // Trash: soft-delete unless ?permanent=true - same as Projects
  const { searchParams: __sp } = new URL(req.url);
  const __permanent = __sp.get('permanent') === 'true';
  if (!__permanent) {
    const { error: __softError } = await supabase.from('defects').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
    if (__softError) return NextResponse.json({ error: __softError.message }, { status: 400 });
    return NextResponse.json({ deleted: true, trashed: true });
  }
  const { data: __existing } = await supabase.from('defects').select('*').eq('id', params.id).maybeSingle();
const { error: deleteError } = await supabase.from('defects').delete().eq('id', params.id);
  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: (__existing as any)?.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'defect.delete_permanent',
      entityType: 'defect',
      entityId: params.id,
      entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ deleted: true });
}

