import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

export async function GET(request: NextRequest) {
  const __trash = new URL(request.url).searchParams.get('trash') === 'true';
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get('projectId');
  let query = supabase.from('test_plans').select('*').order('created_at', { ascending: false });
  if (__trash) { query = query.not('deleted_at', 'is', null); } else { query = query.is('deleted_at', null); }

  if (projectId) query = query.eq('project_id', projectId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load test plans.' }, { status: 500 });
  return NextResponse.json({ testPlans: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!projectId || !title) {
    return NextResponse.json({ error: 'Project and test plan name are required.' }, { status: 400 });
  }

  const { data: project, error: projectError } = await supabase
    .from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError) return NextResponse.json({ error: 'Could not load project.' }, { status: 500 });
  if (!project) return NextResponse.json({ error: 'Project not found or access denied.' }, { status: 404 });
  try { await requireOrgPermission(supabase, user.id, project.organization_id, 'canCreateTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const rawReleaseId = [body.releaseId, body.release_id, body.milestoneId, body.milestone_id]
    .find((v) => typeof v === 'string' && v) as string | undefined;
  let releaseId: string | null = null;
  if (rawReleaseId) {
    const { data: release, error: releaseError } = await supabase.from('releases').select('id')
      .eq('id', rawReleaseId).eq('project_id', project.id).maybeSingle();
    if (releaseError) return NextResponse.json({ error: 'Could not validate milestone.' }, { status: 500 });
    if (!release) return NextResponse.json({ error: 'Select a milestone from this project.' }, { status: 404 });
    releaseId = release.id;
  }

  const { data: plan, error } = await supabase.from('test_plans').insert({
    release_id: releaseId,
    project_id: project.id,
    organization_id: project.organization_id,
    title,
    scope: typeof body.scope === 'string' ? body.scope.trim() || null : null,
    start_date: typeof body.startDate === 'string' && body.startDate ? body.startDate : null,
    end_date: typeof body.endDate === 'string' && body.endDate ? body.endDate : null,
    status: typeof body.status === 'string' ? body.status : 'draft',
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logAudit(supabase, { organizationId: project.organization_id, userId: user.id, userEmail: user.email, action: 'test_plan.create', entityType: 'test_plan', entityId: plan.id, entityName: plan.title, details: { project_id: project.id, release_id: releaseId } });
  return NextResponse.json({ testPlan: plan }, { status: 201 });
}
