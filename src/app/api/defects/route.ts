import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { createDefectSchema } from '@/lib/schemas';

interface ProjectRow {
  id: string;
  organization_id: string;
  key: string;
}

export async function GET(request: NextRequest) {
  const __trash = new URL(request.url).searchParams.get('trash') === 'true';
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const projectId = request.nextUrl.searchParams.get('projectId');
  let query = supabase.from('defects').select('*').order('created_at', { ascending: false });
  if (__trash) { query = query.not('deleted_at', 'is', null); } else { query = query.is('deleted_at', null); }

  if (projectId) query = query.eq('project_id', projectId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load defects.' }, { status: 500 });
  return NextResponse.json({ defects: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const parsed = createDefectSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Project and summary are required.', details: parsed.error.issues }, { status: 400 });
  const body = parsed.data;
  const projectId = body.projectId;
  const summary = body.summary;
  const { data: project, error: projectError } = await supabase.from('projects').select('id, organization_id, key').eq('id', projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });
  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canCreateDefect'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  // Auto-generate key if caller did not supply one (execution page + new defect page can omit it)
  let defectKey = body.defectKey ?? '';
  if (!defectKey) {
    const prefix = `${projectRow.key ?? 'BUG'}-`;
    const { count } = await supabase.from('defects').select('id', { count: 'exact', head: true }).eq('project_id', projectId);
    let n = (count ?? 0) + 1;
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = `${prefix}${n}`;
      const { data: existing } = await supabase.from('defects').select('id').eq('project_id', projectId).eq('defect_key', candidate).maybeSingle();
      if (!existing) { defectKey = candidate; break; }
      n++;
    }
    if (!defectKey) defectKey = `${prefix}${Date.now().toString().slice(-6)}`;
  }
  const severity = body.severity;
  const priority = body.priority;
  // Validate linked execution / case belong to this project
  let testCaseId: string | null = null;
  let testExecutionId: string | null = null;
  if (body.testCaseId) {
    const { data: tc } = await supabase.from('test_cases').select('id').eq('id', body.testCaseId).eq('project_id', projectId).eq('organization_id', projectRow.organization_id).is('deleted_at', null).maybeSingle();
    if (!tc) return NextResponse.json({ error: 'Linked test case must belong to this project.' }, { status: 400 });
    testCaseId = tc.id;
  }
  if (body.testExecutionId) {
    const { data: ex } = await supabase.from('test_executions').select('id, test_case_id, test_runs!inner(project_id)').eq('id', body.testExecutionId).maybeSingle();
    const runRaw = (ex as any)?.test_runs;
    const run = Array.isArray(runRaw) ? runRaw[0] : runRaw;
    if (!ex || run?.project_id !== projectId) return NextResponse.json({ error: 'Linked execution must belong to this project.' }, { status: 400 });
    if (testCaseId && ex.test_case_id !== testCaseId) return NextResponse.json({ error: 'Linked execution does not match the linked test case.' }, { status: 400 });
    testExecutionId = ex.id;
    if (!testCaseId) testCaseId = ex.test_case_id;
  }
  let assignedTo: string | null = null;
  if (body.assignedTo) {
    const { data: m } = await supabase.from('organization_members').select('user_id').eq('organization_id', projectRow.organization_id).eq('user_id', body.assignedTo).maybeSingle();
    if (!m) return NextResponse.json({ error: 'Assignee must be a member of this organization.' }, { status: 400 });
    assignedTo = body.assignedTo;
  }
  const { data: defect, error } = await supabase.from('defects').insert({
    project_id: projectRow.id,
    organization_id: projectRow.organization_id,
    defect_key: defectKey,
    summary,
    description: body.description?.trim() || null,
    severity,
    priority,
    status: 'new',
    environment: body.environment?.trim() || null,
    steps_to_reproduce: body.stepsToReproduce?.trim() || null,
    expected_result: body.expectedResult?.trim() || null,
    actual_result: body.actualResult?.trim() || null,
    reporter_id: user.id,
    assigned_to: assignedTo,
    test_case_id: testCaseId,
    test_execution_id: testExecutionId,
  }).select().single();
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'That defect key is already used in this project.' : error.message }, { status: error.code === '23505' ? 409 : 400 });
  await logAudit(supabase, { organizationId: projectRow.organization_id, userId: user.id, userEmail: user.email, action: 'defect.create', entityType: 'defect', entityId: defect.id, entityName: defect.summary, details: { project_id: projectRow.id, defect_key: defectKey, test_case_id: testCaseId } });
  return NextResponse.json({ defect }, { status: 201 });
}

