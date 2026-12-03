// src/lib/api-key-auth.ts — v3 with scopes
// REQ-PROD-002 TC-PROD-010 — returns scopes so Delete Suite can enforce 403
import { createHash } from 'crypto';
import { validateEnvVarsSafe } from '@/lib/supabase/env-validation';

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
}

interface ValidateApiKeyResult {
  valid: boolean;
  organization_id: string | null;
  apiKey: ApiKeyRow | null;
  scopes: string[];
  error: string | null;
}

export async function validateApiKey(req: Request): Promise<ValidateApiKeyResult> {
  // Validate Supabase env vars at startup to prevent cascading failures
  const envValidation = validateEnvVarsSafe();
  if (!envValidation.valid) {
    return { valid: false, organization_id: null, apiKey: null, scopes: [], error: envValidation.error };
  }

  const header = req.headers.get('x-api-key') || req.headers.get('X-API-Key') || '';
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const key = (header || bearer || '').trim();
  if (!key || !key.startsWith('qa_')) {
    return { valid: false, organization_id: null, apiKey: null, scopes: [], error: 'Missing API key' };
  }
  const keyHash = createHash('sha256').update(key).digest('hex');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !serviceKey) {
    return { valid: false, organization_id: null, apiKey: null, scopes: [], error: 'Server missing Supabase config' };
  }
  // Include scopes in select — needed for TC-PROD-010
  const res = await fetch(`${url}/rest/v1/api_keys?key_hash=eq.${keyHash}&is_active=eq.true&revoked_at=is.null&revoked_at=is.null&select=id,organization_id,name,key_prefix,scopes,is_active,created_by_email,expires_at`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    cache: 'no-store',
  });
  if (!res.ok) return { valid: false, organization_id: null, apiKey: null, scopes: [], error: 'Invalid or revoked API key' };
  const rows = (await res.json().catch(() => [])) as ApiKeyRow[];
  const data = rows?.[0];
  if (!data) return { valid: false, organization_id: null, apiKey: null, scopes: [], error: 'Invalid or revoked API key' };
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
    return { valid: false, organization_id: null, apiKey: null, scopes: [], error: 'API key expired' };
  }
  fetch(`${url}/rest/v1/api_keys?id=eq.${data.id}`, {
    method: 'PATCH',
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ last_used_at: new Date().toISOString() }),
  }).catch(() => {});
  return { valid: true, organization_id: data.organization_id, apiKey: data, scopes: data.scopes || [], error: null };
}

// Helper: does this key have the required scope?
export function hasScope(scopes: string[], required: string): boolean {
  return scopes.includes(required) || scopes.includes('*') || scopes.includes('admin');
}

// Simple in-memory rate limiter (replace with Redis in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkApiKeyRateLimit(keyId: string | undefined, orgId: string, operation: string): { allowed: boolean; retryAfter: number } {
  if (!keyId) return { allowed: true, retryAfter: 0 };

  const key = `${orgId}:${keyId}:${operation}`;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 60; // 60 requests per minute

  const existing = rateLimitStore.get(key);
  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfter = Math.ceil((existing.resetAt - now) / 1000);
    return { allowed: false, retryAfter };
  }

  existing.count++;
  return { allowed: true, retryAfter: 0 };
}
