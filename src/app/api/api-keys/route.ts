import { NextRequest, NextResponse } from 'next/server';
import { isDemoUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { createHash, randomBytes } from 'crypto';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { resolveApiKeyAdminOrganization } from '@/lib/api-key-admin';
import { normalizeApiKeyScopes } from '@/lib/api-key-policy';
import { logAudit } from '@/lib/audit-log';

function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function GET(req: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const resolved = await resolveApiKeyAdminOrganization(
    supabase,
    user.id,
    req.nextUrl.searchParams.get('organization_id'),
  );
  if ('error' in resolved) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status });
  }

  const { data, error } = await supabase
    .from('api_keys')
    .select(
      'id, organization_id, name, key_prefix, key_last4, scopes, created_at, expires_at, revoked_at, created_by, created_by_email, status, is_active',
    )
    .eq('organization_id', resolved.organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to list API keys', error);
    return NextResponse.json({ error: 'Could not list API keys.' }, { status: 500 });
  }

  return NextResponse.json({ apiKeys: data ?? [] });
}

export async function POST(req: NextRequest) {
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

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const requestedOrganizationId =
    typeof body.organization_id === 'string' ? body.organization_id : null;
  const resolved = await resolveApiKeyAdminOrganization(
    supabase,
    user.id,
    requestedOrganizationId,
  );
  if ('error' in resolved) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) {
    return NextResponse.json(
      { error: 'Key name is required and must be 100 characters or fewer.' },
      { status: 400 },
    );
  }

  const scopes = normalizeApiKeyScopes(body.scopes);
  if (!scopes) {
    return NextResponse.json({ error: 'Pick at least one supported scope.' }, { status: 400 });
  }

  let expiresAt: string | null = null;
  if (body.expires_at !== undefined && body.expires_at !== null) {
    if (typeof body.expires_at !== 'string') {
      return NextResponse.json({ error: 'Invalid expiry date.' }, { status: 400 });
    }
    const expiry = new Date(body.expires_at);
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= Date.now()) {
      return NextResponse.json({ error: 'Expiry date must be in the future.' }, { status: 400 });
    }
    expiresAt = expiry.toISOString();
  }

  const value = 'qa_' + randomBytes(24).toString('base64url');
  const keyPrefix = value.slice(0, 12);
  const keyLast4 = value.slice(-4);

  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      organization_id: resolved.organizationId,
      user_id: user.id,
      created_by: user.id,
      created_by_email: user.email ?? null,
      name,
      key_hash: hashKey(value),
      key_prefix: keyPrefix,
      prefix: keyPrefix,
      key_last4: keyLast4,
      last_4: keyLast4,
      scopes,
      expires_at: expiresAt,
      status: 'active',
      is_active: true,
      revoked_at: null,
    })
    .select(
      'id, organization_id, name, key_prefix, key_last4, scopes, created_at, expires_at, status',
    )
    .single();

  if (error) {
    console.error('Failed to create API key', error);
    return NextResponse.json({ error: 'Could not create API key.' }, { status: 500 });
  }

  await logAudit(supabase, {
    organizationId: resolved.organizationId,
    userId: user.id,
    userEmail: user.email,
    action: 'api_key.create',
    entityType: 'api_key',
    entityId: data.id,
    entityName: data.name,
    details: { scopes: data.scopes },
  });

  return NextResponse.json({ apiKey: { ...data, value }, value }, { status: 201 });
}
