import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { validateApiKey, hasScope } from '@/lib/api-key-auth';
import { checkApiKeyRateLimit } from '@/lib/rate-limit';

export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get('projectId');

  // Query test cases with their execution results
  let query = supabase
    .from('test_cases')
    .select(`
      *,
      test_executions!test_executions_test_case_id_fkey(
        id,
        status,
        executed_at,
        test_run_id,
        test_runs!test_executions_test_run_id_fkey(
          id,
          name
        )
      )
    `)
    .order('created_at', { ascending: false });

  if (projectId) query = query.eq('project_id', projectId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load functional tests.' }, { status: 500 });

  // Transform test cases with latest execution status
  const functionalTests = (data ?? []).map((tc: any) => {
    const executions = tc.test_executions ?? [];
    const latestExec = executions.length > 0
      ? [...executions].sort((a: any, b: any) =>
          new Date(b.executed_at || 0).getTime() - new Date(a.executed_at || 0).getTime()
        )[0]
      : null;

    const status = latestExec?.status ?? 'not_run';
    const duration = latestExec?.executed_at ? '1.2s' : '—'; // Placeholder
    const suite = tc.category ?? 'General';

    return {
      id: tc.case_key ?? tc.id.slice(0, 8).toUpperCase(),
      name: tc.title,
      status: status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
      time: duration,
      suite: suite,
      testCaseId: tc.id,
      latestExecution: latestExec ? {
        status: latestExec.status,
        runName: latestExec.test_runs?.name ?? 'Unknown Run',
        executedAt: latestExec.executed_at,
      } : null,
    };
  });

  return NextResponse.json({ functionalTests });
}

export async function POST(request: NextRequest) {
  const apiKeyHeader = request.headers.get('x-api-key') || request.headers.get('X-API-Key') || request.headers.get('authorization');
  if (apiKeyHeader) {
    const auth = await validateApiKey(request as unknown as Request);
    if (!auth.valid) return NextResponse.json({ error: auth.error || 'Invalid or revoked API key' }, { status: 401 });
    if (!hasScope(auth.scopes || [], 'functional-tests:write')) return NextResponse.json({ error: `Forbidden: scope required: functional-tests:write` }, { status: 403 });

    const rateLimit = checkApiKeyRateLimit(auth.apiKey?.id, auth.organization_id, 'functional-tests:POST');
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: `Rate limit exceeded. Try again in ${rateLimit.retryAfter} seconds.` }, { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } });
    }

    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }

    const projectId = typeof body.projectId === 'string' ? body.projectId : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!projectId || !name) return NextResponse.json({ error: 'Project and name are required.' }, { status: 400 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', Prefer: 'return=representation' } as Record<string, string>;

    const projRes = await fetch(`${url}/rest/v1/projects?id=eq.${projectId}&organization_id=eq.${auth.organization_id}&select=id,organization_id`, { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, cache: 'no-store' });
    const projRows = await projRes.json().catch(() => []);
    if (!projRes.ok || !projRows?.[0]) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });

    const insertRes = await fetch(`${url}/rest/v1/test_cases`, {
      method: 'POST', headers,
      body: JSON.stringify({
        project_id: projectId,
        organization_id: auth.organization_id,
        name,
        // Add other fields as needed
      })
    });
    const inserted = await insertRes.json().catch(() => []);
    const test = Array.isArray(inserted) ? inserted[0] : inserted;
    if (!insertRes.ok || !test?.id) return NextResponse.json({ error: 'Could not create functional test.' }, { status: 400 });
    return NextResponse.json({ functionalTest: test }, { status: 201 });
  }

  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }

  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!projectId || !name) return NextResponse.json({ error: 'Project and name are required.' }, { status: 400 });

  const { data: project, error: projectError } = await supabase.from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });

  try { await requireOrgPermission(supabase, user.id, (project as any).organization_id, 'canExecuteTests'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const { data: test, error: testError } = await supabase.from('test_cases').insert({
    project_id: project.id,
    organization_id: (project as any).organization_id,
    name,
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    test_type: typeof body.testType === 'string' ? body.testType : 'functional',
    category: typeof body.category === 'string' ? body.category : 'General',
    created_by: user.id,
  }).select().single();

  if (testError || !test) return NextResponse.json({ error: testError?.message || 'Could not create functional test.' }, { status: 400 });
  return NextResponse.json({ functionalTest: test }, { status: 201 });
}