import { describe, expect, it } from 'vitest';
import {
  apiKeyUsabilityError,
  filterApiKeyScopes,
  hasApiKeyScope,
  normalizeApiKeyScopes,
} from './api-key-policy';

describe('normalizeApiKeyScopes', () => {
  it('accepts and deduplicates allowlisted scopes', () => {
    expect(normalizeApiKeyScopes(['runs:write', 'suites:read', 'runs:write'])).toEqual([
      'runs:write',
      'suites:read',
    ]);
  });

  it('rejects wildcard, admin, delete, unknown, empty, and non-array scopes', () => {
    expect(normalizeApiKeyScopes(['*'])).toBeNull();
    expect(normalizeApiKeyScopes(['admin'])).toBeNull();
    expect(normalizeApiKeyScopes(['suites:delete'])).toBeNull();
    expect(normalizeApiKeyScopes(['unknown:read'])).toBeNull();
    expect(normalizeApiKeyScopes([])).toBeNull();
    expect(normalizeApiKeyScopes('runs:write')).toBeNull();
  });
});

describe('filterApiKeyScopes and hasApiKeyScope', () => {
  it('removes legacy wildcard scopes instead of honoring them', () => {
    expect(filterApiKeyScopes(['*', 'admin', 'suites:read'])).toEqual(['suites:read']);
    expect(hasApiKeyScope(['*'], 'suites:write')).toBe(false);
    expect(hasApiKeyScope(['suites:write'], 'suites:write')).toBe(true);
  });
});

describe('apiKeyUsabilityError', () => {
  const now = new Date('2026-12-24T12:00:00.000Z');

  it('accepts an active key', () => {
    expect(apiKeyUsabilityError({ is_active: true, status: 'active' }, now)).toBeNull();
  });

  it('accepts a grace key only before grace ends', () => {
    expect(
      apiKeyUsabilityError(
        { is_active: true, status: 'grace', grace_ends_at: '2026-12-24T13:00:00.000Z' },
        now,
      ),
    ).toBeNull();
    expect(
      apiKeyUsabilityError(
        { is_active: true, status: 'grace', grace_ends_at: '2026-12-24T11:00:00.000Z' },
        now,
      ),
    ).toBe('Invalid or revoked API key');
  });

  it('rejects revoked, inactive, expired, and unknown-status keys', () => {
    expect(apiKeyUsabilityError({ is_active: false, status: 'active' }, now)).not.toBeNull();
    expect(
      apiKeyUsabilityError(
        { is_active: true, status: 'active', revoked_at: '2026-12-24T11:00:00.000Z' },
        now,
      ),
    ).not.toBeNull();
    expect(
      apiKeyUsabilityError(
        { is_active: true, status: 'active', expires_at: '2026-12-24T11:00:00.000Z' },
        now,
      ),
    ).toBe('API key expired');
    expect(apiKeyUsabilityError({ is_active: true, status: 'revoked' }, now)).not.toBeNull();
  });
});
