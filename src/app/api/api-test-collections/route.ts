import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

interface ProjectRow {
  id: string;
  organization_id: string;
}

export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get('projectId');
  let query = supabase
    .from('api_test_collections')
    .select('*, projects(id,name,key)')
    .order('created_at', { ascending: false });
  if (projectId) query = query.eq('project_id', projectId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Could not load API test collections.' }, { status: 500 });
  return NextResponse.json({ collections: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }

  const projectId = typeof body.projectId === 'string' ? body.projectId : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!projectId || !name) return NextResponse.json({ error: 'Project and name are required.' }, { status: 400 });

  const { data: project, error: projectError } = await supabase.from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError || !project) return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });

  const projectRow = project as ProjectRow;
  try { await requireOrgPermission(supabase, user.id, projectRow.organization_id, 'canExecuteTests'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

  const { data: collection, error: collectionError } = await supabase.from('api_test_collections').insert({
    project_id: projectRow.id,
    organization_id: projectRow.organization_id,
    name,
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    spec_type: typeof body.specType === 'string' ? body.specType : 'postman',
    spec_content: body.specContent || {},
    base_url: typeof body.baseUrl === 'string' ? body.baseUrl : null,
    headers: body.headers || {},
    auth_config: body.authConfig || {},
    created_by: user.id,
  }).select().single();

  if (collectionError || !collection) return NextResponse.json({ error: collectionError?.message || 'Could not create API test collection.' }, { status: 400 });
  return NextResponse.json({ collection }, { status: 201 });
}