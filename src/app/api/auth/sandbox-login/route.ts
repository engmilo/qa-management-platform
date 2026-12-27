import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { createServiceSupabaseClient } from '@/lib/supabase/service-client';
import { createSandboxDemo } from '@/lib/sandbox-demo';
import { checkRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  try {
    const rl = await checkRateLimit(`sandbox-login:${ip}`, 10, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many sandbox demo attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      );
    }
  } catch {
    // Redis unavailable: creation is still bounded by auth/admin operations.
  }

  const service = createServiceSupabaseClient();
  if (!service) {
    return NextResponse.json({ error: 'Sandbox demo is not configured.' }, { status: 503 });
  }

  try {
    const sandbox = await createSandboxDemo(service);
    const supabase = createRouteSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: sandbox.email,
      password: sandbox.password,
    });
    if (error || !data.session) {
      return NextResponse.json({ error: 'Sandbox demo is temporarily unavailable.' }, { status: 503 });
    }
    return NextResponse.json({ ok: true, redirect: '/dashboard', sandbox: true, expiresInHours: 24 });
  } catch (error) {
    console.error('Sandbox demo creation failed', error);
    return NextResponse.json({ error: 'Sandbox demo is temporarily unavailable.' }, { status: 503 });
  }
}
