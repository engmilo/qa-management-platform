import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, isSandboxUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { logAudit } from '@/lib/audit-log';

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
}

interface OrgMembershipRow {
  role: string;
}


interface MemberOutput {
  userId: string;
  role: string;
  email: string;
  fullName: string;
  isCurrentUser: boolean;
}

export async function PATCH(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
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

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sandboxUser = isSandboxUser(user);
  if (isDemoUser(user) && !sandboxUser) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  let body: { name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 255) {
    return NextResponse.json({ error: 'Enter an organization name up to 255 characters.' }, { status: 400 });
  }

  // Verify caller is org_admin or super_admin in this organization
  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', params.id)
    .eq('user_id', user.id)
    .maybeSingle<OrgMembershipRow>();

  if (membershipError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }
  const membershipRow = membership as OrgMembershipRow;
  if (membershipRow.role !== 'org_admin' && membershipRow.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only organization admins can rename the organization.' }, { status: 403 });
  }

  const { data: org, error: updateError } = await supabase
    .from('organizations')
    .update({ name })
    .eq('id', params.id)
    .select('id, name, slug')
    .maybeSingle();

  if (updateError) {
    return NextResponse.json({ error: 'Could not update organization.' }, { status: 500 });
  }
  if (!org) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }

  await logAudit(supabase, { organizationId: org.id, userId: user.id, userEmail: user.email, action: 'organization.update', entityType: 'organization', entityId: org.id, entityName: org.name, details: { name } });
  return NextResponse.json({ organization: org });
}

