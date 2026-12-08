"""
add_trash_backend_rest.py - Add Trash backend for the rest, same pattern as Projects.

For each of: requirements, test-plans, test-cases, test-runs, defects
  - Creates src/app/api/<resource>/[id]/restore/route.ts  (POST -> clears deleted_at)
  - Patches src/app/api/<resource>/[id]/route.ts DELETE:
      DELETE /{id} -> soft-delete (deleted_at = now) -> Trash
      DELETE /{id}?permanent=true -> hard-delete -> Delete forever
    It does this by inserting an early-return soft-delete block right after
    the permission check in DELETE, so the existing hard-delete code below
    only runs when permanent=true. It does NOT replace your existing code.
  - Patches src/app/api/<resource>/route.ts GET:
      GET /list -> only deleted_at IS NULL
      GET /list?trash=true -> only deleted_at IS NOT NULL
    It tries 2 patterns. If it cannot find a safe pattern, it prints WARN
    and skips that file - paste that file and I will give you the full file.

Run AFTER the SQL file add_deleted_at_rest.sql in Supabase:
    python add_trash_backend_rest.py
    npm run build

Projects and Test Suites are SKIPPED - they already work.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).parent

# resource -> (table, entity singular, fallback delete permission)
RESOURCES = {
    "requirements": ("requirements", "requirement", "canDeleteRequirement"),
    "test-plans": ("test_plans", "test_plan", "canDeleteTestPlan"),
    "test-cases": ("test_cases", "test_case", "canDeleteTestCase"),
    "test-runs": ("test_runs", "test_run", "canDeleteTestRun"),
    "defects": ("defects", "defect", "canDeleteDefect"),
}

RESTORE_TEMPLATE = """import {{ NextRequest, NextResponse }} from 'next/server';
import {{ createRouteSupabaseClient }} from '@/lib/supabase/route-client';
import {{ requireOrgPermission, permissionError }} from '@/lib/auth/require-org-permission';
import {{ logAudit }} from '@/lib/audit-log';

// POST /api/{api}/[id]/restore - Restore from Trash, same as Projects / Test Suites
export async function POST(req: NextRequest, {{ params }}: {{ params: {{ id: string }} }}) {{
  const supabase = createRouteSupabaseClient();
  const {{ data: {{ user }}, error: authError }} = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({{ error: 'Unauthorized' }}, {{ status: 401 }});
  const {{ data: item }} = await supabase.from('{table}').select('id, organization_id, name, title, deleted_at').eq('id', params.id).maybeSingle();
  if (!item) return NextResponse.json({{ error: '{Singular} not found.' }}, {{ status: 404 }});
  try {{ await requireOrgPermission(supabase, user.id, (item as any).organization_id, '{perm}'); }} catch (e) {{ const pe = permissionError(e); return NextResponse.json({{ error: pe.message }}, {{ status: pe.status }}); }}
  const {{ data: restored, error }} = await supabase.from('{table}').update({{ deleted_at: null }}).eq('id', params.id).select().single();
  if (error) return NextResponse.json({{ error: error.message }}, {{ status: 400 }});
  try {{
    await logAudit(supabase, {{
      organizationId: (item as any).organization_id,
      userId: user.id,
      userEmail: user.email,
      action: '{entity}.restore',
      entityType: '{entity}',
      entityId: params.id,
      entityName: (item as any).name ?? (item as any).title ?? '',
      details: {{}},
    }});
  }} catch {{}}
  return NextResponse.json({{ project: restored, {entity}: restored }});
}}
"""

def detect_perm(id_text, fallback):
    # Find permission used in DELETE function if possible
    m = re.search(r"export async function DELETE.*?requireOrgPermission\(.*?,\s*['\"]([^'\"]+)['\"]", id_text, flags=re.DOTALL)
    if m:
        return m.group(1)
    # Else first requireOrgPermission in file
    m2 = re.search(r"requireOrgPermission\(.*?,\s*['\"]([^'\"]+)['\"]", id_text, flags=re.DOTALL)
    if m2:
        return m2.group(1)
    return fallback

def patch_id_file(path, table, entity, perm):
    text = path.read_text(encoding="utf-8")
    orig = text
    if "deleted_at" in text and "permanent" in text and "trashed" in text:
        print(f"SKIP {path} - already has Trash DELETE")
        return
    # Find DELETE function
    m = re.search(r"export async function DELETE\s*\(\s*(\w+)", text)
    if not m:
        print(f"WARN {path} - no DELETE function found, skipped")
        return
    req_name = m.group(1)
    delete_start = m.start()
    # Find permission try/catch after DELETE start, insert after it
    # Look for "} catch (e)" after delete_start, then the closing "}"
    # Simpler: find first "requireOrgPermission" after delete_start, then find the next "}\n" after its catch block
    # We insert after the line containing "permissionError(e)" + its closing
    # Fallback: insert right after the first "if (!project" / "if (!item" check - we use a robust anchor:
    # Find the first occurrence of "const { error } = await supabase.from" or ".delete().eq" after delete_start
    hard = re.search(r"const\s*\{\s*error[^\n]*\.delete\(\)", text[delete_start:])
    if not hard:
        hard = re.search(r"await supabase\.from\([^\n]*\.delete\(\)", text[delete_start:])
    if not hard:
        print(f"WARN {path} - could not find hard-delete line in DELETE, skipped (paste file for manual fix)")
        return
    hard_pos = delete_start + hard.start()
    # Insert soft-delete early-return BEFORE the hard delete
    insert = f"""
  // Trash: soft-delete unless ?permanent=true - same as Projects
  const {{ searchParams: __sp }} = new URL({req_name}.url);
  const __permanent = __sp.get('permanent') === 'true';
  if (!__permanent) {{
    const {{ error: __softError }} = await supabase.from('{table}').update({{ deleted_at: new Date().toISOString() }}).eq('id', params.id);
    if (__softError) return NextResponse.json({{ error: __softError.message }}, {{ status: 400 }});
    return NextResponse.json({{ deleted: true, trashed: true }});
  }}
