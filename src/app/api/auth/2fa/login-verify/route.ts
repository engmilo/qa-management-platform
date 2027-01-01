import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import speakeasy from 'speakeasy';
import crypto from 'crypto';

interface User2FARow {
  secret: string;
  is_enabled: boolean;
  recovery_codes: string[] | null;
}

// POST /api/auth/2fa/login-verify — Step 5 of REQ-PROD-001
// Body: { code: "123456" } — can be a 6-digit TOTP code OR a recovery code like "A3F9-K7Q2"
// Called AFTER password login, BEFORE letting user into Dashboard
export async function POST(req: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized — login with password first.' }, { status: 401 });

  // Rate limit: 10 attempts / 15 min per user — brute-force protection for 6-digit TOTP
  let rl;
  try {
    rl = await checkRateLimit(`2fa-login-verify:${user.id}`, 10, 15 * 60 * 1000);
  } catch {
    // Redis unavailable: fail closed to prevent rate-limit bypass
    return NextResponse.json({ error: 'Rate limit service unavailable. Please try again later.' }, { status: 503 });
  }
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${rl.retryAfter}s.` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
    );
  }

  let body: { code?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  const code = String(body.code ?? '').trim().toUpperCase();
  if (!code) return NextResponse.json({ error: 'Enter a code.' }, { status: 400 });

  const { data: row, error: lookupError } = await supabase
    .from('user_2fa')
    .select('secret, is_enabled, recovery_codes')
    .eq('user_id', user.id)
    .maybeSingle();

  if (lookupError) {
    console.error('Could not load 2FA settings:', lookupError.message);
    return NextResponse.json({ error: 'Could not verify 2FA status.' }, { status: 500 });
  }

  const rowData = row as User2FARow | null;

  if (!rowData || !rowData.is_enabled) {
    // 2FA not enabled — no second factor needed
    return NextResponse.json({ ok: true, method: 'none' });
  }

  const secret = rowData.secret;
  const recoveryCodes = (rowData.recovery_codes ?? []) as string[];

  // Case 1: Recovery code (format XXXX-XXXX, contains a dash)
  if (code.includes('-')) {
    const hashedInput = crypto.createHash('sha256').update(`${user.id}:${code}`).digest('hex');
    // New: compare hash. Legacy: compare plaintext for codes issued before hashing.
    const idx = recoveryCodes.findIndex((c) => c === hashedInput || c.toUpperCase() === code);
    if (idx === -1) return NextResponse.json({ error: 'Invalid or already-used recovery code.' }, { status: 400 });

    // Burn the code — remove it so it can be used only once
    const remaining = [...recoveryCodes];
    remaining.splice(idx, 1);
    const { data: burned, error: burnError } = await supabase
      .from('user_2fa')
      .update({ recovery_codes: remaining })
      .eq('user_id', user.id)
      .select('user_id');
    if (burnError || !burned || burned.length === 0) {
      console.error('Could not burn recovery code:', burnError?.message ?? 'no row updated');
      return NextResponse.json({ error: 'Could not verify recovery code.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, method: 'recovery', remaining: remaining.length });
  }

  // Case 2: 6-digit TOTP code
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: 'Enter a 6-digit code or a recovery code.' }, { status: 400 });

  const valid = speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token: code,
    window: 1,
  });

  if (!valid) return NextResponse.json({ error: 'Invalid code. Try again.' }, { status: 400 });

  return NextResponse.json({ ok: true, method: 'totp' });
}
