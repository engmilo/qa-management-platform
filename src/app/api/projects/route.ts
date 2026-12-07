import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { logAudit } from '@/lib/audit-log';

interface MembershipRow {
  organization_id: string;
}

export async function GET(_request: NextRequest) {
  void _request;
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

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get user's organizations
  const { data: memberships } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id);

  if (!memberships?.length) {
    return NextResponse.json({ projects: [] });
  }

  const orgIds = (memberships as MembershipRow[]).map(m => m.organization_id);

  // Fetch projects with RLS enforcement
  const { data: projects, error } = await supabase
    .from('projects')
    .select('*')
    .in('organization_id', orgIds)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ projects });
}

interface CreateProjectBody {
  key: string;
  name: string;
  description?: string;
  organizationId?: string;
  organization_id?: string;
  orgId?: string;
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

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json()) as CreateProjectBody;
  const { key, name, description } = body;
  const organizationId = body.organizationId ?? body.organization_id ?? body.orgId ?? '';

  if (!key || !name || !organizationId) {
    const missing = [!key ? 'key' : null, !name ? 'name' : null, !organizationId ? 'organizationId' : null].filter(Boolean).join(', ');
    return NextResponse.json({ error: `Missing required fields: ${missing}` }, { status: 400 });
  }

  const { data: project, error } = await supabase
  .from('projects')
  .insert([{
    key: key.toUpperCase(),
    name,
    description,
    organization_id: organizationId,
    status: 'active',
  }])
  .select()
  .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAudit(supabase, {
    organizationId,
    userId: user.id,
    userEmail: user.email,
    action: 'project.create',
    entityType: 'project',
    entityId: project.id,
    entityName: project.name,
    details: { key: project.key },
  });

  return NextResponse.json({ project });
}
