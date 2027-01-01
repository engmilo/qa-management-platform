import { isDemoUser, DEMO_BLOCKED_MESSAGE } from '@/lib/demo-account';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import speakeasy from 'speakeasy';
import crypto from 'crypto';

interface User2FARow {
  secret: string | null;
  is_enabled: boolean;
}

// POST /api/auth/2fa/verify — Step 2 of REQ-PROD-001
// Body: { code: "123456" }
// Verifies the TOTP code against the stored secret, enables 2FA, generates recovery codes (shown once)
function makeRecoveryCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < 8; i++) {
    // e.g. A3F9-K7Q2 — easy to copy, hard to guess
    const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
    codes.push(`${part()}-${part()}`);
  }
  return codes;
}

export async function POST(req: NextRequest) {
  const supabase = createRouteSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (isDemoUser(user)) {
    return NextResponse.json({ error: DEMO_BLOCKED_MESSAGE }, { status: 403 });
  }
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Rate limit: 5 attempts / 15 min per user — brute-force protection for 6-digit TOTP
  const rl = await checkRateLimit(`2fa-verify:${user.id}`, 5, 15 * 60 * 1000);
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
  const code = String(body.code ?? '').trim();
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: 'Enter a 6-digit code.' }, { status: 400 });

  const { data: row, error: fetchErr } = await supabase
    .from('user_2fa')
    .select('secret, is_enabled')
    .eq('user_id', user.id)
    .maybeSingle();

  const rowData = row as User2FARow | null;

  if (fetchErr || !rowData || !rowData.secret) {
    return NextResponse.json({ error: 'No 2FA setup found. Click Enable 2FA first.' }, { status: 400 });
  }

  const valid = speakeasy.totp.verify({
    secret: rowData.secret,
    encoding: 'base32',
    token: code,
    window: 1, // allow 1 step (±30s) clock drift
  });

  if (!valid) return NextResponse.json({ error: 'Invalid code. Try again.' }, { status: 400 });

  const recoveryCodes = makeRecoveryCodes();
  // Hash before storing — never store usable codes in plaintext.
  // Salt with user.id so same code for different users hashes differently.
  const hashedRecoveryCodes = recoveryCodes.map((c) =>
    crypto.createHash('sha256').update(`${user.id}:${c}`).digest('hex')
  );

  const { error: updateErr, data: updated } = await supabase
    .from('user_2fa')
    .update({
      is_enabled: true,
      recovery_codes: hashedRecoveryCodes,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
    .select('user_id')
    .maybeSingle();

  if (updateErr) {
    console.error('[POST /api/auth/2fa/verify]', updateErr);
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }
  if (!updated) {
    return NextResponse.json({ error: '2FA record not found or update failed.' }, { status: 404 });
  }

  // Return recovery codes ONCE — frontend must show them and tell user to save them
  return NextResponse.json({ ok: true, recoveryCodes });
}
