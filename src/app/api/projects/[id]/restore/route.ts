import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

// POST /api/projects/[id]/restore - Restore from Trash
// This is the endpoint the Trash page calls for Projects, same as Test Suites
export async function POST(req: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: project } = await supabase
    .from('projects')
    .select('id, organization_id, name, deleted_at')
    .eq('id', params.id)
    .maybeSingle();

  if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });

  try {
    await requireOrgPermission(supabase, user.id, (project as any).organization_id, 'canDeleteProject');
  } catch (e) {
    const pe = permissionError(e);
    return NextResponse.json({ error: pe.message }, { status: pe.status });
  }

  const { data: restored, error } = await supabase
    .from('projects')
    .update({ deleted_at: null })
    .eq('id', params.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAudit(supabase, {
    organizationId: (project as any).organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'project.restore',
    entityType: 'project',
    entityId: params.id,
    entityName: (project as any).name ?? '',
    details: {},
  });

  return NextResponse.json({ project: restored });
}
