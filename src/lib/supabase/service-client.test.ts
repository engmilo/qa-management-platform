import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ kind: 'service-client' })),
}));

import { createClient } from '@supabase/supabase-js';
import { createServiceSupabaseClient } from './service-client';

const mockCreateClient = vi.mocked(createClient);

describe('createServiceSupabaseClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('SUPABASE_SECRET_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns null when no service key is configured', () => {
    expect(createServiceSupabaseClient()).toBeNull();
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it('falls back to SUPABASE_SECRET_KEY', () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', 'secret-key');

    expect(createServiceSupabaseClient()).toEqual({ kind: 'service-client' });
    expect(mockCreateClient).toHaveBeenCalledWith('https://example.supabase.co', 'secret-key', {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  });

  it('prefers SUPABASE_SERVICE_ROLE_KEY when both keys are configured', () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-key');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'secret-key');

    createServiceSupabaseClient();

    expect(mockCreateClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'service-role-key',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  });
});
