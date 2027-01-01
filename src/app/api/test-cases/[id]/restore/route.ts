import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

// POST /api/test-cases/[id]/restore - Restore from Trash, same as Projects / Test Suites
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: item, error: itemError } = await supabase.from('test_cases').select('id, organization_id, deleted_at').eq('id', params.id).maybeSingle();
  if (itemError) return NextResponse.json({ error: 'Could not load test case.' }, { status: 500 });
  if (!item) return NextResponse.json({ error: 'Test case not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, (item as any).organization_id, 'canDeleteTestCase'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: restored, error } = await supabase.from('test_cases').update({ deleted_at: null }).eq('id', params.id).not('deleted_at', 'is', null).select().single();
  if (error) {
    // Distinguish RLS denial (403) from other errors (400)
    if (error.code === 'PGRST116' || error.message.includes('row-level security')) {
      return NextResponse.json({ error: 'Insufficient permissions to restore this test case.' }, { status: 403 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!restored) return NextResponse.json({ error: 'Test case not found in Trash.' }, { status: 404 });
  await logAudit(supabase, {
    organizationId: (item as any).organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'test_case.restore',
    entityType: 'test_case',
    entityId: params.id,
    entityName: (restored as any)?.title ?? (restored as any)?.name ?? (restored as any)?.summary ?? (item as any)?.title ?? (item as any)?.name ?? (item as any)?.summary ?? '',
    details: {},
  });
  return NextResponse.json({ project: restored, test_case: restored });
}
