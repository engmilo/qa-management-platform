import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

const SANDBOX_TTL_MS = 24 * 60 * 60 * 1000;
const CLEANUP_THROTTLE_MS = 15 * 60 * 1000;
let lastCleanupStartedAt = 0;

export interface SandboxDemoCredentials {
  email: string;
  password: string;
  userId: string;
  organizationId: string | null;
}

async function cleanupExpiredSandboxes(service: SupabaseClient): Promise<void> {
  const cutoff = new Date(Date.now() - SANDBOX_TTL_MS).toISOString();
  await service
    .from('comments')
    .delete()
    .like('author_email', 'sandbox+%@anonmilo.org')
    .lt('created_at', cutoff);

  const { data: organizations } = await service
    .from('organizations')
    .select('id')
    .like('slug', 'sandbox-%')
    .lt('created_at', cutoff)
    .limit(10);

  for (const organization of (organizations ?? []) as Array<{ id: string }>) {
    const { data: members } = await service
      .from('organization_members')
      .select('user_id')
      .eq('organization_id', organization.id);
    const { error } = await service.from('organizations').delete().eq('id', organization.id);
    if (error) continue;
    for (const member of (members ?? []) as Array<{ user_id: string }>) {
      await service.from('profiles').delete().eq('id', member.user_id);
      await service.auth.admin.deleteUser(member.user_id);
    }
  }

  // Also remove expired sandbox users who never created an organization.
  const { data: listed, error: listError } = await service.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) return;

  const expiredUsers = (listed?.users ?? []).filter((user) => {
    const email = user.email?.toLowerCase() ?? '';
    return email.startsWith('sandbox+')
      && email.endsWith('@anonmilo.org')
      && Boolean(user.created_at)
      && user.created_at < cutoff;
  }).slice(0, 10);

  for (const user of expiredUsers) {
    const { data: memberships } = await service
      .from('organization_members')
      .select('organization_id')
      .eq('user_id', user.id);
    const organizationIds = ((memberships ?? []) as Array<{ organization_id: string }>)
      .map((membership) => membership.organization_id);

    if (organizationIds.length > 0) {
      const { data: sandboxOrganizations } = await service
        .from('organizations')
        .select('id, slug')
        .in('id', organizationIds);
      for (const organization of (sandboxOrganizations ?? []) as Array<{ id: string; slug: string }>) {
        if (organization.slug.startsWith('sandbox-')) {
          await service.from('organizations').delete().eq('id', organization.id);
        }
      }
    }

    await service.from('profiles').delete().eq('id', user.id);
    await service.auth.admin.deleteUser(user.id);
  }
}

export async function createSandboxDemo(
  service: SupabaseClient
): Promise<SandboxDemoCredentials> {
  const now = Date.now();
  if (now - lastCleanupStartedAt > CLEANUP_THROTTLE_MS) {
    lastCleanupStartedAt = now;
    void cleanupExpiredSandboxes(service).catch(() => undefined);
  }

  const sandboxId = randomUUID();
  const email = `sandbox+${sandboxId}@anonmilo.org`;
  const password = `${randomUUID()}Aa1!`;
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: 'Sandbox User',
      sandbox: true,
      sandbox_created_at: new Date().toISOString(),
    },
  });
  if (createError || !created.user) {
    throw new Error(createError?.message || 'Could not create sandbox user.');
  }

  const userId = created.user.id;
  try {
    const { error: profileError } = await service.from('profiles').upsert(
      { id: userId, email, full_name: 'Sandbox User' },
      { onConflict: 'id' }
    );
    if (profileError) throw new Error(profileError.message);

    // Intentionally empty. The user creates the organization and project.
    return { email, password, userId, organizationId: null };
  } catch (error) {
    const { error: profileDeleteError } = await service.from('profiles').delete().eq('id', userId);
    if (profileDeleteError) console.error('[sandbox-demo] Rollback profile delete failed:', profileDeleteError.message);
    const { error: userDeleteError } = await service.auth.admin.deleteUser(userId);
    if (userDeleteError) console.error('[sandbox-demo] Rollback user delete failed:', userDeleteError.message);
    throw error;
  }
}
