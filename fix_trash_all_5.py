"""
Fix Trash for 5 lists: Requirements, Test Plans, Test Cases, Test Runs, Defects
- BUG 1 Restore 404: restore SELECT had 'name, title' - one of them doesn't exist
  in that table (requirements has title, no name; test_plans has name, no title;
  defects has summary, no name/title) -> PostgREST error -> item null -> 404.
  Fix: SELECT only 'id, organization_id, deleted_at' for permission check,
  use restored row (select * ) for entityName with fallback title||name||summary.
- BUG 2 Key/Code/Name empty in Trash: Trash page used only x.key / x.name||x.title,
  but API returns code / summary / etc. Fix: fallback chains + list route SELECT *.
- BUG 3 Delete forever not in Audit Log: DELETE had no logAudit.
  Fix: fetch item with select('*') before delete, logAudit delete_permanent.

Run: python fix_trash_all_5.py
Then: npm run build  <- must pass
Then: git add . && git commit -m "Fix Trash Restore + Key/Name + Delete forever Audit Log for 5 lists" && git push
"""
import pathlib, re

ENTITIES = [
    # api_dir, table, singular, label, not_found_msg
    ("requirements", "requirements", "requirement", "Requirement", "Requirement not found."),
    ("test-plans",   "test_plans",   "test_plan",    "Test plan",    "Test plan not found."),
    ("test-cases",   "test_cases",   "test_case",    "Test case",    "Test case not found."),
    ("test-runs",    "test_runs",    "test_run",     "Test run",     "Test run not found."),
    ("defects",      "defects",      "defect",       "Defect",       "Defect not found."),
]

