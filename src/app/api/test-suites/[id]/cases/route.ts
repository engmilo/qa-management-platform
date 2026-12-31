import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { validateApiKey } from '@/lib/api-key-auth';
import { createServiceSupabaseClient } from '@/lib/supabase/service-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import type { SupabaseClient } from '@supabase/supabase-js';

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
  let db: SupabaseClient;
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) {
      return NextResponse.json(
        { error: auth.error || 'Invalid or revoked API key' },
        {
          status: auth.status,
          headers: auth.retryAfter > 0 ? { 'Retry-After': String(auth.retryAfter) } : undefined,
        },
      );
    }
    const scopes = auth.scopes || [];
    if (!scopes.includes('suites:read') && !scopes.includes('suites:write')) {
      return NextResponse.json({ error: 'Forbidden: scope required: suites:read' }, { status: 403 });
    }
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    db = serviceSupabase;
    const { data: suite, error: suiteError } = await db.from('test_suites').select('id').eq('id', id).eq('organization_id', auth.organization_id).single();
    if (suiteError || !suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  } else {
    const supabase = await getSupabase();
    db = supabase;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { data: linksData, error } = await db.from('test_suite_cases').select('test_case_id, test_cases(id,case_key,title,priority,test_type)').eq('test_suite_id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const links = (linksData ?? []) as TestSuiteCaseLink[];
  const cases = links.flatMap((l) => (Array.isArray(l.test_cases) ? l.test_cases : l.test_cases ? [l.test_cases] : [])).sort((a, b) => String(a.case_key ?? '').localeCompare(String(b.case_key ?? ''), undefined, { numeric: true }));
  return NextResponse.json({ testCases: cases });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let db: SupabaseClient;
  let organizationId: string | null = null;
  const body = await req.json().catch(() => ({}));
  const testCaseId = String(body.testCaseId ?? '').trim();
  if (!testCaseId) return NextResponse.json({ error: 'testCaseId is required' }, { status: 400 });
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) {
      return NextResponse.json(
        { error: auth.error || 'Invalid or revoked API key' },
        {
          status: auth.status,
          headers: auth.retryAfter > 0 ? { 'Retry-After': String(auth.retryAfter) } : undefined,
        },
      );
    }
    const scopes = auth.scopes || [];
    if (!scopes.includes('suites:write')) {
      return NextResponse.json({ error: 'Forbidden: scope required: suites:write, key has only: ' + (scopes.join(', ') || 'none') }, { status: 403 });
    }
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    db = serviceSupabase;
    organizationId = auth.organization_id;
    const { data: suite, error: suiteErr } = await db.from('test_suites').select('id').eq('id', id).eq('organization_id', auth.organization_id).maybeSingle();
    if (suiteErr) return NextResponse.json({ error: 'Could not validate suite access.' }, { status: 500 });
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  } else {
    const supabase = await getSupabase();
    db = supabase;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const { data: suite, error: suiteErr } = await db.from('test_suites').select('id, organization_id').eq('id', id).is('deleted_at', null).maybeSingle();
    if (suiteErr) return NextResponse.json({ error: 'Could not validate suite access.' }, { status: 500 });
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
    try { await requireOrgPermission(supabase, user.id, suite.organization_id, 'canEditTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  }
  let testCaseQuery = db.from('test_cases').select('id').eq('id', testCaseId);
  if (organizationId) testCaseQuery = testCaseQuery.eq('organization_id', organizationId);
  const { data: testCase, error: tcErr } = await testCaseQuery.maybeSingle();
  if (tcErr) return NextResponse.json({ error: 'Could not validate test case.' }, { status: 500 });
  if (!testCase) return NextResponse.json({ error: 'Test case not found' }, { status: 404 });
  const { data: existing, error: linkErr } = await db.from('test_suite_cases').select('test_suite_id').eq('test_suite_id', id).eq('test_case_id', testCaseId).maybeSingle();
  if (linkErr) return NextResponse.json({ error: 'Could not check existing link.' }, { status: 500 });
  if (existing) return NextResponse.json({ added: false, already: true });
  const { error } = await db.from('test_suite_cases').insert({ test_suite_id: id, test_case_id: testCaseId });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ added: true }, { status: 201 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let db: SupabaseClient;
  let organizationId: string | null = null;
  const url = new URL(req.url);
  const testCaseId = String(url.searchParams.get('testCaseId') ?? '').trim();
  if (!testCaseId) return NextResponse.json({ error: 'testCaseId is required' }, { status: 400 });
  const apiKeyHeader = getApiKeyHeader(req);
  if (apiKeyHeader) {
    const auth = await validateApiKey(req);
    if (!auth.valid) {
      return NextResponse.json(
        { error: auth.error || 'Invalid or revoked API key' },
        {
          status: auth.status,
          headers: auth.retryAfter > 0 ? { 'Retry-After': String(auth.retryAfter) } : undefined,
        },
      );
    }
    const scopes = auth.scopes || [];
    const canWrite = scopes.includes('suites:write');
    if (!canWrite) return NextResponse.json({ error: 'Forbidden: scope required: suites:write, key has only: ' + (scopes.join(', ') || 'none') }, { status: 403 });
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    db = serviceSupabase;
    organizationId = auth.organization_id;
    const { data: suite, error: suiteErr } = await db.from('test_suites').select('id').eq('id', id).eq('organization_id', auth.organization_id).maybeSingle();
    if (suiteErr) return NextResponse.json({ error: 'Could not validate suite access.' }, { status: 500 });
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  } else {
    const supabase = await getSupabase();
    db = supabase;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const { data: suite, error: suiteErr } = await db.from('test_suites').select('id, organization_id').eq('id', id).is('deleted_at', null).maybeSingle();
    if (suiteErr) return NextResponse.json({ error: 'Could not validate suite access.' }, { status: 500 });
    if (!suite) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
    try { await requireOrgPermission(supabase, user.id, suite.organization_id, 'canDeleteTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  }
  const { data: deletedRows, error } = await db.from('test_suite_cases').delete().eq('test_suite_id', id).eq('test_case_id', testCaseId).select('test_suite_id,test_case_id');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!deletedRows || deletedRows.length === 0) return NextResponse.json({ error: 'Case not found in this suite' }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
