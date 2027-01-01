import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import type { SupabaseClient } from '@supabase/supabase-js';

interface MembershipRow {
  organization_id: string;
  role: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function verifyEntityAccess(supabase: SupabaseClient, userId: string, entityType: string, entityId: string): Promise<{ organizationId: string; role: string } | null> {
  const { data: memberships, error: membershipError } = await supabase
    .from('organization_members')
    .select('organization_id, role')
    .eq('user_id', userId);
  if (membershipError) return null;

  const roleByOrg = new Map((memberships ?? []).map((m: MembershipRow) => [m.organization_id, m.role]));
  const orgIds = [...roleByOrg.keys()].filter(Boolean);
  if (orgIds.length === 0) return null;

  const table = entityType === 'test_case' ? 'test_cases' : entityType === 'defect' ? 'defects' : null;
  if (!table) return null;

  const { data: item, error: itemError } = await supabase
    .from(table)
    .select('id, organization_id')
    .eq('id', entityId)
    .in('organization_id', orgIds)
    .maybeSingle();
  if (itemError) return null;
  if (!item) return null;

  const organizationId = (item as { organization_id: string }).organization_id;
  return { organizationId, role: roleByOrg.get(organizationId) ?? '' };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const entity_type = searchParams.get('entity_type');
    const entity_id = searchParams.get('entity_id');

    if (!entity_type || !entity_id) {
      return NextResponse.json({ error: 'entity_type and entity_id are required.' }, { status: 400 });
    }

    if (!['test_case', 'defect'].includes(entity_type)) {
      return NextResponse.json({ error: 'Invalid entity_type. Must be test_case or defect.' }, { status: 400 });
    }

    if (!UUID_RE.test(entity_id)) {
      return NextResponse.json({ error: 'Invalid entity_id format.' }, { status: 400 });
    }

    // Tenant / Organization Access Check
    const hasAccess = await verifyEntityAccess(supabase, user.id, entity_type, entity_id);
    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden: Entity not found or access denied.' }, { status: 403 });
    }

    const { data, error } = await supabase
      .from('comments')
      .select('*')
      .eq('entity_type', entity_type)
      .eq('entity_id', entity_id)
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ comments: data || [], current_user_id: user.id });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const entity_type = String(body?.entity_type || '');
    const entity_id = String(body?.entity_id || '');
    const content = String(body?.content || '').trim();

    if (!['test_case', 'defect'].includes(entity_type)) {
      return NextResponse.json({ error: 'Invalid entity_type. Must be test_case or defect.' }, { status: 400 });
    }

    if (!UUID_RE.test(entity_id)) {
      return NextResponse.json({ error: 'Invalid entity_id format.' }, { status: 400 });
    }

    if (!content) {
      return NextResponse.json({ error: 'Comment content cannot be empty.' }, { status: 400 });
    }

    if (content.length > 5000) {
      return NextResponse.json({ error: 'Comment too long (max 5000 characters).' }, { status: 400 });
    }

    // Tenant / Organization Access Check
    const access = await verifyEntityAccess(supabase, user.id, entity_type, entity_id);
    if (!access) {
      return NextResponse.json({ error: 'Forbidden: Entity not found or access denied.' }, { status: 403 });
    }
    if (access.role === 'viewer') {
      return NextResponse.json({ error: 'Viewers cannot comment.' }, { status: 403 });
    }

    const email = user.email || '';
    const author_name =
      (user.user_metadata as { full_name?: string; name?: string } | undefined)?.full_name ||
      (user.user_metadata as { full_name?: string; name?: string } | undefined)?.name ||
      (email ? email.split('@')[0] : 'User');

    const { data, error } = await supabase
      .from('comments')
      .insert({
        entity_type,
        entity_id,
        author_id: user.id,
        author_name,
        author_email: email || null,
        content,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ comment: data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}


export async function DELETE(request: NextRequest) {
  try {
    const supabase = createRouteSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id') || '';
    if (!UUID_RE.test(id)) {
      return NextResponse.json({ error: 'Invalid comment id format.' }, { status: 400 });
    }
    const { data: comment, error: findError } = await supabase
      .from('comments')
      .select('id, author_id, entity_type, entity_id')
      .eq('id', id)
      .maybeSingle();
    if (findError) {
      return NextResponse.json({ error: findError.message }, { status: 500 });
    }
    if (!comment) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }
    if (comment.author_id !== user.id) {
      return NextResponse.json({ error: 'Only the author can delete this comment.' }, { status: 403 });
    }
    const hasAccess = await verifyEntityAccess(supabase, user.id, comment.entity_type, comment.entity_id);
    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden: Entity not found or access denied.' }, { status: 403 });
    }
    const { error } = await supabase.from('comments').delete().eq('id', id).eq('author_id', user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
