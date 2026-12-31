import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';

export async function GET(request: NextRequest) {
  const __trash = new URL(request.url).searchParams.get('trash') === 'true';
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const projectId = request.nextUrl.searchParams.get('projectId');
  let query = supabase.from('test_runs').select('*, projects(id,name,key)').order('started_at', { ascending: false });
  if (__trash) { query = query.not('deleted_at', 'is', null); } else { query = query.is('deleted_at', null); }

  if (projectId) query = query.eq('project_id', projectId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load test runs.' }, { status: 500 });
  return NextResponse.json({ testRuns: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  void authError;
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!projectId || !name) return NextResponse.json({ error: 'Project and test run name are required.' }, { status: 400 });
  const { data: project, error: projectError } = await supabase.from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });
  const projectRow = project as { id: string; organization_id: string };
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canExecuteTests'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  let testPlanId: string | null = null;
  if (typeof body.testPlanId === 'string' && body.testPlanId) {
    const { data: plan } = await supabase.from('test_plans').select('id').eq('id', body.testPlanId).eq('project_id', projectRow.id).maybeSingle();
    if (!plan) return NextResponse.json({ error: 'Select a test plan from this project.' }, { status: 400 });
    testPlanId = plan.id;
  }
  // Assignee must be a member of the org
  let assignedTo = user.id;
  if (typeof body.assignedTo === 'string' && body.assignedTo && UUID_RE.test(body.assignedTo)) {
    const { data: m } = await supabase.from('organization_members').select('user_id').eq('organization_id', projectRow.organization_id).eq('user_id', body.assignedTo).maybeSingle();
    if (m) assignedTo = body.assignedTo;
  }
  const { data: run, error: runError } = await supabase.from('test_runs').insert({
    project_id: projectRow.id, organization_id: projectRow.organization_id, name,
    test_plan_id: testPlanId, assigned_to: assignedTo, status: 'in_progress',
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    configuration: typeof body.configuration === 'string' ? body.configuration.trim() || null : null,
  }).select().single();
  if (runError || !run) return NextResponse.json({ error: runError?.message || 'Could not create the test run.' }, { status: 400 });

  // Resolve cases: UNION of explicit caseIds + suiteIds, deduplicated
  let caseIds: string[] = [];
  const rawCaseIds = Array.isArray(body.caseIds) ? body.caseIds.filter((x): x is string => typeof x === 'string') : [];
  const rawSuiteIds = Array.isArray(body.suiteIds) ? body.suiteIds.filter((x): x is string => typeof x === 'string') : [];
  if (rawCaseIds.length) {
    const { data: cases, error: casesError } = await supabase.from('test_cases').select('id').eq('project_id', projectRow.id).in('id', rawCaseIds);
    if (casesError) {
      const { error: rollbackErr } = await supabase.from('test_runs').delete().eq('id', run.id);
      if (rollbackErr) console.error('Failed to roll back test run after case resolution failure:', rollbackErr.message);
      return NextResponse.json({ error: 'Could not resolve test cases.' }, { status: 500 });
    }
    caseIds.push(...(cases ?? []).map((c: { id: string }) => c.id));
  }
  if (rawSuiteIds.length) {
    const { data: links, error: linksError } = await supabase.from('test_suite_cases').select('test_case_id').in('test_suite_id', rawSuiteIds);
    if (linksError) {
      const { error: rollbackErr } = await supabase.from('test_runs').delete().eq('id', run.id);
      if (rollbackErr) console.error('Failed to roll back test run after suite resolution failure:', rollbackErr.message);
      return NextResponse.json({ error: 'Could not resolve test suites.' }, { status: 500 });
    }
    const suiteCaseIds = [...new Set((links ?? []).map((l: { test_case_id: string }) => l.test_case_id))];
    if (suiteCaseIds.length) {
      const { data: cases, error: casesError } = await supabase.from('test_cases').select('id').eq('project_id', projectRow.id).in('id', suiteCaseIds);
      if (casesError) {
        const { error: rollbackErr } = await supabase.from('test_runs').delete().eq('id', run.id);
        if (rollbackErr) console.error('Failed to roll back test run after suite case resolution failure:', rollbackErr.message);
        return NextResponse.json({ error: 'Could not resolve test cases from suites.' }, { status: 500 });
      }
      caseIds.push(...(cases ?? []).map((c: { id: string }) => c.id));
    }
  }
  caseIds = [...new Set(caseIds)];
  if (!caseIds.length) {
    // Keep the empty run — UI shows "No cases" and user can add cases later via re-create. Do not fail.
    await logAudit(supabase, { organizationId: projectRow.organization_id, userId: user.id, userEmail: user.email, action: 'test_run.create', entityType: 'test_run', entityId: run.id, entityName: run.name, details: { project_id: projectRow.id, test_plan_id: testPlanId, case_count: 0 } });
    return NextResponse.json({ testRun: run, testCaseCount: 0 }, { status: 201 });
  }
  const { error: executionError } = await supabase.from('test_executions').insert(caseIds.map((id) => ({ test_run_id: run.id, test_case_id: id, organization_id: projectRow.organization_id, tester_id: assignedTo, status: 'not_run' as const })));
  if (executionError) {
    const { error: rollbackErr } = await supabase.from('test_runs').delete().eq('id', run.id);
    if (rollbackErr) console.error('Failed to roll back test run after execution insert failure:', rollbackErr.message);
    return NextResponse.json({ error: 'Could not initialize test executions for this run.' }, { status: 500 });
  }
  await logAudit(supabase, { organizationId: projectRow.organization_id, userId: user.id, userEmail: user.email, action: 'test_run.create', entityType: 'test_run', entityId: run.id, entityName: run.name, details: { project_id: projectRow.id, test_plan_id: testPlanId, case_count: caseIds.length } });
  return NextResponse.json({ testRun: run, testCaseCount: caseIds.length }, { status: 201 });
}