for api_dir, table, singular, label, not_found in ENTITIES:
    # ---------- 1. RESTORE ----------
    p = pathlib.Path(f"src/app/api/{api_dir}/[id]/restore/route.ts")
    if p.exists():
        t = p.read_text(encoding="utf-8")
        orig = t
        # 1a. SELECT only columns that definitely exist for permission check
        # Any select like 'id, organization_id, name, title, deleted_at' -> 'id, organization_id, deleted_at'
        t = re.sub(
            r"\.select\(['\"]id,\s*organization_id,[^'\"]*deleted_at['\"]\)",
            ".select('id, organization_id, deleted_at')",
            t
        )
        # 1b. entityName fallback: title || name || summary, from restored row first, then item
        # Replace any entityName line that only does name ?? title
        t = re.sub(
            r"entityName:\s*\(item as any\)\.name\s*\?\?\s*\(item as any\)\.title\s*\?\?\s*''",
            "entityName: (restored as any)?.title ?? (restored as any)?.name ?? (restored as any)?.summary ?? (item as any)?.title ?? (item as any)?.name ?? (item as any)?.summary ?? ''",
            t
        )
        # Also handle the reverse order title ?? name
        t = re.sub(
            r"entityName:\s*\(item as any\)\.title\s*\?\?\s*\(item as any\)\.name\s*\?\?\s*''",
            "entityName: (restored as any)?.title ?? (restored as any)?.name ?? (restored as any)?.summary ?? (item as any)?.title ?? (item as any)?.name ?? (item as any)?.summary ?? ''",
            t
        )
        # If restore still has no fallback (different format), ensure restored select is * (it is .select() with no args = *)
        if t != orig:
            p.write_text(t, encoding="utf-8")
            print(f"CHANGED restore: {p}")
        else:
            print(f"NO CHANGE restore: {p} (check SELECT manually)")
    else:
        print(f"MISSING restore: {p}")

    # ---------- 2. DELETE [id]/route.ts - add Audit Log for Delete forever ----------
    p2 = pathlib.Path(f"src/app/api/{api_dir}/[id]/route.ts")
    if p2.exists():
        t = p2.read_text(encoding="utf-8")
        orig = t
        # 2a. Import logAudit if missing
        if "logAudit" not in t:
            # Add after require-org-permission import
            t = re.sub(
                r"(import \{[^}]*require-org-permission[^}]*\} from '[^']+';)",
                r"\1\nimport { logAudit } from '@/lib/audit-log';",
                t, count=1
            )
            if "logAudit" not in t:
                # Fallback: add after first import
                t = t.replace("from 'next/server';", "from 'next/server';\nimport { logAudit } from '@/lib/audit-log';", 1)
        # 2b. Permanent delete block: fetch item first, then delete, then logAudit
        # Pattern: const { error } = await supabase.from('TABLE').delete().eq('id', params.id);
        # Replace with fetch + delete + log
        # Only if not already logging delete_permanent
        if f"{singular}.delete_permanent" not in t:
            # Find the permanent delete line
            m = re.search(
                rf"const \{{ error \}} = await supabase\.from\('{table}'\)\.delete\(\)\.eq\('id', params\.id\);",
                t
            )
            if m:
                replacement = (
                    f"const {{ data: __existing }} = await supabase.from('{table}').select('*').eq('id', params.id).maybeSingle();\n"
                    f"  const {{ error }} = await supabase.from('{table}').delete().eq('id', params.id);"
                )
                t = t.replace(m.group(0), replacement)
                # Now add logAudit after the error check for permanent delete
                # The next lines are: if (error) return ...; return NextResponse.json({ deleted: true });
                # We insert logAudit before that return, but only for the permanent path.
                # The permanent path is the LAST 'return NextResponse.json({ deleted: true });' in DELETE
                # Insert before it:
                # We need to be careful: there are two returns (soft + permanent). The permanent one follows the delete error check.
                # Insert log block right after 'if (error) return ...' that follows our delete
                # Use a targeted replacement: the delete error check + return
                old_tail = "if (error) return NextResponse.json({ error: error.message }, { status: 400 });\n  return NextResponse.json({ deleted: true });"
                # Only replace the LAST occurrence (permanent path)
                if old_tail in t:
                    idx = t.rfind(old_tail)
                    new_tail = (
                        "if (error) return NextResponse.json({ error: error.message }, { status: 400 });\n"
                        "  try {\n"
                        "    await logAudit(supabase, {\n"
                        f"      organizationId: ( __existing as any)?.organization_id,\n"
                        "      userId: user.id,\n"
                        "      userEmail: user.email,\n"
                        f"      action: '{singular}.delete_permanent',\n"
                        f"      entityType: '{singular}',\n"
                        "      entityId: params.id,\n"
                        "      entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',\n"
                        "      details: {},\n"
                        "    });\n"
                        "  } catch {}\n"
                        "  return NextResponse.json({ deleted: true });"
                    )
                    t = t[:idx] + new_tail + t[idx+len(old_tail):]
                else:
                    print(f"  WARN {p2}: could not find permanent delete tail to add logAudit")
            else:
                print(f"  WARN {p2}: permanent delete line not found, pattern may differ")
        if t != orig:
            p2.write_text(t, encoding="utf-8")
            print(f"CHANGED delete+Audit: {p2}")
        else:
            print(f"NO CHANGE delete: {p2} (already has delete_permanent log?)")
    else:
        print(f"MISSING [id] route: {p2}")

    # ---------- 3. TRASH PAGE - Key/Name fallback ----------
    tp = pathlib.Path(f"src/app/{api_dir}/trash/page.tsx")
    if tp.exists():
        t = tp.read_text(encoding="utf-8")
        orig = t
        # 3a. Expand interface: add summary + *_key fields if not present
        if "summary" not in t:
            t = t.replace("  key?: string | null;", "  key?: string | null;\n  summary?: string | null;\n  requirement_key?: string | null;\n  defect_key?: string | null;\n  test_case_key?: string | null;\n  test_plan_key?: string | null;\n  test_run_key?: string | null;")
        # 3b. displayName: title || name || summary
        t = re.sub(
            r"const displayName = \(x: TrashedItem\) => x\.name \|\| x\.title \|\| 'Untitled';",
            "const displayName = (x: TrashedItem) => x.title || x.name || (x as any).summary || 'Untitled';",
            t
        )
        t = re.sub(
            r"const displayName = \(x: TrashedItem\) => x\.title \|\| x\.name \|\| 'Untitled';",
            "const displayName = (x: TrashedItem) => x.title || x.name || (x as any).summary || 'Untitled';",
            t
        )
        # 3c. secondValue: if it uses key or code, expand to all key/code variants
        # Requirements/Defects/Test-Plans: x.key || '-'
        t = re.sub(
            r"const secondValue = \(x: TrashedItem\) => x\.key \|\| '-';",
            "const secondValue = (x: TrashedItem) => x.key || x.code || (x as any).requirement_key || (x as any).defect_key || (x as any).test_case_key || (x as any).test_plan_key || (x as any).test_run_key || '-';",
            t
        )
        # Test-Cases: x.code || '-'
        t = re.sub(
            r"const secondValue = \(x: TrashedItem\) => x\.code \|\| '-';",
            "const secondValue = (x: TrashedItem) => x.code || x.key || (x as any).test_case_key || (x as any).requirement_key || (x as any).defect_key || '-';",
            t
        )
        # Generic: x.key || x.code || '-'  or x.code || x.key || '-'
        t = re.sub(
            r"const secondValue = \(x: TrashedItem\) => x\.key \|\| x\.code \|\| '-';",
            "const secondValue = (x: TrashedItem) => x.key || x.code || (x as any).requirement_key || (x as any).defect_key || (x as any).test_case_key || (x as any).test_plan_key || (x as any).test_run_key || '-';",
            t
        )
        # Test-Runs: secondValue uses description - leave it, but add key fallback if description empty
        # It is usually: x.description || '-' -> keep, but also try key/code
        # Do NOT change description secondValue to key - description is correct for Test Runs
        if t != orig:
            tp.write_text(t, encoding="utf-8")
            print(f"CHANGED trash page: {tp}")
        else:
            print(f"NO CHANGE trash page: {tp} (check displayName/secondValue manually)")
    else:
        print(f"MISSING trash page: {tp}")

    # ---------- 4. LIST ROUTE - make sure Key/Code are returned ----------
    # src/app/api/<entity>/route.ts GET handler: if it selects explicit columns without key/code,
    # Trash will never receive them. Change explicit SELECT (without *) to SELECT('*')
    # BUT only if it has a .select('...') with explicit columns and no * and no join that needs *
    # We do a safe version: if GET selects 'id, title...' without key/code, add key, code to it?
    # Adding a non-existent column would break the query, so we use '*' instead.
    lp = pathlib.Path(f"src/app/api/{api_dir}/route.ts")
    if lp.exists():
        t = lp.read_text(encoding="utf-8")
        # Find .select('...') that does NOT contain * and is in GET (list)
        # We replace only the first such select that looks like a list select (contains 'id,')
        # If it already has *, skip
        if ".select('*')" not in t and ".select(\"*\")" not in t:
            # Look for select with explicit columns
            m = re.search(r"\.select\(['\"]([^'\"]*id,[^'\"]*)['\"]\)", t)
            if m:
                cols = m.group(1)
                # If it has a join like 'projects(' then it's already a join select, don't touch
                if "projects(" not in cols and "test_" not in cols.split(",")[0]:
                    # Replace that one select with '*'
                    t_new = t.replace(m.group(0), ".select('*')", 1)
                    # Only write if we are confident: check that this file is the list route
                    # List route has 'trash' handling
                    if "trash" in t.lower():
                        lp.write_text(t_new, encoding="utf-8")
                        print(f"CHANGED list route to SELECT *: {lp} (was: {cols[:80]}...)")
                    else:
                        print(f"SKIP list route (no trash handling): {lp}")
                else:
                    print(f"SKIP list route (has join): {lp}")
            else:
                print(f"SKIP list route (no explicit select found): {lp}")
        else:
            print(f"SKIP list route (already SELECT *): {lp}")
    print("---")

print("\nDONE")
print("Next: npm run build  <- must pass")
print("Then: git add . && git commit -m \"Fix Trash Restore + Key/Name + Delete forever Audit Log for 5 lists\" && git push")
print("\nTest after deploy:")
print("  Requirements: create REQ-901, Move to Trash, Trash should show Key (or Code), Restore should work, Delete forever should show in Audit Log as Deleted forever")
print("  Same for Test Plans, Test Cases, Test Runs, Defects")
print("\nIf Key still shows '-' after this fix, it means the Key was never saved on Create (POST does not save key/code).")
print("In that case paste src/app/api/requirements/route.ts POST handler - I will fix POST to save key/code.")
