import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { createServiceSupabaseClient } from '@/lib/supabase/service-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

interface RequirementRow {
  id: string;
  organization_id: string;
}

export async function GET(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const { data, error } = await supabase.from('requirements').select('*').eq('id', params.id).maybeSingle();
  if (error) {
    console.error('Could not load requirement:', error.message);
    return NextResponse.json({ error: 'Could not load requirement.' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const requirementRow = data as RequirementRow;
  try { await requireOrgPermission(supabase, user.id, requirementRow.organization_id, 'canViewReports'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  return NextResponse.json({ requirement: data });
}

export async function PATCH(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: existing, error: existingError } = await supabase.from('requirements').select('id, organization_id').eq('id', params.id).maybeSingle();
  if (existingError) {
    console.error('Could not load requirement for update:', existingError.message);
    return NextResponse.json({ error: 'Could not load requirement.' }, { status: 500 });
  }
  if (!existing) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const existingRow = existing as RequirementRow;
  try { await requireOrgPermission(supabase, user.id, existingRow.organization_id, 'canEditRequirement'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const patch: Record<string, unknown> = {};
  if (typeof body.title === 'string' && body.title.trim()) patch.title = body.title.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.priority === 'string') patch.priority = body.priority;
  if (typeof body.status === 'string') patch.status = body.status;
  if (typeof body.type === 'string') patch.type = body.type;
  if (typeof body.project_id === 'string' && body.project_id && UUID_RE.test(body.project_id)) patch.project_id = body.project_id;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  if (patch.project_id) {
    const { data: targetProject, error: targetProjectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', patch.project_id as string)
      .eq('organization_id', existingRow.organization_id)
      .maybeSingle();
    if (targetProjectError) {
      console.error('Could not validate target project:', targetProjectError.message);
      return NextResponse.json({ error: 'Could not validate target project.' }, { status: 500 });
    }
    if (!targetProject) return NextResponse.json({ error: 'Select a project from this organization.' }, { status: 400 });
  }
  const { data, error } = await supabase.from('requirements').update(patch).eq('id', params.id).select('*').single();
  if (error) {
    console.error('Could not update requirement:', error.message);
    return NextResponse.json({ error: 'Could not update requirement.' }, { status: 500 });
  }
  return NextResponse.json({ requirement: data });
}

export async function DELETE(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const { data: existing } = await supabase.from('requirements').select('id, organization_id, title').eq('id', params.id).maybeSingle();
  if (!existing) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const existingRow = existing as RequirementRow & { title?: string };
  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  if (!permanent) {
    let canDelete = true;
    try {
      await requireOrgPermission(supabase, user.id, existingRow.organization_id, 'canDeleteRequirement');
    } catch {
      canDelete = false;
    }
    if (canDelete) {
      const { error: softError } = await supabase.from('requirements').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
      if (softError) return NextResponse.json({ error: softError.message }, { status: 400 });
      return NextResponse.json({ deleted: true, trashed: true });
    }
    // Sandbox exception: qa_manager cannot delete requirements in a real
    // workspace, but a private sandbox is the visitor's own throwaway org,
    // so allow trashing there. Verified server-side by org slug.
    try {
      await requireOrgPermission(supabase, user.id, existingRow.organization_id, 'canCreateTestPlan');
    } catch (e) {
      const pe = permissionError(e);
      return NextResponse.json({ error: pe.message }, { status: pe.status });
    }
    const service = createServiceSupabaseClient();
    if (!service) return NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 });
    const { data: org } = await service.from('organizations').select('slug').eq('id', existingRow.organization_id).maybeSingle();
    const slug = (org as { slug?: string } | null)?.slug ?? '';
    if (!slug.startsWith('sandbox-')) {
      return NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 });
    }
    const { error: sandboxError } = await service
      .from('requirements')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', params.id)
      .eq('organization_id', existingRow.organization_id);
    if (sandboxError) return NextResponse.json({ error: sandboxError.message }, { status: 400 });
    return NextResponse.json({ deleted: true, trashed: true });
  }

  try {
    await requireOrgPermission(supabase, user.id, existingRow.organization_id, 'canDeleteRequirement');
  } catch (e) {
    const pe = permissionError(e);
    return NextResponse.json({ error: pe.message }, { status: pe.status });
  }
  const { error } = await supabase.from('requirements').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: existingRow.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'requirement.delete_permanent',
      entityType: 'requirement',
      entityId: params.id,
      entityName: existingRow.title ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ deleted: true });
}
