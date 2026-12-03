import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { addTestSuiteCaseSchema } from '@/lib/schemas';

interface TestCaseRow {
  id: string;
  case_key?: string;
  title?: string;
  priority?: string;
  test_type?: string;
  [key: string]: unknown;
}

interface TestSuiteCaseLink {
  test_case_id: string;
  test_cases: TestCaseRow | TestCaseRow[] | null;
}

interface TestSuiteRow {
  id: string;
  organization_id: string;
  project_id?: string;
}

// GET /api/test-suites/[id]/cases — list cases in suite from test_suite_cases (single source of truth)
// POST /api/test-suites/[id]/cases { testCaseId } — add one case (idempotent)
// DELETE /api/test-suites/[id]/cases?testCaseId=xxx — remove one case
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: linksData } = await supabase.from('test_suite_cases').select('test_case_id, test_cases(id,case_key,title,priority,test_type)').eq('test_suite_id', params.id);
  const links = (linksData ?? []) as TestSuiteCaseLink[];
  const cases = links.map((l) => l.test_cases).filter(Boolean);
  return NextResponse.json({ cases });
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const parsed = addTestSuiteCaseSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  const body = parsed.data;
  const testCaseId = body.testCaseId ?? body.test_case_id ?? body.caseId ?? '';
  if (!UUID_RE.test(testCaseId)) return NextResponse.json({ error: 'Select a test case.' }, { status: 400 });
  const { data: sData } = await supabase.from('test_suites').select('id, organization_id, project_id').eq('id', params.id).maybeSingle();
  const s = sData as TestSuiteRow | null;
  if (!s) return NextResponse.json({ error: 'Suite not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, s.organization_id, 'canEditTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: tc } = await supabase.from('test_cases').select('id').eq('id', testCaseId).eq('project_id', s.project_id).maybeSingle();
  if (!tc) return NextResponse.json({ error: 'Choose a test case from the same project as this suite.' }, { status: 400 });
  const { error } = await supabase.from('test_suite_cases').insert({ test_suite_id: params.id, test_case_id: testCaseId });
  const pgError = error as { code?: string; message: string } | null;
  if (error && pgError?.code !== '23505') return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ added: true });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const testCaseId = request.nextUrl.searchParams.get('testCaseId') ?? request.nextUrl.searchParams.get('test_case_id') ?? '';
  if (!testCaseId) return NextResponse.json({ error: 'Missing testCaseId.' }, { status: 400 });
  const { data: sData } = await supabase.from('test_suites').select('id, organization_id').eq('id', params.id).maybeSingle();
  const s = sData as TestSuiteRow | null;
  if (!s) return NextResponse.json({ error: 'Suite not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, s.organization_id, 'canEditTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { error } = await supabase.from('test_suite_cases').delete().eq('test_suite_id', params.id).eq('test_case_id', testCaseId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ removed: true });
}