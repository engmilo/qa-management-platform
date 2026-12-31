import { isDemoUser, isSandboxEmail, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { logAudit } from '@/lib/audit-log';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { Database } from '@/types/supabase';
import { validatePublicEnvVarsSafe } from '@/lib/supabase/env-validation';
import { checkRateLimit } from '@/lib/rate-limit';

async function createRequestSupabaseClient() {
  const envValidation = validatePublicEnvVarsSafe();
  if (!envValidation.valid) {
    // Return 503 so the UI can display a helpful message instead of crashing
    return new Response(JSON.stringify({ error: 'Supabase not configured: ' + envValidation.error }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    envValidation.supabaseUrl,
    envValidation.anonKey,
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
}

export async function GET() {
  const supabaseOrResponse = await createRequestSupabaseClient();
  // Check if it's a Response (error case)
  if (supabaseOrResponse instanceof Response) {
    return supabaseOrResponse;
  }
  const supabase = supabaseOrResponse;
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: membershipsRaw, error: membershipError } = await supabase
    .from('organization_members')
    .select('role, organization_id')
    .eq('user_id', user.id);
  const memberships = (membershipsRaw ?? []) as Array<{ role: string; organization_id: string }> ;

  if (membershipError) {
    return NextResponse.json({ error: 'Could not load organization memberships.' }, {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (!memberships?.length) {
    return NextResponse.json({ organizations: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const organizationIds = ((memberships || []) as Array<{ organization_id: string; role?: string }>).map((membership) => membership.organization_id);
  const { data: organizationsRaw, error: organizationsError } = await supabase
    .from('organizations')
    .select('id, name, slug')
    .in('id', organizationIds)
    .order('name', { ascending: true });

  if (organizationsError) {
    return NextResponse.json({ error: 'Could not load your organizations.' }, {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const organizations = (organizationsRaw ?? []) as Array<{ id: string; name: string; slug: string }> ;

  const organizationById = new Map(organizations.map((organization) => [organization.id, organization] as const));
  const result = memberships.map((membership) => ({
    role: membership.role,
    organization: organizationById.get(membership.organization_id) ?? null,
  }));

  return NextResponse.json({ organizations: result }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const supabaseOrResponse = await createRequestSupabaseClient();
  if (supabaseOrResponse instanceof Response) {
    return supabaseOrResponse;
  }
  const supabase = supabaseOrResponse;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!user.email) {
    return NextResponse.json({ error: 'An email address is required to create an organization.' }, { status: 400 });
  }

  let body: { name?: unknown; slug?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const requestedSlug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';

  if (!name || name.length > 255) {
    return NextResponse.json({ error: 'Enter an organization name up to 255 characters.' }, { status: 400 });
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requestedSlug) || requestedSlug.length > 100) {
    return NextResponse.json({ error: 'Use a slug with lowercase letters, numbers, and single hyphens.' }, { status: 400 });
  }

  const sandboxUser = isSandboxEmail(user.email) || user.user_metadata?.sandbox === true;
  const sandboxSlugBase = requestedSlug.startsWith('sandbox-')
    ? requestedSlug
    : `sandbox-${requestedSlug}`;
  const slug = sandboxUser
    ? `${sandboxSlugBase.slice(0, 91).replace(/-+$/, '')}-${user.id.slice(0, 8)}`
    : requestedSlug;
  if (isDemoUser(user) && !sandboxUser) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  const rl = await checkRateLimit(`org-create:${user.id}`, 5, 24 * 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many organizations created. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey || /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i.test(serviceRoleKey)) {
    return NextResponse.json(
      { error: 'Organization setup is unavailable: configure a real SUPABASE_SECRET_KEY on the server.' },
      { status: 503 }
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (sandboxUser) {
    const { data: existingMemberships, error: existingError } = await admin
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id)
      .limit(1);
    if (existingError) {
      return NextResponse.json({ error: 'Could not check the sandbox organization.' }, { status: 500 });
    }
    if (existingMemberships?.length) {
      return NextResponse.json(
        { error: 'This sandbox already has an organization. Reset the sandbox to start again.' },
        { status: 409 }
      );
    }
  }

  const fullName = String(
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'QA User'
  ).trim();

  // Auth-created users may not have a matching profile row yet. The service role
  // can safely bootstrap that row and the first organization membership.
  const { error: profileError } = await admin.from('profiles').upsert(
    { id: user.id, email: user.email, full_name: fullName },
    { onConflict: 'id', ignoreDuplicates: true }
  );

  if (profileError) {
    return NextResponse.json({ error: `Could not prepare your profile: ${profileError.message}` }, { status: 500 });
  }

  const { data: organization, error: organizationError } = await admin
    .from('organizations')
    .insert({ name, slug })
    .select()
    .single();

  if (organizationError || !organization) {
    const duplicate = organizationError?.code === '23505';
    return NextResponse.json(
      { error: duplicate ? 'That organization slug is already in use.' : organizationError?.message || 'Could not create organization.' },
      { status: duplicate ? 409 : 400 }
    );
  }

  const { error: membershipError } = await admin.from('organization_members').insert({
    organization_id: organization.id,
    user_id: user.id,
    role: 'org_admin',
  });

  if (membershipError) {
    // Avoid leaving an organization with no administrator if membership setup fails.
    const { error: rollbackError } = await admin.from('organizations').delete().eq('id', organization.id);
    if (rollbackError) {
      console.error('[org-create] Rollback failed: could not delete orphan organization', { organizationId: organization.id, error: rollbackError.message });
    }
    return NextResponse.json({ error: `Could not add you as organization admin: ${membershipError.message}` }, { status: 500 });
  }

  await logAudit(admin, { organizationId: organization.id, userId: user.id, userEmail: user.email, action: 'organization.create', entityType: 'organization', entityId: organization.id, entityName: organization.name, details: { slug: organization.slug } });
  return NextResponse.json({ organization }, { status: 201 });
}
