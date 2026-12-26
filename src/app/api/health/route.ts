import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { validatePublicEnvVarsSafe } from '@/lib/supabase/env-validation';

export const dynamic = 'force-dynamic';

interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'down';
  timestamp: string;
  checks: {
    supabase: { status: 'ok' | 'down'; latencyMs?: number };
    auth: { status: 'ok' | 'down'; latencyMs?: number };
    env: { status: 'ok' | 'down' };
  };
}

export async function GET(): Promise<NextResponse<HealthCheckResult>> {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  // Check environment variables
  const envValidation = validatePublicEnvVarsSafe();
  const envCheck = envValidation.valid
    ? { status: 'ok' as const }
    : { status: 'down' as const, error: envValidation.error };

  // Check Supabase connectivity
  let supabaseCheck: { status: 'ok' | 'down'; latencyMs?: number; error?: string } = { status: 'down', error: 'Not initialized' };
  let authCheck: { status: 'ok' | 'down'; latencyMs?: number; error?: string } = { status: 'down', error: 'Not initialized' };

  if (envValidation.valid) {
    try {
      const cookieStore = await cookies();
      const supabase = createServerClient(
        envValidation.supabaseUrl,
        envValidation.anonKey,
        {
          cookies: {
            get(name: string) {
              return cookieStore.get(name)?.value;
            },
            set() {},
            remove() {},
          },
        }
      );

      // Test Supabase connectivity with a simple query
      const supabaseStart = Date.now();
      const { error: dbError } = await supabase.from('organizations').select('id').limit(1);
      const supabaseLatency = Date.now() - supabaseStart;

      if (dbError) {
        supabaseCheck = { status: 'down', latencyMs: supabaseLatency, error: dbError.message };
      } else {
        supabaseCheck = { status: 'ok', latencyMs: supabaseLatency };
      }

      // Test Auth connectivity
      const authStart = Date.now();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      const authLatency = Date.now() - authStart;

      if (authError) {
        authCheck = { status: 'down', latencyMs: authLatency, error: authError.message };
      } else {
        authCheck = { status: 'ok', latencyMs: authLatency };
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      supabaseCheck = { status: 'down', error };
      authCheck = { status: 'down', error };
    }
  } else {
    supabaseCheck = { status: 'down', error: envValidation.error };
    authCheck = { status: 'down', error: envValidation.error };
  }

  const allOk = envCheck.status === 'ok' && supabaseCheck.status === 'ok' && authCheck.status === 'ok';
  const anyDown = envCheck.status === 'down' || supabaseCheck.status === 'down' || authCheck.status === 'down';

  const status = allOk ? 'ok' : anyDown ? 'degraded' : 'down';

  const result: HealthCheckResult = {
    status,
    timestamp,
    checks: {
      supabase: { status: supabaseCheck.status, latencyMs: supabaseCheck.latencyMs },
      auth: { status: authCheck.status, latencyMs: authCheck.latencyMs },
      env: { status: envCheck.status },
    },
  };

  const httpStatus = status === 'ok' ? 200 : status === 'degraded' ? 200 : 503;

  return NextResponse.json(result, { status: httpStatus });
}