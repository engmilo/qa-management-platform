import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/env-validation', () => ({
  validateEnvVarsSafe: () => ({ valid: true, error: '' }),
}));

vi.mock('./ratelimit-redis', () => ({
  checkApiKeyRateLimit: vi.fn(),
}));

import { validateApiKey } from './api-key-auth';
import { checkApiKeyRateLimit } from './ratelimit-redis';

const mockCheckApiKeyRateLimit = vi.mocked(checkApiKeyRateLimit);

const apiKeyRow = {
  id: 'key-1',
  organization_id: 'org-1',
  name: 'Test key',
  key_prefix: 'qa_test',
  scopes: ['suites:read'],
  is_active: true,
  created_by_email: 'admin@example.com',
  expires_at: null,
  revoked_at: null,
  status: 'active',
  grace_ends_at: null,
};

function request() {
  return new Request(
    'https://app.example.com/api/test-suites/123e4567-e89b-12d3-a456-426614174000/cases',
    {
      method: 'GET',
      headers: { 'x-api-key': 'qa_test' },
    },
  );
}

describe('validateApiKey', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'secret-key');
    vi.stubEnv('NODE_ENV', 'test');

    fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [apiKeyRow] })
      .mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);

    mockCheckApiKeyRateLimit.mockResolvedValue({
      allowed: true,
      retryAfter: 0,
    } as Awaited<ReturnType<typeof checkApiKeyRateLimit>>);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('accepts a valid key, uses the secret-key fallback, and rate limits by normalized operation', async () => {
    const result = await validateApiKey(request());

    expect(result).toMatchObject({
      valid: true,
      organization_id: 'org-1',
      scopes: ['suites:read'],
      status: 200,
      retryAfter: 0,
    });
    expect(mockCheckApiKeyRateLimit).toHaveBeenCalledWith(
      'key-1',
      'org-1',
      'GET /api/test-suites/:id/cases',
    );
    expect(fetchMock.mock.calls[0][1].headers.apikey).toBe('secret-key');
  });

  it('returns 429 and retryAfter when the key is rate limited', async () => {
    mockCheckApiKeyRateLimit.mockResolvedValue({
      allowed: false,
      retryAfter: 37,
    } as Awaited<ReturnType<typeof checkApiKeyRateLimit>>);

    const result = await validateApiKey(request());

    expect(result).toMatchObject({
      valid: false,
      status: 429,
      retryAfter: 37,
    });
    expect(result.error).toContain('Rate limit exceeded');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 503 in production when rate limiting is unavailable', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    mockCheckApiKeyRateLimit.mockRejectedValue(new Error('Redis unavailable'));

    const result = await validateApiKey(request());

    expect(result).toMatchObject({
      valid: false,
      status: 503,
      error: 'Rate limiting unavailable',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 503 when server Supabase config is missing', async () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', '');

    const result = await validateApiKey(request());

    expect(result).toMatchObject({
      valid: false,
      status: 503,
      error: 'Server missing Supabase config',
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockCheckApiKeyRateLimit).not.toHaveBeenCalled();
  });
});
