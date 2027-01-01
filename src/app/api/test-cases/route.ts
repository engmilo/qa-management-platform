import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface StepInput {
  action: string;
  expected_result: string;
}

export async function GET(request: NextRequest) {
  const __trash = new URL(request.url).searchParams.get('trash') === 'true';
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get('projectId');
  const search = (request.nextUrl.searchParams.get('search') || '').trim();
  const statusFilter = request.nextUrl.searchParams.get('status') || '';
  const priorityFilter = request.nextUrl.searchParams.get('priority') || '';
  const typeFilter = request.nextUrl.searchParams.get('type') || request.nextUrl.searchParams.get('testType') || '';
  const pageParam = request.nextUrl.searchParams.get('page');
  const limitParam = request.nextUrl.searchParams.get('limit');
  const isPaginated = pageParam !== null || limitParam !== null;
  const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(limitParam || '50', 10) || 50));
  let query = supabase.from('test_cases').select('*', { count: 'exact' }).order('case_key', { ascending: true });
  if (__trash) { query = query.not('deleted_at', 'is', null); } else { query = query.is('deleted_at', null); }
  if (projectId) query = query.eq('project_id', projectId);
  if (statusFilter) query = query.eq('status', statusFilter);
  if (priorityFilter) query = query.eq('priority', priorityFilter);
  if (typeFilter) query = query.eq('test_type', typeFilter);
  if (search) query = query.or(`case_key.ilike.%${search}%,title.ilike.%${search}%`);
  if (isPaginated) {
    const from = (page - 1) * limit;
    const { data, count, error } = await query.range(from, from + limit - 1);
    if (error) return NextResponse.json({ error: 'Could not load test cases.' }, { status: 500 });
    const total = count ?? 0;
    return NextResponse.json({ testCases: data ?? [], total, page, limit, totalPages: Math.ceil(total / limit) });
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load test cases.' }, { status: 500 });
  return NextResponse.json({ testCases: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const projectId = typeof body.projectId === 'string' ? body.projectId : typeof body.project_id === 'string' ? body.project_id : '';
  const caseKey = typeof body.caseKey === 'string' ? body.caseKey.trim().toUpperCase() : typeof body.case_key === 'string' ? body.case_key.trim().toUpperCase() : typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const rawRequirementIds = Array.isArray(body.requirementIds) ? body.requirementIds : Array.isArray(body.requirement_ids) ? body.requirement_ids : [];
  const testType = typeof body.testType === 'string' ? body.testType : typeof body.type === 'string' ? body.type : 'functional';
  const status = typeof body.status === 'string' ? body.status : 'draft';
  const stepsInput = Array.isArray(body.steps) ? body.steps : [] as StepInput[];
  const requirementIds = [...new Set(rawRequirementIds.filter((id): id is string => typeof id === 'string'))];
  if (!projectId || !caseKey || !title) {
    return NextResponse.json({ error: 'Project, test case key, and title are required.' }, { status: 400 });
  }
  if (rawRequirementIds.some((id) => typeof id !== 'string') || requirementIds.some((id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))) {
    return NextResponse.json({ error: 'One or more linked requirements are invalid.' }, { status: 400 });
  }

  const { data: project, error: projectError } = await supabase
    .from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError) return NextResponse.json({ error: 'Could not load project.' }, { status: 500 });
  if (!project) return NextResponse.json({ error: 'Project not found or access denied.' }, { status: 404 });
  const { data: __membership, error: membershipError } = await supabase.from('organization_members').select('role').eq('organization_id', project.organization_id).eq('user_id', user.id).maybeSingle();
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!__membership || __membership.role === 'viewer') return NextResponse.json({ error: 'Read-only access.' }, { status: 403 });

  if (requirementIds.length) {
    const { data: requirements, error: requirementsError } = await supabase
      .from('requirements')
      .select('id')
      .eq('project_id', project.id)
      .in('id', requirementIds);
    if (requirementsError) return NextResponse.json({ error: 'Could not validate requirements.' }, { status: 500 });
    if (requirements?.length !== requirementIds.length) {
      return NextResponse.json({ error: 'Choose requirements from the selected project.' }, { status: 400 });
    }
  }

  const { data: testCase, error } = await supabase.from('test_cases').insert({
    project_id: project.id,
    organization_id: project.organization_id,
    case_key: caseKey,
    title,
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    preconditions: typeof body.preconditions === 'string' ? body.preconditions.trim() || null : null,
    priority: typeof body.priority === 'string' ? body.priority : 'medium',
    test_type: testType,
    status,
    category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'General',
    automation_status: typeof body.automationStatus === 'string' ? body.automationStatus : 'manual',
    author_id: user.id,
  }).select().single();

  if (error) {
    return NextResponse.json(
      { error: error.code === '23505' ? 'That test case key is already used in this project.' : error.message },
      { status: error.code === '23505' ? 409 : 400 }
    );
  }

  if (requirementIds.length) {
    const { error: linkError } = await supabase.from('test_case_requirements').insert(
      requirementIds.map((requirementId) => ({ test_case_id: testCase.id, requirement_id: requirementId }))
    );
    if (linkError) {
      const { error: rollbackErr } = await supabase.from('test_cases').delete().eq('id', testCase.id);
      if (rollbackErr) console.error('Failed to roll back test case after requirement link failure:', rollbackErr.message);
      return NextResponse.json({ error: 'Could not link the selected requirements to this test case.' }, { status: 400 });
    }
  }

  if (stepsInput.length) {
    const stepRows = stepsInput.map((s: StepInput, i: number) => ({ test_case_id: testCase.id, step_number: i + 1, action: s.action ?? '', expected_result: s.expected_result ?? '' }));
    const { error: stepsError } = await supabase.from('test_case_steps').insert(stepRows);
    if (stepsError) {
      console.error('Could not save test case steps:', stepsError.message);
      if (requirementIds.length) {
        const { error: rollbackLinksErr } = await supabase.from('test_case_requirements').delete().eq('test_case_id', testCase.id);
        if (rollbackLinksErr) console.error('Failed to roll back requirement links after steps failure:', rollbackLinksErr.message);
      }
      const { error: rollbackCaseErr } = await supabase.from('test_cases').delete().eq('id', testCase.id);
      if (rollbackCaseErr) console.error('Failed to roll back test case after steps failure:', rollbackCaseErr.message);
      return NextResponse.json({ error: 'Could not save test case steps.' }, { status: 500 });
    }
  }

  await logAudit(supabase, { organizationId: project.organization_id, userId: user.id, userEmail: user.email, action: 'test_case.create', entityType: 'test_case', entityId: testCase.id, entityName: testCase.title, details: { project_id: project.id, case_key: caseKey } });
  return NextResponse.json({ testCase }, { status: 201 });
}
