import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

interface ReleaseRow {
  id: string;
  organization_id: string;
  version_name?: string;
  deleted_at?: string | null;
}

export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const { data: r, error } = await supabase.from('releases').select('*, test_plans(id,title,status)').eq('id', params.id).maybeSingle();
  if (error || !r) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const releaseRow = r as ReleaseRow;
  if (releaseRow.deleted_at) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, releaseRow.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const mapped = { ...(r as any), name: (r as any).version_name, title: (r as any).version_name };
  return NextResponse.json({ release: mapped, milestone: mapped });
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: r } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!r) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const releaseRow = r as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, releaseRow.organization_id, 'canEditTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  if ((body as any).restore === true) {
    const { data: restored, error } = await supabase.from('releases').update({ deleted_at: null }).eq('id', params.id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ release: restored, milestone: restored });
  }
  if (releaseRow.deleted_at) return NextResponse.json({ error: 'Milestone is in Trash. Restore it first.' }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if (typeof body.versionName === 'string' && body.versionName.trim()) patch.version_name = body.versionName.trim();
  if (typeof body.version_name === 'string' && body.version_name.trim()) patch.version_name = body.version_name.trim();
  if (typeof body.name === 'string' && body.name.trim()) patch.version_name = body.name.trim();
  if (typeof body.title === 'string' && body.title.trim()) patch.version_name = body.title.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.status === 'string') patch.status = body.status;
  if (typeof body.startDate === 'string') patch.start_date = body.startDate || null;
  if (typeof body.start_date === 'string') patch.start_date = body.start_date || null;
  if (typeof body.releaseDate === 'string') patch.release_date = body.releaseDate || null;
  if (typeof body.release_date === 'string') patch.release_date = body.release_date || null;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { data: updated, error } = await supabase.from('releases').update(patch).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ release: updated, milestone: updated });
}

// POST /api/releases/[id] - Restore fallback
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: r } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!r) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const releaseRow = r as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, releaseRow.organization_id, 'canEditTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: restored, error } = await supabase.from('releases').update({ deleted_at: null }).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: releaseRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'milestone.restore',
      entityType: 'milestone',
      entityId: params.id,
      entityName: releaseRow.version_name ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ release: restored, milestone: restored });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: r } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!r) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const releaseRow = r as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, releaseRow.organization_id, 'canEditTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  if (permanent) {
    // Delete forever - hard delete
    const { error } = await supabase.from('releases').delete().eq('id', params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    try {
      await logAudit(supabase, {
        organizationId: releaseRow.organization_id,
        userId: user.id,
        userEmail: user.email,
        action: 'milestone.delete_permanent',
        entityType: 'milestone',
        entityId: params.id,
        entityName: releaseRow.version_name ?? '',
        details: {},
      });
    } catch {}
    return NextResponse.json({ deleted: true });
  }

  // Soft delete - move to Trash (this is what was missing, 1.04 was hard-deleted)
  const { error } = await supabase.from('releases').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: releaseRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'milestone.delete',
      entityType: 'milestone',
      entityId: params.id,
      entityName: releaseRow.version_name ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ deleted: true, trashed: true });
}