"""
    text = text[:hard_pos] + insert + text[hard_pos:]
    path.write_text(text, encoding="utf-8")
    print(f"OK {path} - DELETE now soft-deletes to Trash, ?permanent=true hard-deletes")

def patch_list_file(path, table):
    text = path.read_text(encoding="utf-8")
    if "deleted_at" in text and "trash" in text:
        print(f"SKIP {path} - already has Trash GET")
        return
    # Pattern A: query built as "let query = supabase.from(...)" or "const query = ..."
    # We add trash handling after searchParams and filter query before execution
    # Try to find GET function and insert searchParams + filter logic before "const { data"
    # Most list files do: const { data: X, error } = await supabase.from(table).select...
    # We handle the common case where they build a query variable, and the case where they await directly.
    # Strategy: insert searchParams at start of GET, and replace first ".from('table')" chain with a variable query + conditional filter
    # If that is too risky, we do a simpler, safe patch:
    # - Insert "const __trash = new URL(request.url).searchParams.get('trash') === 'true';" after auth check
    # - Then find ".from('table')" and add ".is('deleted_at', null)" or ".not(...)" - but that needs conditional, so we cannot add static filter.
    # Instead, we look for a query variable: "let query" / "const query" / "let q"
    qm = re.search(r"(let|const)\s+(query|q)\s*=\s*supabase\.from\(['\"]" + re.escape(table) + r"['\"]\)", text)
    if qm:
        # Find end of that query chain - the line with ".order" or semicolon, then insert filter before it
        # Find the next ";" after qm.start()
        semi = text.find(";", qm.start())
        if semi != -1:
            # Insert trash param extraction before query definition if not present
            if "__trash" not in text:
                # Insert after "export async function GET"
                get_m = re.search(r"export async function GET[^\n]*\n", text)
                if get_m:
                    text = text[:get_m.end()] + "  const __trash = new URL(request.url).searchParams.get('trash') === 'true';\n" + text[get_m.end():]
                    semi += 100  # offset approx, recalc below
                    # Recalc semi after insertion
                    qm2 = re.search(r"(let|const)\s+(query|q)\s*=\s*supabase\.from\(['\"]" + re.escape(table) + r"['\"]\)", text)
                    semi = text.find(";", qm2.start()) if qm2 else semi
                    var_name = qm2.group(2) if qm2 else "query"
                else:
                    var_name = qm.group(2)
            else:
                var_name = qm.group(2)
            insert = f"\n  if (__trash) {{ {var_name} = {var_name}.not('deleted_at', 'is', null); }} else {{ {var_name} = {var_name}.is('deleted_at', null); }}\n"
            # Need to ensure query is let, not const - change const to let for this var
            text = re.sub(r"const\s+" + re.escape(var_name) + r"\s*=\s*supabase\.from", f"let {var_name} = supabase.from", text, count=1)
            text = text[:semi+1] + insert + text[semi+1:]
            path.write_text(text, encoding="utf-8")
            print(f"OK {path} - GET now supports ?trash=true (query-variable pattern)")
            return
    # Pattern B: direct await supabase.from(table).select... - we cannot safely patch automatically
    print(f"WARN {path} - could not find 'let query = supabase.from({table})' pattern, GET NOT patched. Paste this file for full-file fix (like Projects).")

for api, (table, singular, fallback_perm) in RESOURCES.items():
    base = ROOT / "src/app/api" / api
    list_path = base / "route.ts"
    id_path = base / "[id]" / "route.ts"
    restore_path = base / "[id]" / "restore" / "route.ts"

    print(f"\n== {api} (table {table}) ==")

    # 1. Restore file
    if restore_path.exists():
        print(f"SKIP {restore_path} - already exists")
    else:
        if not id_path.exists():
            print(f"WARN {id_path} - not found, cannot detect permission, using fallback {fallback_perm}")
            perm = fallback_perm
        else:
            perm = detect_perm(id_path.read_text(encoding="utf-8"), fallback_perm)
        entity = singular  # requirement, test_plan, etc.
        content = RESTORE_TEMPLATE.format(api=api, table=table, Singular=singular.capitalize().replace('_',' '), perm=perm, entity=entity)
        restore_path.parent.mkdir(parents=True, exist_ok=True)
        restore_path.write_text(content, encoding="utf-8")
        print(f"OK {restore_path} - created with permission {perm}")

    # 2. Patch [id] DELETE
    if id_path.exists():
        patch_id_file(id_path, table, singular, fallback_perm)
    else:
        print(f"WARN {id_path} - not found, skipped")

    # 3. Patch list GET
    if list_path.exists():
        patch_list_file(list_path, table)
    else:
        print(f"WARN {list_path} - not found, skipped")

print("\nDone. Check WARN lines above - those files need manual full-file fix (paste them).")
print("Next: npm run build, then test one list: Delete -> Trash -> Restore -> Delete forever")
