import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const __trash = new URL(request.url).searchParams.get('trash') === 'true';
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');

  let query = supabase.from('requirements').select('*').order('req_key', { ascending: true });
  if (__trash) { query = query.not('deleted_at', 'is', null); } else { query = query.is('deleted_at', null); }


  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data: requirements, error: queryError } = await query;

  if (queryError) {
    return NextResponse.json({ error: queryError.message }, { status: 500 });
  }

  return NextResponse.json({ requirements });
}

export async function POST(request: NextRequest) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const projectId = typeof body.projectId === 'string' ? body.projectId : typeof body.project_id === 'string' ? body.project_id : '';
  let reqKey = typeof body.reqKey === 'string' ? body.reqKey.trim().toUpperCase() : typeof body.req_key === 'string' ? body.req_key.trim().toUpperCase() : typeof body.key === 'string' ? body.key.trim().toUpperCase() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!projectId || !title) {
    return NextResponse.json({ error: 'Project and title are required.' }, { status: 400 });
  }
  if (!reqKey) {
    const { count } = await supabase.from('requirements').select('id', { count: 'exact', head: true }).eq('project_id', projectId);
    reqKey = `REQ-${101 + (count ?? 0)}`;
  }
  if (!projectId || !reqKey || !title) {
    return NextResponse.json({ error: 'Project, requirement key, and title are required.' }, { status: 400 });
  }

  const { data: project, error: projectError } = await supabase
    .from('projects').select('id, organization_id').eq('id', projectId).maybeSingle();
  if (projectError || !project) {
    return NextResponse.json({ error: 'Select a project you can access.' }, { status: 400 });
  }
  const projectRow = project as { id: string; organization_id: string };

  const validPriorities = ['low', 'medium', 'high', 'critical'];
  const validStatuses = ['draft', 'under_review', 'approved', 'implemented', 'verified', 'rejected'];
  const validTypes = ['functional', 'non_functional', 'business', 'performance', 'security'];
  const priority = typeof body.priority === 'string' && validPriorities.includes(body.priority) ? body.priority : 'medium';
  const status = typeof body.status === 'string' && validStatuses.includes(body.status) ? body.status : 'draft';
  const type = typeof body.type === 'string' && validTypes.includes(body.type) ? body.type : 'functional';

  const { data: requirement, error: insertError } = await supabase.from('requirements').insert([{
    project_id: projectRow.id,
    organization_id: projectRow.organization_id,
    req_key: reqKey,
    title,
    description: typeof body.description === 'string' ? body.description.trim() || null : null,
    priority,
    status,
    type,
    owner_id: user.id,
  }]).select().single();

  if (insertError) {
    return NextResponse.json(
      { error: insertError.code === '23505' ? 'That requirement key is already used in this project.' : insertError.message },
      { status: insertError.code === '23505' ? 409 : 400 }
    );
  }

  return NextResponse.json({ requirement }, { status: 201 });
}
