import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validatePublicEnvVarsSafe } from '@/lib/supabase/env-validation';

export const dynamic = 'force-dynamic';

type Check = { status: 'ok' | 'down'; latencyMs?: number };

async function checkAuth(url: string, anonKey: string): Promise<Check> {
  const start = Date.now();
  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: anonKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return { status: res.ok ? 'ok' : 'down', latencyMs: Date.now() - start };
  } catch (err) {
    console.error('Health auth check failed', err);
    return { status: 'down', latencyMs: Date.now() - start };
  }
}

async function checkDatabase(url: string): Promise<Check> {
  const start = Date.now();
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) return { status: 'down', latencyMs: 0 };
  try {
    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin
      .from('organizations')
      .select('id', { count: 'exact', head: true })
      .limit(1);
    if (error) console.error('Health database check failed', error.message);
    return { status: error ? 'down' : 'ok', latencyMs: Date.now() - start };
  } catch (err) {
    console.error('Health database check failed', err);
    return { status: 'down', latencyMs: Date.now() - start };
  }
}

export async function GET() {
  const envValidation = validatePublicEnvVarsSafe();
  const env: Check = { status: envValidation.valid ? 'ok' : 'down' };

  let supabase: Check = { status: 'down' };
  let auth: Check = { status: 'down' };

  if (envValidation.valid) {
    [supabase, auth] = await Promise.all([
      checkDatabase(envValidation.supabaseUrl),
      checkAuth(envValidation.supabaseUrl, envValidation.anonKey),
    ]);
  }

  const checks = { supabase, auth, env };
  const downCount = Object.values(checks).filter((c) => c.status === 'down').length;
  const status = downCount === 0 ? 'ok' : downCount === 3 ? 'down' : 'degraded';

  return NextResponse.json(
    { status, timestamp: new Date().toISOString(), checks },
    { status: status === 'ok' ? 200 : 503 }
  );
}
