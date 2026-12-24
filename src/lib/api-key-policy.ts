export const API_KEY_SCOPES = [
  'runs:read',
  'runs:write',
  'suites:read',
  'suites:write',
  'cases:read',
  'cases:write',
] as const;

export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

const API_KEY_SCOPE_SET = new Set<string>(API_KEY_SCOPES);

export function isApiKeyScope(value: unknown): value is ApiKeyScope {
  return typeof value === 'string' && API_KEY_SCOPE_SET.has(value);
}

export function normalizeApiKeyScopes(input: unknown): ApiKeyScope[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > API_KEY_SCOPES.length) {
    return null;
  }

  const scopes: ApiKeyScope[] = [];
  for (const value of input) {
    if (!isApiKeyScope(value)) return null;
    if (!scopes.includes(value)) scopes.push(value);
  }

  return scopes.length > 0 ? scopes : null;
}

export function filterApiKeyScopes(input: unknown): ApiKeyScope[] {
  if (!Array.isArray(input)) return [];

  const scopes: ApiKeyScope[] = [];
  for (const value of input) {
    if (isApiKeyScope(value) && !scopes.includes(value)) scopes.push(value);
  }
  return scopes;
}

export interface ApiKeyUsabilityRow {
  is_active?: boolean | null;
  revoked_at?: string | null;
  expires_at?: string | null;
  status?: string | null;
  grace_ends_at?: string | null;
}

export function apiKeyUsabilityError(
  row: ApiKeyUsabilityRow,
  now: Date = new Date(),
): string | null {
  if (!row.is_active || row.revoked_at) return 'Invalid or revoked API key';

  if (row.expires_at) {
    const expiresAt = new Date(row.expires_at).getTime();
    if (!Number.isFinite(expiresAt) || expiresAt <= now.getTime()) {
      return 'API key expired';
    }
  }

  const status = row.status ?? 'active';
  if (status === 'active') return null;

  if (status === 'grace' && row.grace_ends_at) {
    const graceEndsAt = new Date(row.grace_ends_at).getTime();
    if (Number.isFinite(graceEndsAt) && graceEndsAt > now.getTime()) return null;
  }

  return 'Invalid or revoked API key';
}

export function hasApiKeyScope(scopes: unknown, required: string): boolean {
  return isApiKeyScope(required) && filterApiKeyScopes(scopes).includes(required);
}
