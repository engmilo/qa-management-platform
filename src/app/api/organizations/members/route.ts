import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, isSandboxUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { createClient } from '@supabase/supabase-js';
import { logAudit } from '@/lib/audit-log';

interface MembershipRow {
  organization_id: string;
  role: string;
  user_id: string;
}

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
}

interface MemberOutput {
  user_id: string;
  organization_id: string;
  role: string;
  full_name: string | null;
  email: string | null;
  displayName: string;
}

export async function GET(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // 1. Orgs this user belongs to — anon client, RLS-safe
  const { data: myMemberships, error: myMembershipsError } = await supabase.from('organization_members').select('organization_id, role').eq('user_id', user.id);
  if (myMembershipsError) {
    return NextResponse.json({ error: 'Could not load your organization memberships.' }, { status: 500 });
  }
  const orgIds = [...new Set((myMemberships ?? []).map((m) => m.organization_id))];
  const adminOrgIds = new Set((myMemberships ?? []).filter((m) => ['org_admin', 'super_admin'].includes(m.role)).map((m) => m.organization_id));
  if (!orgIds.length) return NextResponse.json({ members: [] });

  const requestedOrganizationId = request.nextUrl.searchParams.get('organization_id')?.trim() || '';
  if (requestedOrganizationId && !orgIds.includes(requestedOrganizationId)) {
    return NextResponse.json({ error: 'You do not belong to this organization.' }, { status: 403 });
  }
  const scopedOrgIds = requestedOrganizationId ? [requestedOrganizationId] : orgIds;

  // 2. Members in the requested organization, or all caller organizations when unscoped
  const { data: members, error: membersError } = await supabase.from('organization_members').select('user_id, organization_id, role').in('organization_id', scopedOrgIds);
  if (membersError) {
    return NextResponse.json({ error: 'Could not load organization members.' }, { status: 500 });
  }
  const userIds = [...new Set((members ?? []).map((m) => m.user_id))];
  if (!userIds.length) return NextResponse.json({ members: [] });

  // 3. Names — try service-role first (bypasses profiles RLS, same as organizations POST)
  //    Falls back to anon profiles query if no service key.
  const nameById = new Map<string, { full_name: string | null; email: string | null }>();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  let usedAdmin = false;

  if (supabaseUrl && serviceKey) {
    try {
      const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      // Profiles first
      const { data: profiles, error: profilesError } = await admin.from('profiles').select('id, email, full_name').in('id', userIds);
      if (profilesError) {
        console.error('[members GET] Admin profiles query failed', { error: profilesError.message });
      } else {
        (profiles ?? []).forEach((p: ProfileRow) => nameById.set(p.id, { full_name: p.full_name ?? null, email: p.email ?? null }));
      }
      // Auth metadata as backup — this is where "Zam..." in your header comes from
      // even if no profiles row exists
      const missingName = userIds.some((id) => !nameById.get(id)?.full_name);
      if (missingName) {
        for (let page = 1; page <= 50; page++) {
          const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page, perPage: 100 });
          if (listError) {
            console.error('[members GET] Admin listUsers failed', { page, error: listError.message });
            break;
          }
          const users = listed?.users ?? [];
          users.forEach((u) => {
            if (!userIds.includes(u.id)) return;
            const existing = nameById.get(u.id);
            const metaName = u.user_metadata?.full_name || u.user_metadata?.name || null;
            if (!existing || !existing.full_name) {
              nameById.set(u.id, { full_name: metaName || existing?.full_name || null, email: u.email || existing?.email || null });
            }
          });
          if (users.length < 100) break;
        }
      }
      usedAdmin = true;
    } catch (err) {
      console.error('[members GET] Admin client error', { error: err instanceof Error ? err.message : 'Unknown error' });
    }
  }

  if (!usedAdmin) {
    const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id, email, full_name').in('id', userIds);
    if (profilesError) {
      return NextResponse.json({ error: 'Could not load member profiles.' }, { status: 500 });
    }
    (profiles ?? []).forEach((p: ProfileRow) => nameById.set(p.id, { full_name: p.full_name ?? null, email: p.email ?? null }));
  }

  const out = (members ?? []).map((m: MembershipRow) => {
    const p = nameById.get(m.user_id);
    const canSeeEmail = m.user_id === user.id || adminOrgIds.has(m.organization_id);
    const email = canSeeEmail ? p?.email || null : null;
    return {
      user_id: m.user_id,
      organization_id: m.organization_id,
      role: m.role,
      full_name: p?.full_name || null,
      email,
      displayName: p?.full_name || email || 'Assigned',
    } as MemberOutput;
  });

  return NextResponse.json({ members: out });
}

