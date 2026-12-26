import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

interface ProjectRow {
  id: string;
  organization_id: string;
  name?: string;
  deleted_at?: string | null;
}

async function withOrganizationName(supabase: any, project: any) {
  if (!project?.organization_id) return project;
  const { data: organization } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', project.organization_id)
    .maybeSingle();
  return { ...project, organization_name: organization?.name ?? null };
}

export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  const { data: project, error } = await supabase.from('projects').select('*').eq('id', params.id).maybeSingle();
  if (error || !project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  const projectRow = project as ProjectRow;
  // Hide trashed projects from normal detail view - Trash page uses GET /api/projects?trash=true list
  if (projectRow.deleted_at) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  return NextResponse.json({ project: await withOrganizationName(supabase, project) });
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: project } = await supabase.from('projects').select('id, organization_id, name, deleted_at').eq('id', params.id).maybeSingle();
  if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canEditProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  // Restore via PATCH { restore: true } - fallback if frontend uses PATCH for restore
  if (body.restore === true) {
    const { data: restored, error } = await supabase.from('projects').update({ deleted_at: null }).eq('id', params.id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAudit(supabase, {
      organizationId: projectRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'project.restore',
      entityType: 'project',
      entityId: params.id,
      entityName: projectRow.name ?? '',
      details: {},
    });
    return NextResponse.json({ project: await withOrganizationName(supabase, restored) });
  }

  if (projectRow.deleted_at) return NextResponse.json({ error: 'Project is in Trash. Restore it first.' }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.status === 'string') patch.status = body.status;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { data: updated, error } = await supabase.from('projects').update(patch).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ project: await withOrganizationName(supabase, updated) });
}

// POST /api/projects/[id] - Restore (fallback, same as POST /api/projects/[id]/restore)
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: project } = await supabase.from('projects').select('id, organization_id, name, deleted_at').eq('id', params.id).maybeSingle();
  if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canDeleteProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: restored, error } = await supabase.from('projects').update({ deleted_at: null }).eq('id', params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logAudit(supabase, {
    organizationId: projectRow.organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'project.restore',
    entityType: 'project',
    entityId: params.id,
    entityName: projectRow.name ?? '',
    details: {},
  });
  return NextResponse.json({ project: await withOrganizationName(supabase, restored) });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: project } = await supabase.from('projects').select('id, organization_id, name, deleted_at').eq('id', params.id).maybeSingle();
  if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canDeleteProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  if (permanent) {
    // Delete forever - hard delete, only from Trash
    const { error } = await supabase.from('projects').delete().eq('id', params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAudit(supabase, {
      organizationId: projectRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'project.delete_permanent',
      entityType: 'project',
      entityId: params.id,
      entityName: projectRow.name ?? '',
      details: {},
    });
    return NextResponse.json({ deleted: true });
  }

  // Soft delete - move to Trash
  const { error } = await supabase.from('projects').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logAudit(supabase, {
    organizationId: projectRow.organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'project.delete',
    entityType: 'project',
    entityId: params.id,
    entityName: projectRow.name ?? '',
    details: {},
  });
  return NextResponse.json({ deleted: true, trashed: true });
}
