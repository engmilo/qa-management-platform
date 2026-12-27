import { NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';

export async function GET() {
  const supabase = createRouteSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const { data: memberships } = await supabase
    .from('organization_members')
    .select('organization_id, role')
    .eq('user_id', user.id);
  const rows = (memberships ?? []) as Array<{ organization_id: string; role: string }>;
  if (!rows.length) return NextResponse.json({ error: 'No organization.' }, { status: 403 });
  const organizationIds = rows.filter((row) => row.role !== 'viewer').map((row) => row.organization_id);
  if (!organizationIds.length) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .in('organization_id', organizationIds)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ logs: data ?? [] });
}