export async function POST(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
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
  if (isDemoUser(user)) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  const { data: membership, error: membershipError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', params.id)
      .eq('user_id', user.id)
      .maybeSingle<OrgMembershipRow>();

  if (membershipError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }
  const membershipRow = membership as OrgMembershipRow;
  if (membershipRow.role !== 'org_admin' && membershipRow.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only organization admins can add members.' }, { status: 403 });
  }

  let body: { email?: unknown; role?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const allowedRoles = ['qa_manager', 'qa_engineer', 'developer', 'viewer'] as const;
  const role = typeof body.role === 'string' && allowedRoles.includes(body.role as typeof allowedRoles[number])
    ? body.role as typeof allowedRoles[number]
    : 'qa_engineer';

  if (!email || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address for an existing account.' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const serviceRoleKeyIsPlaceholder = !serviceRoleKey || /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i.test(serviceRoleKey);
  if (!supabaseUrl || serviceRoleKeyIsPlaceholder) {
    return NextResponse.json(
      { error: 'Set a real SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in .env.local, then restart the dev server to load organization members.' },
      { status: 503 }
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id')
    .ilike('email', email)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: 'Could not look up that account.' }, { status: 500 });
  }
  if (!profile) {
    return NextResponse.json({ error: 'No registered account was found for that email. The person must register first.' }, { status: 404 });
  }

  const { data: addedMember, error: addError } = await admin.from('organization_members').insert({
    organization_id: params.id,
    user_id: profile.id,
    role,
  }).select('id').maybeSingle();

  if (addError?.code === '23505') {
    return NextResponse.json({ error: 'That user is already a member of this organization.' }, { status: 409 });
  }
  if (addError || !addedMember) {
    return NextResponse.json({ error: `Could not add the member: ${addError?.message || 'No row inserted'}` }, { status: 500 });
  }

  await logAudit(admin, { organizationId: params.id, userId: user.id, userEmail: user.email, action: 'organization.member_add', entityType: 'organization_member', entityId: addedMember.id, entityName: email, details: { role, addedUserId: profile.id } });
  return NextResponse.json({ member: { email, role } }, { status: 201 });
}

export async function GET(_request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value; },
        set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }); },
        remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: '', ...options }); },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: membership, error: membershipError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', params.id)
      .eq('user_id', user.id)
      .maybeSingle<OrgMembershipRow>();

  if (membershipError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }
  const membershipRow = membership as OrgMembershipRow;
  if (membershipRow.role !== 'org_admin' && membershipRow.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only organization admins can view members.' }, { status: 403 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const serviceRoleKeyIsPlaceholder = !serviceRoleKey || /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i.test(serviceRoleKey);
  if (!supabaseUrl || serviceRoleKeyIsPlaceholder) {
    return NextResponse.json({ error: 'Member management is unavailable: configure a real SUPABASE_SECRET_KEY on the server.' }, { status: 503 });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: rows, error: membersError } = await admin.from('organization_members')
    .select('user_id, role')
    .eq('organization_id', params.id);

  if (membersError) {
    return NextResponse.json({ error: 'Could not load organization members.' }, { status: 500 });
  }

  const memberships = (rows ?? []) as Array<{ user_id: string; role: string }>;
  if (memberships.length === 0) {
    return NextResponse.json({ members: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const { data: profiles, error: profilesError } = await admin.from('profiles')
    .select('id, email, full_name')
    .in('id', memberships.map((item) => item.user_id));

  if (profilesError) {
    return NextResponse.json({ error: 'Could not load member profiles.' }, { status: 500 });
  }

  const profileById = new Map<string, ProfileRow>();
  for (const profile of (profiles ?? []) as ProfileRow[]) {
    profileById.set(profile.id, profile);
  }

  const members = memberships.map((item) => {
    const profile = profileById.get(item.user_id);
    return {
      userId: item.user_id,
      role: item.role,
      email: profile?.email ?? '',
      fullName: profile?.full_name || profile?.email || 'Unknown user',
      isCurrentUser: item.user_id === user.id,
    } as MemberOutput;
  });

  return NextResponse.json({ members }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(request: NextRequest, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value; },
        set(name: string, value: string, options: CookieOptions) { cookieStore.set({ name, value, ...options }); },
        remove(name: string, options: CookieOptions) { cookieStore.set({ name, value: '', ...options }); },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const sandboxUser = isSandboxUser(user);
  if (isDemoUser(user) && !sandboxUser) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  
const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', params.id)
    .eq('user_id', user.id)
    .maybeSingle<OrgMembershipRow>();

  if (membershipError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  if (!membership) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  }
  const membershipRow = membership as OrgMembershipRow;
  if (membershipRow.role !== 'org_admin' && membershipRow.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only organization admins can deactivate members.' }, { status: 403 });
  }

  let body: { userId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  const userId = typeof body.userId === 'string' ? body.userId : '';
  if (!userId) {
    return NextResponse.json({ error: 'A member user ID is required.' }, { status: 400 });
  }
  if (userId === user.id) {
    return NextResponse.json({ error: 'You cannot deactivate your own organization access.' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const serviceRoleKeyIsPlaceholder = !serviceRoleKey || /^(your|example|placeholder|replace|insert|put|change)[-_ ]/i.test(serviceRoleKey);
  if (!supabaseUrl || serviceRoleKeyIsPlaceholder) {
    return NextResponse.json({ error: 'Member management is unavailable: configure a real SUPABASE_SECRET_KEY on the server.' }, { status: 503 });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: target, error: targetError } = await admin
    .from('organization_members')
    .select('user_id, role')
    .eq('organization_id', params.id)
    .eq('user_id', userId)
    .maybeSingle();

  if (targetError) {
    return NextResponse.json({ error: 'Could not look up that organization member.' }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: 'That user is not a member of this organization.' }, { status: 404 });
  }
  const targetRow = target as { user_id: string; role: string };
  if (targetRow.role === 'org_admin' || targetRow.role === 'super_admin') {
    return NextResponse.json({ error: 'Organization administrators cannot be deactivated.' }, { status: 403 });
  }

  const { data: deletedRows, error: deactivateError } = await admin
    .from('organization_members')
    .delete()
    .eq('organization_id', params.id)
    .eq('user_id', userId)
    .select('id');
  if (deactivateError) {
    return NextResponse.json({ error: 'Could not deactivate this organization member.' }, { status: 500 });
  }
  if (!deletedRows || deletedRows.length === 0) {
    return NextResponse.json({ error: 'Member not found or already removed.' }, { status: 404 });
  }

  await logAudit(admin, { organizationId: params.id, userId: user.id, userEmail: user.email, action: 'organization.member_remove', entityType: 'organization_member', entityId: userId, entityName: targetRow.role, details: { removedRole: targetRow.role } });
  return NextResponse.json({ deactivated: true, userId });
}
