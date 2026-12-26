import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

// NEW FILE - you did not have src/app/api/milestones/[id]/route.ts
// That is why Restore / Delete forever returned 404 -> "Could not restore."
// Real table is `releases`, not `milestones`. Milestone name = version_name.

interface ReleaseRow {
  id: string;
  organization_id: string;
  version_name?: string;
  name?: string;
  title?: string;
  deleted_at?: string | null;
}

export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: item, error } = await supabase.from('releases').select('*, projects(id,name,key)').eq('id', params.id).maybeSingle();
  if (error || !item) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const row = item as ReleaseRow;
  if (row.deleted_at) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, row.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const mapped = { ...(item as any), name: (item as any).version_name, title: (item as any).version_name };
  return NextResponse.json({ milestone: mapped, release: mapped });
}

export async function PATCH(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: item } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!item) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const row = item as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, row.organization_id, 'canEditProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  if ((body as any).restore === true) {
    const { data: restored, error } = await supabase.from('releases').update({ deleted_at: null }).eq('id', params.id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ milestone: restored, release: restored });
  }
  if (row.deleted_at) return NextResponse.json({ error: 'Milestone is in Trash. Restore it first.' }, { status: 400 });
  const patch: Record<string, unknown> = {};
  if (typeof body.versionName === 'string' && body.versionName.trim()) patch.version_name = body.versionName.trim();
  if (typeof body.version_name === 'string' && body.version_name.trim()) patch.version_name = body.version_name.trim();
  if (typeof body.name === 'string' && body.name.trim()) patch.version_name = body.name.trim();
  if (typeof body.title === 'string' && body.title.trim()) patch.version_name = body.title.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.status === 'string') patch.status = body.status;
  if (typeof body.release_date === 'string') patch.release_date = body.release_date || null;
  if (typeof body.releaseDate === 'string') patch.release_date = body.releaseDate || null;
  if (typeof body.due_date === 'string') patch.release_date = body.due_date || null;
  if (typeof body.dueDate === 'string') patch.release_date = body.dueDate || null;
  if (typeof body.start_date === 'string') patch.start_date = body.start_date || null;
  if (typeof body.startDate === 'string') patch.start_date = body.startDate || null;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { data: updated, error } = await supabase.from('releases').update(patch).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ milestone: updated, release: updated });
}

// POST /api/milestones/[id] - Restore fallback
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: item } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!item) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const row = item as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, row.organization_id, 'canDeleteProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: restored, error } = await supabase.from('releases').update({ deleted_at: null }).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: row.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'milestone.restore',
      entityType: 'milestone',
      entityId: params.id,
      entityName: row.version_name ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ milestone: restored, release: restored });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: item } = await supabase.from('releases').select('id, organization_id, version_name, deleted_at').eq('id', params.id).maybeSingle();
  if (!item) return NextResponse.json({ error: 'Milestone not found.' }, { status: 404 });
  const row = item as ReleaseRow;
  try { await requireOrgPermission(supabase, user.id, row.organization_id, 'canDeleteProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  if (permanent) {
    const { error } = await supabase.from('releases').delete().eq('id', params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    try {
      await logAudit(supabase, {
        organizationId: row.organization_id,
        userId: user.id,
        userEmail: user.email,
        action: 'milestone.delete_permanent',
        entityType: 'milestone',
        entityId: params.id,
        entityName: row.version_name ?? '',
        details: {},
      });
    } catch {}
    return NextResponse.json({ deleted: true });
  }

  // Soft delete - move to Trash
  const { error } = await supabase.from('releases').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: row.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'milestone.delete',
      entityType: 'milestone',
      entityId: params.id,
      entityName: row.version_name ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ deleted: true, trashed: true });
}