export async function POST(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const sandboxUser = isSandboxUser(user);
  if (isDemoUser(user) && !sandboxUser) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  let body: { email?: unknown; role?: unknown; organization_id?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role = typeof body.role === 'string' ? body.role : 'qa_engineer';
  const allowed = ['org_admin', 'qa_manager', 'qa_engineer', 'developer', 'viewer'];
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (!allowed.includes(role)) {
    return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
  }

  // Which org? Use body organization_id if given, otherwise first org where you are admin, otherwise your first org.
  const { data: myMemberships, error: myMembershipsError } = await supabase
    .from('organization_members')
    .select('organization_id, role')
    .eq('user_id', user.id);
  if (myMembershipsError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  if (!myMemberships?.length) {
    return NextResponse.json({ error: 'You do not belong to an organization.' }, { status: 403 });
  }
  const orgIdFromBody = typeof body.organization_id === 'string' ? body.organization_id : '';
  const firstAdminOrg = (myMemberships as MembershipRow[]).find((m) => ['org_admin', 'super_admin'].includes(m.role))?.organization_id;
  const organizationId = orgIdFromBody !== ''
    || firstAdminOrg !== undefined
      ? orgIdFromBody !== '' ? orgIdFromBody : firstAdminOrg
      : ((myMemberships as MembershipRow[])[0]?.organization_id ?? '');

  const isAdmin = (myMemberships as MembershipRow[]).some((m) => m.organization_id === organizationId && ['org_admin', 'super_admin'].includes(m.role));
  if (!isAdmin) {
    return NextResponse.json({ error: 'Only org admins can invite members.' }, { status: 403 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Invite is unavailable: configure SUPABASE_SECRET_KEY on the server.' }, { status: 503 });
  }
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Lookup target in profiles
  let target: { id: string; email: string | null; full_name: string | null } | null = null;
  const escapedEmail = email.replace(/[%_\\]/g, '\\$&');
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, email, full_name')
    .ilike('email', escapedEmail)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json({ error: 'Could not look up that account.' }, { status: 500 });
  }
  if (profile) target = profile as { id: string; email: string | null; full_name: string | null };

  // Fallback: exists in Auth but no profiles row yet -> bootstrap profiles
  if (!target) {
    let authUser;
    for (let page = 1; page <= 50; page++) {
      const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page, perPage: 100 });
      if (listError) {
        console.error('[members POST] Admin listUsers failed', { page, error: listError.message });
        break;
      }
      const users = listed?.users ?? [];
      authUser = users.find((u) => (u.email?.toLowerCase() || '') === email);
      if (authUser || users.length < 100) break;
    }
    if (authUser) {
      const fullName = String(authUser.user_metadata?.full_name || authUser.user_metadata?.display_name || authUser.user_metadata?.name || email.split('@')[0] || 'Member').trim();
      const { error: upsertError } = await admin.from('profiles').upsert({ id: authUser.id, email: authUser.email ?? null, full_name: fullName }, { onConflict: 'id' });
      if (upsertError) {
        return NextResponse.json({ error: 'Could not create profile for user.' }, { status: 500 });
      }
      target = { id: authUser.id, email: authUser.email ?? null, full_name: fullName };
    }
  }

  if (!target) {
    return NextResponse.json({ error: 'User must be registered.' }, { status: 404 });
  }

  const { data: existing, error: existingError } = await admin
    .from('organization_members')
    .select('id')
    .eq('organization_id', organizationId)
    .eq('user_id', target.id)
    .maybeSingle();
  if (existingError) {
    return NextResponse.json({ error: 'Could not check existing membership.' }, { status: 500 });
  }
  if (existing) {
    return NextResponse.json({ error: 'User is already a member.' }, { status: 409 });
  }

  const { data: insertedMember, error: insertError } = await admin
    .from('organization_members')
    .insert({ organization_id: organizationId, user_id: target.id, role })
    .select('id')
    .maybeSingle();
  if (insertError || !insertedMember) {
    return NextResponse.json({ error: `Could not invite: ${insertError?.message || 'No row inserted'}` }, { status: 500 });
  }

  await logAudit(admin, { organizationId: organizationId, userId: user.id, userEmail: user.email, action: 'organization.member_invite', entityType: 'organization_member', entityId: insertedMember.id, entityName: email, details: { role, invitedUserId: target.id } });
  return NextResponse.json({ member: { user_id: target.id, email: target.email, full_name: target.full_name, role, organization_id: organizationId } }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const sandboxUser = isSandboxUser(user);
  if (isDemoUser(user) && !sandboxUser) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const userId = typeof body.user_id === 'string' ? body.user_id : '';
  const role = typeof body.role === 'string' ? body.role : '';
  const organizationId = typeof body.organization_id === 'string' ? body.organization_id : '';
  const allowed = ['org_admin', 'qa_manager', 'qa_engineer', 'developer', 'viewer'];
  if (!userId || !organizationId || !allowed.includes(role)) {
    return NextResponse.json({ error: 'Invalid user, organization, or role.' }, { status: 400 });
  }

  const { data: myMemberships, error: myMembershipsError } = await supabase.from('organization_members').select('user_id, organization_id, role').eq('user_id', user.id);
  if (myMembershipsError) {
    return NextResponse.json({ error: 'Could not verify your organization access.' }, { status: 500 });
  }
  const isAdmin = (myMemberships ?? []).some((m: MembershipRow) => m.organization_id === organizationId && ['org_admin', 'super_admin'].includes(m.role));
  if (!isAdmin) return NextResponse.json({ error: 'Only org admins can change roles.' }, { status: 403 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return NextResponse.json({ error: 'Role change unavailable: configure SUPABASE_SECRET_KEY.' }, { status: 503 });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: target, error: targetError } = await admin
    .from('organization_members')
    .select('user_id, role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .maybeSingle();
  if (targetError) return NextResponse.json({ error: 'Could not look up that organization member.' }, { status: 500 });
  if (!target) return NextResponse.json({ error: 'That user is not a member of this organization.' }, { status: 404 });
  const targetRow = target as { user_id: string; role: string };

  if (userId === user.id && role !== targetRow.role) {
    return NextResponse.json({ error: 'You cannot change your own role.' }, { status: 400 });
  }
  const callerRole = (myMemberships ?? []).find((m: MembershipRow) => m.organization_id === organizationId)?.role;
  if (targetRow.role === 'super_admin' && callerRole !== 'super_admin') {
    return NextResponse.json({ error: 'Only a super admin can change a super admin role.' }, { status: 403 });
  }
  const adminRoles = ['org_admin', 'super_admin'];
  if (adminRoles.includes(targetRow.role) && !adminRoles.includes(role)) {
    const { count, error: countError } = await admin
      .from('organization_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .in('role', adminRoles);
    if (countError) return NextResponse.json({ error: 'Could not verify organization admins.' }, { status: 500 });
    if ((count ?? 0) <= 1) {
      return NextResponse.json({ error: 'Cannot demote the last organization admin.' }, { status: 403 });
    }
  }

  const { data: updatedRows, error: updateError } = await admin.from('organization_members').update({ role }).eq('organization_id', organizationId).eq('user_id', userId).select('id');
  if (updateError) return NextResponse.json({ error: `Could not change role: ${updateError.message}` }, { status: 500 });
  if (!updatedRows || updatedRows.length === 0) {
    return NextResponse.json({ error: 'Member not found or role unchanged.' }, { status: 404 });
  }

  await logAudit(admin, { organizationId: organizationId, userId: user.id, userEmail: user.email, action: 'organization.member_role_change', entityType: 'organization_member', entityId: userId, entityName: targetRow.role, details: { oldRole: targetRow.role, newRole: role } });
  return NextResponse.json({ ok: true });
}