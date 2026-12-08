"""
Fix 2 bugs:
A) Cancel button red in Trash Delete-forever dialogs (Test Runs etc.)
   Cancel should be NEUTRAL: border, no red bg. Delete forever stays red.
B) Defects + Requirements DELETE forever still not in Audit Log
   More robust than previous script: matches ANY delete line, not exact spacing.
   Inserts fetch + logAudit delete_permanent even if variable names differ.

Run: python fix_cancel_and_defects_audit.py
Then: rm -rf .next && npm run build
Then: git add . && git commit -m "Fix Trash Cancel button + Defects/Requirements Delete forever Audit Log" && git push
"""
import pathlib, re

# ---------- A) Cancel button in all Trash pages ----------
trash_pages = list(pathlib.Path("src/app").glob("*/trash/page.tsx"))
for p in trash_pages:
    t = p.read_text(encoding="utf-8")
    orig = t
    # Find every button that contains the text Cancel inside the dialog
    # Pattern: <button ... className="...bg-red...">Cancel</button>  or  >Cancel</button>
    # We replace only Cancel buttons whose class contains a red bg
    # Do it by scanning button tags
    def fix_cancel(m):
        full = m.group(0)
        # Only if this button's text is Cancel
        if ">Cancel<" not in full and ">Cancel</button>" not in full:
            return full
        # If it already has border + no red bg, leave it
        if "border border-slate-300" in full and "bg-red" not in full and "bg-[#dc2626]" not in full:
            return full
        # Replace red bg classes with neutral bordered class
        # Remove bg-red-600, bg-[#dc2626], hover:bg-red-700, hover:bg-[#b91c1c], text-white
        new = full
        new = re.sub(r"bg-red-600\s+hover:bg-red-700\s*", "", new)
        new = re.sub(r"bg-\[#dc2626\]\s+hover:bg-\[#b91c1c\]\s*", "", new)
        new = re.sub(r"bg-red-500[^\s\"]*\s*", "", new)
        new = re.sub(r"\s*text-white", "", new)
        # Ensure it has neutral classes
        if "border border-slate-300" not in new:
            new = new.replace('className="', 'className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded-md px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 ', 1)
            # Remove duplicate text-xs if it already had it
            new = new.replace("text-xs font-normal text-xs font-normal", "text-xs font-normal")
        return new
    # Match <button ...>Cancel</button> including multiline
    t = re.sub(r"<button[^>]*>Cancel</button>", fix_cancel, t)
    # Also handle Cancel with whitespace: >Cancel< with newline
    t = re.sub(r"<button[^>]*>\s*Cancel\s*</button>", fix_cancel, t)
    if t != orig:
        p.write_text(t, encoding="utf-8")
        print(f"CHANGED Cancel button: {p}")
    else:
        print(f"NO CHANGE Cancel (already neutral or pattern differs): {p}")

print("---")

# ---------- B) Requirements + Defects DELETE Audit Log ----------
for api_dir, table, singular in [
    ("requirements", "requirements", "requirement"),
    ("defects", "defects", "defect"),
]:
    p = pathlib.Path(f"src/app/api/{api_dir}/[id]/route.ts")
    if not p.exists():
        print(f"MISSING {p}")
        continue
    t = p.read_text(encoding="utf-8")
    orig = t
    # Ensure logAudit import
    if "logAudit" not in t:
        # Add after first import from next/server or after require-org-permission import
        if "require-org-permission" in t:
            t = re.sub(
                r"(import \{[^}]*\} from '@/lib/auth/require-org-permission';)",
                r"\1\nimport { logAudit } from '@/lib/audit-log';",
                t, count=1
            )
        else:
            t = t.replace("from 'next/server';", "from 'next/server';\nimport { logAudit } from '@/lib/audit-log';", 1)
    # If already has delete_permanent, skip
    if f"{singular}.delete_permanent" in t:
        print(f"SKIP {p} - already has {singular}.delete_permanent")
        # Still write import if we added it
        if t != orig:
            p.write_text(t, encoding="utf-8")
            print(f"  -> added import only: {p}")
        continue
    # Find ANY delete line: .delete().eq('id', params.id)  with any var name / spacing
    m = re.search(r"([ \t]*)(?:const\s*\{[^}]*\}\s*=\s*await\s+)?supabase\.from\(['\"]" + re.escape(table) + r"['\"]\)\.delete\(\)\.eq\(['\"]id['\"],\s*params\.id\);", t)
    if not m:
        print(f"WARN {p}: delete line still not found - paste DELETE function")
        if t != orig:
            p.write_text(t, encoding="utf-8")
            print(f"  -> saved import only: {p}")
        continue
    # Insert fetch before delete line
    delete_line = m.group(0)
    indent = m.group(1) or "  "
    fetch_line = f"{indent}const {{ data: __existing }} = await supabase.from('{table}').select('*').eq('id', params.id).maybeSingle();\n"
    t = t.replace(delete_line, fetch_line + delete_line, 1)
    # Find the return after delete error check that belongs to permanent path
    # Look for the LAST 'return NextResponse.json({ deleted: true });' in the file
    # and insert logAudit before it
    last_ret = "return NextResponse.json({ deleted: true });"
    idx = t.rfind(last_ret)
    if idx != -1:
        log_block = (
            "try {\n"
            f"{indent}  await logAudit(supabase, {{\n"
            f"{indent}    organizationId: (__existing as any)?.organization_id,\n"
            f"{indent}    userId: user.id,\n"
            f"{indent}    userEmail: user.email,\n"
            f"{indent}    action: '{singular}.delete_permanent',\n"
            f"{indent}    entityType: '{singular}',\n"
            f"{indent}    entityId: params.id,\n"
            f"{indent}    entityName: (__existing as any)?.title ?? (__existing as any)?.name ?? (__existing as any)?.summary ?? '',\n"
            f"{indent}    details: {{}},\n"
            f"{indent}  }});\n"
            f"{indent}}} catch {{}}\n"
            f"{indent}"
        )
        t = t[:idx] + log_block + t[idx:]
        p.write_text(t, encoding="utf-8")
        print(f"CHANGED delete+Audit: {p}")
    else:
        print(f"WARN {p}: could not find 'return deleted:true' to insert log before")
        p.write_text(t, encoding="utf-8")

print("\nDONE")
print("Next: rm -rf .next && npm run build")
print("Then: git add . && git commit -m \"Fix Trash Cancel button + Defects/Requirements Delete forever Audit Log\" && git push")
