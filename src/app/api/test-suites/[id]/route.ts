// src/app/api/test-suites/[id]/route.ts — FIXED
// GET returns suite + cases from test_suite_cases (single source of truth)
// PATCH + PUT both work (frontend previously sent PUT, API only had PATCH -> 405 Save failed)
// DELETE keeps TC-PROD-010 scope check for API keys
import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { validateApiKey } from '@/lib/api-key-auth';
import { logAudit } from '@/lib/audit-log';
import { createServiceSupabaseClient } from '@/lib/supabase/service-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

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

async function updateSuite(req: Request, id: string) {
  const body = await req.json().catch(() => ({}));
  const apiKeyHeader = req.headers.get('x-api-key') || req.headers.get('X-API-Key') || req.headers.get('authorization');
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
      return NextResponse.json({ error: `Forbidden: scope required: suites:write, key has only: ${scopes.join(', ') || 'none'}` }, { status: 403 });
    }
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.name === 'string') patch.name = body.name;
    if (typeof body.description === 'string' || body.description === null) patch.description = body.description;
    if ('testPlanId' in body) patch.test_plan_id = typeof body.testPlanId === 'string' && body.testPlanId ? body.testPlanId : null;
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    if (patch.test_plan_id) {
      const { data: plan, error: planError } = await serviceSupabase
        .from('test_plans')
        .select('id')
        .eq('id', patch.test_plan_id as string)
        .eq('organization_id', auth.organization_id)
        .maybeSingle();
      if (planError) return NextResponse.json({ error: 'Could not validate target test plan.' }, { status: 500 });
      if (!plan) return NextResponse.json({ error: 'Select a test plan from this organization.' }, { status: 400 });
    }
    const { data, error } = await serviceSupabase.from('test_suites').update(patch).eq('id', id).eq('organization_id', auth.organization_id).is('deleted_at', null).select('id').maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
    const { data: fullData, error: fetchError } = await serviceSupabase.from('test_suites').select('*').eq('id', id).eq('organization_id', auth.organization_id).is('deleted_at', null).single();
    if (fetchError) return NextResponse.json({ error: 'Suite not found after update' }, { status: 404 });
    return NextResponse.json({ testSuite: fullData });
  }
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  // Fetch suite to get organization_id for permission check
  const { data: suiteRow, error: suiteError } = await supabase.from('test_suites').select('organization_id').eq('id', id).is('deleted_at', null).maybeSingle();
  if (suiteError) return NextResponse.json({ error: 'Could not validate suite access.' }, { status: 500 });
  if (!suiteRow) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, suiteRow.organization_id, 'canEditTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.name === 'string') patch.name = body.name;
  if (typeof body.description === 'string' || body.description === null) patch.description = body.description;
  if ('testPlanId' in body) patch.test_plan_id = typeof body.testPlanId === 'string' && body.testPlanId ? body.testPlanId : null;
  if (patch.test_plan_id) {
    const { data: plan, error: planError } = await supabase
      .from('test_plans')
      .select('id')
      .eq('id', patch.test_plan_id as string)
      .eq('organization_id', suiteRow.organization_id)
      .maybeSingle();
    if (planError) return NextResponse.json({ error: 'Could not validate target test plan.' }, { status: 500 });
    if (!plan) return NextResponse.json({ error: 'Select a test plan from this organization.' }, { status: 400 });
  }
  const { data, error } = await supabase.from('test_suites').update(patch).eq('id', id).eq('organization_id', suiteRow.organization_id).is('deleted_at', null).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  const { data: fullData, error: fetchError } = await supabase.from('test_suites').select('*').eq('id', id).eq('organization_id', suiteRow.organization_id).is('deleted_at', null).single();
  if (fetchError) return NextResponse.json({ error: 'Suite not found after update' }, { status: 404 });
  return NextResponse.json({ testSuite: fullData });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const includeDeleted = new URL(req.url).searchParams.get('include_deleted') === 'true';
  const apiKeyHeader = req.headers.get('x-api-key') || req.headers.get('X-API-Key') || req.headers.get('authorization');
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
    const { data, error } = await serviceSupabase.from('test_suites').select('*').eq('id', id).eq('organization_id', auth.organization_id).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  if ((data as { deleted_at?: string | null } | null)?.deleted_at && !includeDeleted) return NextResponse.json({ error: 'Suite is in Trash.' }, { status: 404 });
    const { data: links, error: linksError } = await serviceSupabase.from('test_suite_cases').select('test_case_id, test_cases(id,case_key,title,priority,test_type)').eq('test_suite_id', id);
    if (linksError) return NextResponse.json({ error: 'Could not load suite cases.' }, { status: 500 });
    const cases = ((links ?? []).map((l: { test_cases: unknown }) => l.test_cases).filter(Boolean) as { case_key?: string | null }[]).sort((a, b) => String(a?.case_key ?? '').localeCompare(String(b?.case_key ?? ''), undefined, { numeric: true }));
    return NextResponse.json({ testSuite: data, testCases: cases });
  }
  const supabase = await getSupabase();
  const { data, error } = await supabase.from('test_suites').select('*').eq('id', id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  if ((data as { deleted_at?: string | null } | null)?.deleted_at && !includeDeleted) return NextResponse.json({ error: 'Suite is in Trash.' }, { status: 404 });
  const { data: links, error: linksError } = await supabase.from('test_suite_cases').select('test_case_id, test_cases(id,case_key,title,priority,test_type)').eq('test_suite_id', id);
  if (linksError) return NextResponse.json({ error: 'Could not load suite cases.' }, { status: 500 });
  const cases = ((links ?? []).map((l: { test_cases: unknown }) => l.test_cases).filter(Boolean) as { case_key?: string | null }[]).sort((a, b) => String(a?.case_key ?? '').localeCompare(String(b?.case_key ?? ''), undefined, { numeric: true }));
  return NextResponse.json({ testSuite: data, testCases: cases });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return updateSuite(req, id);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return updateSuite(req, id);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const permanent = new URL(req.url).searchParams.get('permanent') === 'true';
  const now = new Date().toISOString();
  const apiKeyHeader = req.headers.get('x-api-key') || req.headers.get('X-API-Key') || req.headers.get('authorization');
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
    const canDeleteSuite = scopes.includes('suites:write');
    if (!canDeleteSuite) {
      return NextResponse.json({ error: `Forbidden: scope required: suites:write, key has only: ${scopes.join(', ') || 'none'}` }, { status: 403 });
    }
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    const { data: suiteRow } = await serviceSupabase.from('test_suites').select('id, name, organization_id').eq('id', id).eq('organization_id', auth.organization_id).maybeSingle();
    if (!suiteRow) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
    if (permanent) {
      const { data: deletedRows, error } = await serviceSupabase.from('test_suites').delete().eq('id', id).eq('organization_id', auth.organization_id).select('id');
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      if (!deletedRows || deletedRows.length === 0) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
      await logAudit(serviceSupabase, { organizationId: (suiteRow as { organization_id?: string } | null)?.organization_id ?? auth.organization_id, userId: null, userEmail: 'api-key', action: 'test_suite.delete_forever', entityType: 'test_suite', entityId: id, entityName: (suiteRow as { name?: string } | null)?.name ?? null, details: { permanent: true } });
      return NextResponse.json({ deleted: true, permanent: true });
    }
    const { data: updatedRows, error } = await serviceSupabase.from('test_suites').update({ deleted_at: now, updated_at: now }).eq('id', id).eq('organization_id', auth.organization_id).is('deleted_at', null).select('id');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!updatedRows || updatedRows.length === 0) return NextResponse.json({ error: 'Suite not found or already in trash' }, { status: 404 });
    await logAudit(serviceSupabase, { organizationId: (suiteRow as { organization_id?: string } | null)?.organization_id ?? auth.organization_id, userId: null, userEmail: 'api-key', action: 'test_suite.move_to_trash', entityType: 'test_suite', entityId: id, entityName: (suiteRow as { name?: string } | null)?.name ?? null, details: { permanent: false } });
    return NextResponse.json({ deleted: true, trashed: true });
  }
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const { data: suiteRow } = await supabase.from('test_suites').select('id, name, organization_id').eq('id', id).maybeSingle();
  if (!suiteRow) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, suiteRow.organization_id, 'canDeleteTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  if (permanent) {
    const { data: deletedRows, error } = await supabase.from('test_suites').delete().eq('id', id).eq('organization_id', suiteRow.organization_id).select('id');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!deletedRows || deletedRows.length === 0) return NextResponse.json({ error: 'Suite not found' }, { status: 404 });
    await logAudit(supabase, { organizationId: (suiteRow as { organization_id?: string } | null)?.organization_id ?? null, userId: user?.id ?? null, userEmail: user?.email ?? null, action: 'test_suite.delete_forever', entityType: 'test_suite', entityId: id, entityName: (suiteRow as { name?: string } | null)?.name ?? null, details: { permanent: true } });
    return NextResponse.json({ deleted: true, permanent: true });
  }
  const { data: updatedRows, error } = await supabase.from('test_suites').update({ deleted_at: now, updated_at: now }).eq('id', id).eq('organization_id', suiteRow.organization_id).is('deleted_at', null).select('id');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!updatedRows || updatedRows.length === 0) return NextResponse.json({ error: 'Suite not found or already in trash' }, { status: 404 });
  await logAudit(supabase, { organizationId: (suiteRow as { organization_id?: string } | null)?.organization_id ?? null, userId: user?.id ?? null, userEmail: user?.email ?? null, action: 'test_suite.move_to_trash', entityType: 'test_suite', entityId: id, entityName: (suiteRow as { name?: string } | null)?.name ?? null, details: { permanent: false } });
  return NextResponse.json({ deleted: true, trashed: true });
}