import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

// POST /api/releases/[id]/restore - Restore from Trash
// Milestones UI deletes via /api/releases, not /api/milestones, so this file is the real one
// Real table is `releases`, version_name = milestone name
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: item, error: itemError } = await supabase
    .from('releases')
    .select('id, organization_id, version_name, deleted_at')
    .eq('id', params.id)
    .maybeSingle();

  if (itemError) return NextResponse.json({ error: 'Could not load milestone.' }, { status: 500 });
  if (!item) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });

  try {
    await requireOrgPermission(supabase, user.id, (item as any).organization_id, 'canEditTestPlan');
  } catch (e) {
    const pe = permissionError(e);
    return NextResponse.json({ error: pe.message }, { status: pe.status });
  }

  const { data: restored, error } = await supabase
    .from('releases')
    .update({ deleted_at: null })
    .eq('id', params.id)
    .not('deleted_at', 'is', null)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116' || error.message.includes('row-level security')) {
      return NextResponse.json({ error: 'Insufficient permissions to restore this milestone.' }, { status: 403 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!restored) return NextResponse.json({ error: 'Milestone not found in Trash.' }, { status: 404 });

  await logAudit(supabase, {
    organizationId: (item as any).organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'milestone.restore',
    entityType: 'milestone',
    entityId: params.id,
    entityName: (item as any).version_name ?? '',
    details: {},
  });

  const mapped = { ...(restored as any), name: (restored as any).version_name, title: (restored as any).version_name };
  return NextResponse.json({ release: mapped, milestone: mapped });
}
