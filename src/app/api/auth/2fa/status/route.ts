import { NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

interface User2FAStatusRow {
  is_enabled: boolean;
}

// GET /api/auth/2fa/status — for Settings UI to show Enabled / Disabled
export async function GET() {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('user_2fa')
    .select('is_enabled')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: 'Could not load 2FA status.' }, { status: 500 });

  const rowData = data as User2FAStatusRow | null;
  return NextResponse.json({ is_enabled: rowData?.is_enabled ?? false });
}
