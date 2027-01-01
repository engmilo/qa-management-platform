import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { isApiKeyAdminForOrganization } from '@/lib/api-key-admin';
import { logAudit } from '@/lib/audit-log';

export async function DELETE(
  _req: NextRequest,
  { params: paramsPromise }: { params: Promise<{ id: string }> },
) {
  const params = await paramsPromise;
  const supabase = createRouteSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (isDemoUser(user)) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }

  const { data: key, error: fetchError } = await supabase
    .from('api_keys')
    .select('id, organization_id, revoked_at, status, name')
    .eq('id', params.id)
    .maybeSingle();

  if (fetchError) {
    console.error('Failed to load API key for revoke', fetchError);
    return NextResponse.json({ error: 'Could not revoke API key.' }, { status: 500 });
  }
  if (!key) {
    return NextResponse.json({ error: 'Key not found or already revoked.' }, { status: 404 });
  }

  const isAdmin = await isApiKeyAdminForOrganization(
    supabase,
    user.id,
    key.organization_id as string,
  );
  if (!isAdmin) {
    return NextResponse.json({ error: 'Key not found or already revoked.' }, { status: 404 });
  }

  const { data, error } = await supabase
    .from('api_keys')
    .update({
      revoked_at: new Date().toISOString(),
      is_active: false,
      status: 'revoked',
    })
    .eq('id', params.id)
    .eq('organization_id', key.organization_id)
    .is('revoked_at', null)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Failed to revoke API key', error);
    return NextResponse.json({ error: 'Could not revoke API key.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Key not found or already revoked.' }, { status: 404 });
  }

  await logAudit(supabase, {
    organizationId: key.organization_id,
    userId: user.id,
    userEmail: user.email,
    action: 'api_key.revoke',
    entityType: 'api_key',
    entityId: params.id,
    entityName: key.name,
    details: {},
  });

  return NextResponse.json({ revoked: true });
}
