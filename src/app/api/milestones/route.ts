import { NextRequest, NextResponse } from 'next/server';
import { logAudit } from '@/lib/audit-log';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface ProjectRow {
  id: string;
  organization_id: string;
}

interface CreateMilestoneBody {
  projectId?: string;
  project_id?: string;
  project?: string;
  versionName?: string;
  version_name?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  releaseDate?: string;
  release_date?: string;
  dueDate?: string;
  due_date?: string;
  startDate?: string;
  start_date?: string;
}

// FIX: The live UI posts to /api/milestones with { project, name, status: "Planned", dueDate }
// but the real Supabase table is called `releases` (not `milestones`) and its
// columns are version_name / status: planning / release_date.
// The old route tried to insert into `milestones` -> 500 "Could not create milestone."
// This route accepts BOTH shapes and writes to `releases`, and returns the REAL error.

function mapStatus(input: unknown): string {
  const s = String(input ?? 'planning').trim().toLowerCase();
  if (s === 'planned' || s === 'planning') return 'planning';
  if (s === 'in progress' || s === 'in_progress' || s === 'in-progress') return 'in_progress';
  if (s === 'released') return 'released';
  if (s === 'archived') return 'archived';
  return s || 'planning';
}

function cleanDate(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!t) return null;
  return t;
}

export async function GET(req: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('projectId') || searchParams.get('project_id');
  const trash = searchParams.get('trash') === 'true';

  // Get user's organization IDs for org-scoped query
  const { data: memberships, error: membershipError } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id);
  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  const orgIds = [...new Set((memberships ?? []).map((m) => m.organization_id))];
  if (!orgIds.length) return NextResponse.json({ milestones: [], releases: [] });

  let q = supabase.from('releases').select('*, projects(id,name,key)').in('organization_id', orgIds).order('created_at', { ascending: false });
  if (projectId) q = q.eq('project_id', projectId);
  // Trash support - same as Projects
  // GET /api/milestones?trash=true -> only deleted_at NOT NULL
  // GET /api/milestones -> only deleted_at IS NULL
  if (trash) {
    q = q.not('deleted_at', 'is', null);
  } else {
    q = q.is('deleted_at', null);
  }
  const { data, error } = await q;
  if (error) {
    console.error('[GET /api/milestones] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  // Map version_name -> name / title so Trash and list pages don't show "Untitled"
  const mapped = (data ?? []).map((r: any) => ({
    ...r,
    name: r.version_name ?? r.name ?? r.title ?? '',
    title: r.version_name ?? r.title ?? r.name ?? '',
    milestone: r,
    release: r,
  }));
  // Return both keys so old and new pages work
  return NextResponse.json({ milestones: mapped, releases: mapped });
}

export async function POST(req: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: CreateMilestoneBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  // Accept every variant the UI has ever sent
  const projectId = body.projectId || body.project_id || body.project || '';
  const versionName =
    body.versionName ||
    body.version_name ||
    body.name ||
    body.title ||
    '';
  const description = typeof body.description === 'string' ? body.description.trim() || null : null;
  const status = mapStatus(body.status);
  const releaseDate = cleanDate(body.releaseDate ?? body.release_date ?? body.dueDate ?? body.due_date);
  const startDate = cleanDate(body.startDate ?? body.start_date);

  if (!projectId) return NextResponse.json({ error: 'Project is required.' }, { status: 400 });
  if (!versionName.trim()) return NextResponse.json({ error: 'Name / Version Name is required.' }, { status: 400 });

  // organization_id is NOT NULL in releases table — get it from the project
  const { data: project, error: projErr } = await supabase
    .from('projects')
    .select('id, organization_id')
    .eq('id', projectId)
    .maybeSingle();

  if (projErr || !project) {
    console.error('[POST /api/milestones] Project lookup failed:', projErr);
    return NextResponse.json({ error: 'Project not found. Please re-select the project.' }, { status: 400 });
  }

  const projectRow = project as ProjectRow;
  const { data: __membership, error: __membershipError } = await supabase.from('organization_members').select('role').eq('organization_id', projectRow.organization_id).eq('user_id', user.id).maybeSingle();
  if (__membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!__membership || __membership.role === 'viewer') return NextResponse.json({ error: 'Read-only access.' }, { status: 403 });

  const insertRow = {
    project_id: projectId,
    organization_id: projectRow.organization_id,
    version_name: versionName.trim(),
    description,
    status,
    start_date: startDate,
    release_date: releaseDate,
  };


  const { data, error } = await supabase.from('releases').insert(insertRow).select('*').single();

  if (error) {
    // RETURN THE REAL ERROR, not a generic message — this is the P0 fix
    console.error('[POST /api/milestones] Supabase insert error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAudit(supabase, { organizationId: projectRow.organization_id, userId: user.id, userEmail: user.email, action: 'milestone.create', entityType: 'milestone', entityId: (data as any).id, entityName: versionName.trim(), details: { project_id: projectId } });
  const mapped = { ...data, name: (data as any).version_name, title: (data as any).version_name };
  return NextResponse.json({ milestone: mapped, release: mapped }, { status: 201 });
}
