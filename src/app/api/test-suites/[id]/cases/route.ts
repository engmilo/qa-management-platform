import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { validateApiKey } from '@/lib/api-key-auth';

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

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
      },
    },
  });
}

function getApiKeyHeader(req: Request) {
  return req.headers.get('x-api-key') || req.headers.get('X-API-Key') || req.headers.get('authorization');
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabase();
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) return NextResponse.json({ error: auth.error || 'Invalid or revoked API key' }, { status: 401 });
    const scopes = auth.scopes || [];
    if (!scopes.includes('suites:read') && !scopes.includes('suites:write') && !scopes.includes('*')) {
      return NextResponse.json({ error: 'Forbidden: scope required: suites:read' }, { status: 403 });
    }
    const { data: suite, error: suiteError } = await supabase.from('test_suites').select('id').eq('id', id).eq('organization_id', auth.organization_id).single();
    if (suiteError || !suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { data: linksData, error } = await supabase.from('test_suite_cases').select('test_case_id, test_cases(id,case_key,title,priority,test_type)').eq('test_suite_id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const links = (linksData ?? []) as TestSuiteCaseLink[];
  const cases = links.flatMap((l) => (Array.isArray(l.test_cases) ? l.test_cases : l.test_cases ? [l.test_cases] : [])).sort((a, b) => String(a.case_key ?? '').localeCompare(String(b.case_key ?? ''), undefined, { numeric: true }));
  return NextResponse.json({ cases, testCases: cases, test_cases: cases });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabase();
  const body = await req.json().catch(() => ({}));
  const testCaseId = String(body.testCaseId ?? body.test_case_id ?? body.caseId ?? body.testCase_id ?? body.id ?? '').trim();
  if (!testCaseId) return NextResponse.json({ error: 'testCaseId is required' }, { status: 400 });
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) return NextResponse.json({ error: auth.error || 'Invalid or revoked API key' }, { status: 401 });
    const scopes = auth.scopes || [];
    if (!scopes.includes('suites:write') && !scopes.includes('*')) {
      return NextResponse.json({ error: 'Forbidden: scope required: suites:write, key has only: ' + (scopes.join(', ') || 'none') }, { status: 403 });
    }
    const { data: suite } = await supabase.from('test_suites').select('id').eq('id', id).eq('organization_id', auth.organization_id).single();
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const { data: suite } = await supabase.from('test_suites').select('id').eq('id', id).single();
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  }
  const { data: testCase } = await supabase.from('test_cases').select('id').eq('id', testCaseId).single();
  if (!testCase) return NextResponse.json({ error: 'Test case not found' }, { status: 404 });
  const { data: existing } = await supabase.from('test_suite_cases').select('test_suite_id').eq('test_suite_id', id).eq('test_case_id', testCaseId).maybeSingle();
  if (existing) return NextResponse.json({ added: false, already: true });
  const { error } = await supabase.from('test_suite_cases').insert({ test_suite_id: id, test_case_id: testCaseId });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ added: true }, { status: 201 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabase();
  const url = new URL(req.url);
  const testCaseId = String(url.searchParams.get('testCaseId') ?? url.searchParams.get('test_case_id') ?? url.searchParams.get('caseId') ?? '').trim();
  if (!testCaseId) return NextResponse.json({ error: 'testCaseId is required' }, { status: 400 });
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) return NextResponse.json({ error: auth.error || 'Invalid or revoked API key' }, { status: 401 });
    const scopes = auth.scopes || [];
    const canWrite = scopes.includes('suites:write') || scopes.includes('suites:delete') || scopes.includes('*');
    if (!canWrite) return NextResponse.json({ error: 'Forbidden: scope required: suites:write, key has only: ' + (scopes.join(', ') || 'none') }, { status: 403 });
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { error } = await supabase.from('test_suite_cases').delete().eq('test_suite_id', id).eq('test_case_id', testCaseId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
