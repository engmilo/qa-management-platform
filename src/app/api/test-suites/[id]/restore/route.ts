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

// POST /api/test-suites/[id]/restore — restore a trashed suite
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
    const serviceSupabase = createServiceSupabaseClient();
    if (!serviceSupabase) return NextResponse.json({ error: 'Server missing Supabase config' }, { status: 503 });
    const { data, error } = await serviceSupabase.from('test_suites').update({ deleted_at: null, updated_at: new Date().toISOString() }).eq('id', id).eq('organization_id', auth.organization_id).not('deleted_at', 'is', null).select('*').single();
    if (error) {
      if (error.code === 'PGRST116' || error.message.includes('row-level security')) {
        return NextResponse.json({ error: 'Insufficient permissions to restore this suite.' }, { status: 403 });
      }
      return NextResponse.json({ error: 'Suite not found in Trash.' }, { status: 404 });
    }
    if (!data) return NextResponse.json({ error: 'Suite not found in Trash.' }, { status: 404 });
    await logAudit(serviceSupabase, { organizationId: (data as { organization_id?: string } | null)?.organization_id ?? auth.organization_id, userId: null, userEmail: 'api-key', action: 'test_suite.restore', entityType: 'test_suite', entityId: id, entityName: (data as { name?: string } | null)?.name ?? null, details: {} });
    return NextResponse.json({ restored: true, testSuite: data });
  }
  const supabase = await getSupabase();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const { data: suite, error: suiteError } = await supabase.from('test_suites').select('id, organization_id, deleted_at').eq('id', id).maybeSingle();
  if (suiteError) return NextResponse.json({ error: 'Could not load suite.' }, { status: 500 });
  if (!suite) return NextResponse.json({ error: 'Suite not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, (suite as any).organization_id, 'canCreateTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data, error } = await supabase.from('test_suites').update({ deleted_at: null, updated_at: new Date().toISOString() }).eq('id', id).not('deleted_at', 'is', null).select('*').single();
  if (error) {
    if (error.code === 'PGRST116' || error.message.includes('row-level security')) {
      return NextResponse.json({ error: 'Insufficient permissions to restore this suite.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Suite not found in Trash.' }, { status: 404 });
  }
  if (!data) return NextResponse.json({ error: 'Suite not found in Trash.' }, { status: 404 });
  await logAudit(supabase, { organizationId: (data as { organization_id?: string } | null)?.organization_id ?? (suite as any).organization_id, userId: user?.id ?? null, userEmail: user?.email ?? null, action: 'test_suite.restore', entityType: 'test_suite', entityId: id, entityName: (data as { name?: string } | null)?.name ?? null, details: {} });
  return NextResponse.json({ restored: true, testSuite: data });
}
