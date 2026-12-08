"""
FULL REPLACE: src/app/api/requirements/[id]/route.ts was truncated to empty
No exports, no imports -> Vercel returns 405 for GET.
This writes a clean, complete file with all 3 handlers + all fixes:
- GET: select('*') only, no projects join, returns DB error message
- PATCH: allows title/description/priority/status/type/project_id
- DELETE: soft-delete (Move to Trash) + permanent with logAudit delete_permanent

Run: python fix_requirements_id_route_full.py
Then: grep -n "export async function" "src/app/api/requirements/[id]/route.ts"  -> should show GET, PATCH, DELETE
Then: stop dev, rm -rf .next, npm run build
Then: git add . && git commit -m "Restore requirements [id] route - was truncated, caused 405" && git push
"""
import pathlib

p = pathlib.Path("src/app/api/requirements/[id]/route.ts")
print(f"Before: {p.exists()} size={p.stat().st_size if p.exists() else 0} bytes")

content = """import { NextRequest, NextResponse } from 'next/server';
import { createRouteSupabaseClient } from '@/lib/supabase/route-client';
import { requireOrgPermission, permissionError, UUID_RE } from '@/lib/auth/require-org-permission';
import { logAudit } from '@/lib/audit-log';

interface RequirementRow {
  id: string;
  organization_id: string;
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const { data, error } = await supabase.from('requirements').select('*').eq('id', params.id).maybeSingle();
  if (error) return NextResponse.json({ error: 'Requirement not found. DB: ' + error.message }, { status: 404 });
  if (!data) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  return NextResponse.json({ requirement: data });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const { data: existing } = await supabase.from('requirements').select('id, organization_id').eq('id', params.id).maybeSingle();
  if (!existing) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const existingRow = existing as RequirementRow;
  try { await requireOrgPermission(supabase, user.id, existingRow.organization_id, 'canCreateTestPlan'); } catch (e) { const pe = permissionError(e); return NextResponse.json({ error: pe.message }, { status: pe.status }); }
  const patch: Record<string, unknown> = {};
  if (typeof body.title === 'string' && body.title.trim()) patch.title = body.title.trim();
  if (typeof body.description === 'string') patch.description = body.description.trim() || null;
  if (typeof body.priority === 'string') patch.priority = body.priority;
  if (typeof body.status === 'string') patch.status = body.status;
  if (typeof body.type === 'string') patch.type = body.type;
  if (typeof body.project_id === 'string' && body.project_id && UUID_RE.test(body.project_id)) patch.project_id = body.project_id;
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { data, error } = await supabase.from('requirements').update(patch).eq('id', params.id).select('*').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ requirement: data });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createRouteSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!UUID_RE.test(params.id)) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
  const { searchParams: __sp } = new URL(req.url);
  const __permanent = __sp.get('permanent') === 'true';
  if (!__permanent) {
    const { error: __softError } = await supabase.from('requirements').update({ deleted_at: new Date().toISOString() }).eq('id', params.id);
    if (__softError) return NextResponse.json({ error: __softError.message }, { status: 400 });
    return NextResponse.json({ deleted: true, trashed: true });
  }
  const { data: __existing } = await supabase.from('requirements').select('*').eq('id', params.id).maybeSingle();
  const { error } = await supabase.from('requirements').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  try {
    await logAudit(supabase, {
      organizationId: (__existing as any)?.organization_id,
      userId: user.id,
      userEmail: user.email,
      action: 'requirement.delete_permanent',
      entityType: 'requirement',
      entityId: params.id,
      entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',
      details: {},
    });
  } catch {}
  return NextResponse.json({ deleted: true });
}
"""

p.parent.mkdir(parents=True, exist_ok=True)
p.write_text(content, encoding="utf-8")
print(f"After: size={p.stat().st_size} bytes")
print("Wrote full GET + PATCH + DELETE")
print("\nNext: grep -n 'export async function' \"src/app/api/requirements/[id]/route.ts\"  -> should show GET, PATCH, DELETE")
print("Then: stop dev, rm -rf .next, npm run build")
print("Then: git add . && git commit -m \"Restore requirements [id] route - was truncated, caused 405\" && git push")
