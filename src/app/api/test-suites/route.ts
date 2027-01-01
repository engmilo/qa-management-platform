import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

// GET /api/test-suites?projectId= & testPlanId=
export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const projectId = request.nextUrl.searchParams.get('projectId');
  const testPlanId = request.nextUrl.searchParams.get('testPlanId');
  const trashOnly = request.nextUrl.searchParams.get('trash') === 'true';
  const includeDeleted = request.nextUrl.searchParams.get('include_deleted') === 'true';
  let q = supabase.from('test_suites').select('*, test_suite_cases(test_case_id)').order('sort_order');
  if (projectId) q = q.eq('project_id', projectId);
  if (testPlanId) q = q.eq('test_plan_id', testPlanId);
  if (trashOnly) q = q.not('deleted_at', 'is', null);
  else if (!includeDeleted) q = q.is('deleted_at', null);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: 'Could not load suites.' }, { status: 500 });
  // Note: nested select errors are included in the main error; if test_suite_cases fails, error is returned
  return NextResponse.json({ testSuites: (data ?? []).map((s: { test_suite_cases?: Array<unknown> }) => ({ ...s, caseCount: s.test_suite_cases?.length ?? 0 })) });
}
export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!projectId || !name) return NextResponse.json({ error: 'Project and suite name are required.' }, { status: 400 });
  const { data: project } = await supabase.from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (!project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });
  const projectRow = project as { id: string; organization_id: string };
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canCreateTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  let testPlanId: string | null = null;
  const rawTestPlanId = typeof body.testPlanId === 'string' ? body.testPlanId : '';
  if (rawTestPlanId) {
    const { data: plan } = await supabase.from('test_plans').select('id').eq('id', rawTestPlanId).eq('project_id', projectRow.id).maybeSingle();
    if (!plan) return NextResponse.json({ error: 'Select a test plan from this project.' }, { status: 400 });
    testPlanId = plan.id;
  }
  const { data: suite, error } = await supabase.from('test_suites').insert({ project_id: projectRow.id, organization_id: projectRow.organization_id, test_plan_id: testPlanId, name, description: typeof body.description === 'string' ? body.description.trim() || null : null }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logAudit(supabase, { organizationId: projectRow.organization_id, userId: user.id, userEmail: user.email, action: 'test_suite.create', entityType: 'test_suite', entityId: suite.id, entityName: suite.name, details: { project_id: projectRow.id, test_plan_id: testPlanId } });
  return NextResponse.json({ testSuite: suite }, { status: 201 });
}