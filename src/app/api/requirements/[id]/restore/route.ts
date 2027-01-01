import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

// POST /api/requirements/[id]/restore - Restore from Trash, same as Projects / Test Suites
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: item, error: itemError } = await supabase.from('requirements').select('id, organization_id, deleted_at').eq('id', params.id).maybeSingle();
  if (itemError) return NextResponse.json({ error: 'Could not load requirement.' }, { status: 500 });
  if (!item) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, (item as any).organization_id, 'canCreateTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: restored, error } = await supabase.from('requirements').update({ deleted_at: null }).eq('id', params.id).not('deleted_at', 'is', null).select().single();
  if (error) {
    if (error.code === 'PGRST116' || error.message.includes('row-level security')) {
      return NextResponse.json({ error: 'Insufficient permissions to restore this requirement.' }, { status: 403 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!restored) return NextResponse.json({ error: 'Requirement not found in Trash.' }, { status: 404 });
  await logAudit(supabase, {
    organizationId: (item as any).organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'requirement.restore',
    entityType: 'requirement',
    entityId: params.id,
    entityName: (restored as any)?.title ?? (restored as any)?.name ?? (restored as any)?.summary ?? (item as any)?.title ?? (item as any)?.name ?? (item as any)?.summary ?? '',
    details: {},
  });
  return NextResponse.json({ project: restored, requirement: restored });
}
