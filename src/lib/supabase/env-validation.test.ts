import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { validateEnvVarsSafe, type EnvValidationResult } from './env-validation';

function assertInvalid(result: EnvValidationResult, expectedMessage: string) {
  expect(result.valid).toBe(false);
  if (!result.valid) {
    expect(result.error).toContain(expectedMessage);
  }
}

function assertValid(result: EnvValidationResult) {
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.supabaseUrl).toBeDefined();
    expect(result.serviceKey).toBeDefined();
  }
}

describe('validateEnvVarsSafe', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns valid=false when NEXT_PUBLIC_SUPABASE_URL is missing', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'Missing NEXT_PUBLIC_SUPABASE_URL');
  });

  it('returns valid=false when NEXT_PUBLIC_SUPABASE_URL is invalid', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'not-a-valid-url';
    process.env.SUPABASE_SECRET_KEY = 'valid-secret-key';

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'Invalid NEXT_PUBLIC_SUPABASE_URL');
  });

  it('returns valid=false when NEXT_PUBLIC_SUPABASE_URL has CRLF', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co\r';
    process.env.SUPABASE_SECRET_KEY = 'valid-secret-key';

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'carriage return');
  });

  it('returns valid=false when NEXT_PUBLIC_SUPABASE_URL is not HTTPS', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://test.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'valid-secret-key';

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'must use HTTPS');
  });

  it('returns valid=false when service key is missing', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'Missing SUPABASE_SECRET_KEY');
  });

  it('returns valid=false when service key is a placeholder', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'your_supabase_secret_key';

    const result = validateEnvVarsSafe();

    assertInvalid(result, 'placeholder');
  });

  it('returns valid=true with correct env vars', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://yxtmuqzqcppaztvmvejj.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_valid_key';

    const result = validateEnvVarsSafe();

    assertValid(result);
    if (result.valid) {
      expect(result.supabaseUrl).toBe('https://yxtmuqzqcppaztvmvejj.supabase.co');
      expect(result.serviceKey).toBe('sb_secret_valid_key');
    }
  });

  it('accepts SUPABASE_SERVICE_ROLE_KEY as fallback', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_service_role_valid_key';

    const result = validateEnvVarsSafe();

    assertValid(result);
    if (result.valid) {
      expect(result.serviceKey).toBe('sb_service_role_valid_key');
    }
  });
});