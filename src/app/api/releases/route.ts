import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

interface ProjectRow {
  id: string;
  organization_id: string;
}

// Releases = Milestones in TestRail terms.
// GET /api/releases?projectId=
// GET /api/releases?trash=true -> only Trash
// GET /api/releases -> only active
export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const projectId = request.nextUrl.searchParams.get('projectId');
  const trash = request.nextUrl.searchParams.get('trash') === 'true';

  // Get user's organization IDs for org-scoped query
  const { data: memberships, error: membershipError } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id);
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  const orgIds = [...new Set((memberships ?? []).map((m) => m.organization_id))];
  if (!orgIds.length) return NextResponse.json({ releases: [], milestones: [] });

  let q = supabase.from('releases').select('*').in('organization_id', orgIds).order('release_date', { ascending: true });
  if (projectId) q = q.eq('project_id', projectId);
  // Trash support - same as Projects / Milestones
  if (trash) {
    q = q.not('deleted_at', 'is', null);
  } else {
    q = q.is('deleted_at', null);
  }
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: 'Could not load milestones.' }, { status: 500 });
  // Map version_name -> name / title so Trash doesn't show "Untitled"
  const mapped = (data ?? []).map((r: any) => ({
    ...r,
    name: r.version_name ?? r.name ?? r.title ?? '',
    title: r.version_name ?? r.title ?? r.name ?? '',
    milestone: r,
  }));
  return NextResponse.json({ releases: mapped, milestones: mapped });
}

// POST /api/releases { projectId, versionName, description?, startDate?, releaseDate?, status? }
export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const versionName = typeof body.versionName === 'string' ? body.versionName.trim() : '';
  if (!projectId || !versionName) return NextResponse.json({ error: 'Project and milestone name are required.' }, { status: 400 });
  const { data: project } = await supabase.from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (!project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });
  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canCreateTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const { data: rel, error } = await supabase.from('releases').insert({
    project_id: projectRow.id, organization_id: projectRow.organization_id, version_name: versionName,
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    start_date: typeof body.startDate === 'string' ? body.startDate || null : null,
    release_date: typeof body.releaseDate === 'string' ? body.releaseDate || null : null,
    status: typeof body.status === 'string' ? body.status : 'planning',
  }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const mapped = { ...(rel as any), name: (rel as any).version_name, title: (rel as any).version_name };
  return NextResponse.json({ release: mapped, milestone: mapped }, { status: 201 });
}
