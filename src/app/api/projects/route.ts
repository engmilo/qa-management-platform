import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { logAudit } from '@/lib/audit-log';
import { requireOrgPermission, permissionError } from '@/lib/auth/require-org-permission';

interface MembershipRow {
  organization_id: string;
}

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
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
  const { data: memberships, error: membershipError } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id);

  if (membershipError) {
    return NextResponse.json({ error: 'Could not load organization memberships.' }, { status: 500 });
  }
  if (!memberships?.length) {
    return NextResponse.json({ projects: [] });
  }

  const orgIds = (memberships as MembershipRow[]).map(m => m.organization_id);

  // Trash support - same as Test Suites
  // GET /api/projects?trash=true -> only deleted (deleted_at NOT NULL)
  // GET /api/projects (no trash) -> only active (deleted_at IS NULL)
  const { searchParams } = new URL(request.url);
  const trash = searchParams.get('trash') === 'true';

  let query = supabase
    .from('projects')
    .select('*')
    .in('organization_id', orgIds)
    .order('created_at', { ascending: false });

  if (trash) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  const { data: projects, error } = await query;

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
  const cookieStore = await cookies();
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

  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (membershipError) return NextResponse.json({ error: 'Could not verify organization access.' }, { status: 500 });
  if (!membership) {
    return NextResponse.json({ error: 'You are not a member of this organization.' }, { status: 403 });
  }
  try { await requireOrgPermission(supabase, user.id, organizationId, 'canCreateProject'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }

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
