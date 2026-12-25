import { createHash } from 'crypto';
import { validateEnvVarsSafe } from '@/lib/supabase/env-validation';
import {
  apiKeyUsabilityError,
  filterApiKeyScopes,
  hasApiKeyScope,
  type ApiKeyScope,
} from './api-key-policy';
import { checkApiKeyRateLimit as redisCheckApiKeyRateLimit } from './ratelimit-redis';

interface ApiKeyRow {
  id: string;
  organization_id: string;
  user_id?: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  is_active: boolean;
  created_by_email: string;
  expires_at: string | null;
  revoked_at: string | null;
  status: string | null;
  grace_ends_at: string | null;
}

interface ValidateApiKeyResult {
  valid: boolean;
  organization_id: string | null;
  apiKey: (Omit<ApiKeyRow, 'scopes'> & { scopes: ApiKeyScope[] }) | null;
  scopes: ApiKeyScope[];
  error: string | null;
  status: number;
  retryAfter: number;
}

function invalid(error: string, status = 401, retryAfter = 0): ValidateApiKeyResult {
  return { valid: false, organization_id: null, apiKey: null, scopes: [], error, status, retryAfter };
}

export async function validateApiKey(req: Request): Promise<ValidateApiKeyResult> {
  const envValidation = validateEnvVarsSafe();
  if (!envValidation.valid) return invalid(envValidation.error, 503);

  const header = req.headers.get('x-api-key') || req.headers.get('X-API-Key') || '';
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const key = (header || bearer || '').trim();
  if (!key || !key.startsWith('qa_')) return invalid('Missing API key');

  const keyHash = createHash('sha256').update(key).digest('hex');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceKey) return invalid('Server missing Supabase config', 503);

  const select =
    'id,organization_id,name,key_prefix,scopes,is_active,created_by_email,expires_at,revoked_at,status,grace_ends_at';
  const res = await fetch(
    `${url}/rest/v1/api_keys?key_hash=eq.${keyHash}&is_active=eq.true&revoked_at=is.null&select=${select}`,
    {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: 'no-store',
    },
  );
  if (!res.ok) return invalid('Invalid or revoked API key');

  const rows = (await res.json().catch(() => [])) as ApiKeyRow[];
  const data = rows?.[0];
  if (!data) return invalid('Invalid or revoked API key');

  const usabilityError = apiKeyUsabilityError(data);
  if (usabilityError) return invalid(usabilityError);

  const scopes = filterApiKeyScopes(data.scopes);
  if (scopes.length === 0) return invalid('Invalid or revoked API key');

  const operation = `${req.method} ${new URL(req.url).pathname.replace(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
    ':id',
  )}`;

  try {
    const rateLimit = await redisCheckApiKeyRateLimit(data.id, data.organization_id, operation);
    if (!rateLimit.allowed) {
      return invalid('Rate limit exceeded. Please retry later.', 429, rateLimit.retryAfter);
    }
  } catch {
    if (process.env.NODE_ENV === 'production') {
      return invalid('Rate limiting unavailable', 503);
    }
  }

  fetch(`${url}/rest/v1/api_keys?id=eq.${data.id}`, {
    method: 'PATCH',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ last_used_at: new Date().toISOString() }),
  }).catch(() => {});

  return {
    valid: true,
    organization_id: data.organization_id,
    apiKey: { ...data, scopes },
    scopes,
    error: null,
    status: 200,
    retryAfter: 0,
  };
}

export function hasScope(scopes: string[], required: string): boolean {
  return hasApiKeyScope(scopes, required);
}

export async function checkApiKeyRateLimit(
  keyId: string | undefined,
  orgId: string,
  operation: string,
): Promise<{ allowed: boolean; retryAfter: number }> {
  if (!keyId) return { allowed: true, retryAfter: 0 };
  const result = await redisCheckApiKeyRateLimit(keyId, orgId, operation);
  return { allowed: result.allowed, retryAfter: result.retryAfter };
}
