import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createHash, randomBytes } from 'crypto';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { isApiKeyAdminForOrganization } from '@/lib/api-key-admin';
import { apiKeyUsabilityError, normalizeApiKeyScopes } from '@/lib/api-key-policy';

interface ApiKeyRow {
  id: string;
  organization_id: string;
  user_id: string | null;
  created_by: string | null;
  name: string | null;
  scopes: string[] | null;
  status: string | null;
  revoked_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  grace_ends_at: string | null;
}

function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function POST(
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

  const { data: oldKeyData, error: fetchError } = await supabase
    .from('api_keys')
    .select(
      'id, organization_id, user_id, created_by, name, scopes, status, revoked_at, expires_at, is_active, grace_ends_at',
    )
    .eq('id', params.id)
    .maybeSingle();

  if (fetchError) {
    console.error('Failed to load API key for rotation', fetchError);
    return NextResponse.json({ error: 'Could not rotate key.' }, { status: 500 });
  }
  if (!oldKeyData) {
    return NextResponse.json({ error: 'Key not found' }, { status: 404 });
  }

  const oldKey = oldKeyData as ApiKeyRow;
  const isAdmin = await isApiKeyAdminForOrganization(
    supabase,
    user.id,
    oldKey.organization_id,
  );
  if (!isAdmin) {
    return NextResponse.json({ error: 'Key not found' }, { status: 404 });
  }

  if ((oldKey.status ?? 'active') !== 'active' || apiKeyUsabilityError(oldKey)) {
    return NextResponse.json(
      { error: 'Key already rotated, revoked, inactive, or expired' },
      { status: 400 },
    );
  }

  const scopes = normalizeApiKeyScopes(oldKey.scopes);
  if (!scopes) {
    return NextResponse.json(
      { error: 'Key has unsupported scopes. Revoke it and create a new key.' },
      { status: 400 },
    );
  }

  const rawNewKey = 'qa_' + randomBytes(24).toString('base64url');
  const keyPrefix = rawNewKey.slice(0, 12);
  const last4 = rawNewKey.slice(-4);
  const graceEndsAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const baseName = (oldKey.name || 'API Key').slice(0, 90);

  const { data: newKey, error: insertError } = await supabase
    .from('api_keys')
    .insert({
      organization_id: oldKey.organization_id,
      user_id: user.id,
      created_by: user.id,
      created_by_email: user.email ?? null,
      name: `${baseName} - rotated`,
      key_hash: hashKey(rawNewKey),
      key_prefix: keyPrefix,
      prefix: keyPrefix,
      key_last4: last4,
      last_4: last4,
      scopes,
      expires_at: oldKey.expires_at,
      status: 'active',
      is_active: true,
      revoked_at: null,
      rotated_from_id: oldKey.id,
    })
    .select('id, name, key_prefix, key_last4, last_4, status, created_at, expires_at')
    .single();

  if (insertError || !newKey) {
    console.error('Failed to create rotated API key', insertError);
    return NextResponse.json({ error: 'Could not create new key' }, { status: 500 });
  }

  const { data: updatedOldKey, error: updateError } = await supabase
    .from('api_keys')
    .update({
      status: 'grace',
      grace_ends_at: graceEndsAt,
      rotated_to_id: newKey.id,
    })
    .eq('id', oldKey.id)
    .eq('organization_id', oldKey.organization_id)
    .eq('status', 'active')
    .is('revoked_at', null)
    .select('id')
    .maybeSingle();

  if (updateError || !updatedOldKey) {
    console.error('Failed to move old API key to grace', { oldKeyId: oldKey.id, newKeyId: newKey.id, organizationId: oldKey.organization_id, error: updateError?.message });
    const { error: deleteError, data: deletedRows } = await supabase
      .from('api_keys')
      .delete()
      .eq('id', newKey.id)
      .eq('organization_id', oldKey.organization_id)
      .select('id');
    if (deleteError || !deletedRows || deletedRows.length === 0) {
      const { data: revokedRows, error: revokeError } = await supabase
        .from('api_keys')
        .update({
          status: 'revoked',
          is_active: false,
          revoked_at: new Date().toISOString(),
        })
        .eq('id', newKey.id)
        .eq('organization_id', oldKey.organization_id)
        .select('id');
      if (revokeError || !revokedRows || revokedRows.length === 0) {
        console.error('CRITICAL: API key rotation double failure - new key may be live with unshown secret', {
          oldKeyId: oldKey.id,
          newKeyId: newKey.id,
          newKeyPrefix: keyPrefix,
          newKeyLast4: last4,
          organizationId: oldKey.organization_id,
          deleteError: deleteError?.message,
          revokeError: revokeError?.message,
        });
        return NextResponse.json(
          { error: 'Rotation failed: old key not moved to grace, and new key could not be deleted or revoked. Manual intervention required.' },
          { status: 500 }
        );
      }
      console.warn('API key rotation: delete failed, but new key revoked as fallback', { newKeyId: newKey.id, organizationId: oldKey.organization_id });
      return NextResponse.json({ error: 'Could not update old key to grace; new key has been revoked.' }, { status: 500 });
    }
    return NextResponse.json({ error: 'Could not update old key to grace; new key has been deleted.' }, { status: 500 });
  }

  const { error: auditError } = await supabase.from('api_key_audit_log').insert({
    organization_id: oldKey.organization_id,
    user_id: user.id,
    api_key_id: oldKey.id,
    action: 'rotated',
    old_key_id: oldKey.id,
    new_key_id: newKey.id,
    details: {
      grace_ends_at: graceEndsAt,
    },
  });
  if (auditError) {
    console.error('Failed to write API key rotation audit log', { action: 'rotated', organizationId: oldKey.organization_id, oldKeyId: oldKey.id, newKeyId: newKey.id, error: auditError.message });
  }

  return NextResponse.json(
    {
      new_key: rawNewKey,
      new_key_id: newKey.id,
      new_key_prefix: keyPrefix,
      new_key_last_4: last4,
      old_key_id: oldKey.id,
      old_key_status: 'grace',
      grace_ends_at: graceEndsAt,
      expires_at: oldKey.expires_at,
    },
    { status: 201 },
  );
}
