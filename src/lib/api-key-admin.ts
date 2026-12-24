import type { SupabaseClient } from '@supabase/supabase-js';

export const API_KEY_ADMIN_ROLES = ['org_admin', 'super_admin'] as const;

type ResolveResult =
  | { organizationId: string }
  | { error: string; status: number };

export async function resolveApiKeyAdminOrganization(
  supabase: SupabaseClient,
  userId: string,
  requestedOrganizationId?: string | null,
): Promise<ResolveResult> {
  const { data, error } = await supabase
    .from('organization_members')
    .select('organization_id, role')
    .eq('user_id', userId)
    .in('role', [...API_KEY_ADMIN_ROLES]);

  if (error) return { error: 'Could not verify organization access.', status: 500 };

  const memberships = data ?? [];
  if (requestedOrganizationId) {
    const match = memberships.find(
      (membership) => membership.organization_id === requestedOrganizationId,
    );
    return match
      ? { organizationId: match.organization_id as string }
      : { error: 'Forbidden: Org Admin only', status: 403 };
  }

  if (memberships.length === 0) {
    return { error: 'Forbidden: Org Admin only', status: 403 };
  }
  if (memberships.length > 1) {
    return {
      error: 'Multiple admin organizations found. Specify organization_id.',
      status: 409,
    };
  }

  return { organizationId: memberships[0].organization_id as string };
}

export async function isApiKeyAdminForOrganization(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .in('role', [...API_KEY_ADMIN_ROLES])
    .maybeSingle();

  return !error && !!data;
}
