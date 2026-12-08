"""
Fix 405 on GET /api/requirements/[id]
405 = Next.js found no GET export in that route file.
This script checks exports and restores a clean GET if it's missing/broken.

Run: python fix_requirements_405.py
Then: stop dev, rm -rf .next, npm run build
Then: git add . && git commit -m "Restore GET in requirements [id] route - was 405" && git push
"""
import pathlib, re

p = pathlib.Path("src/app/api/requirements/[id]/route.ts")
t = p.read_text(encoding="utf-8")

print("Exports in file:")
for m in re.finditer(r"export async function (\w+)", t):
    print(f"  - {m.group(1)} at line {t[:m.start()].count(chr(10))+1}")
print()

# Check GET exists at top level (not inside another function / comment)
has_get = "export async function GET" in t
print(f"Has GET: {has_get}")

# Check for obvious corruption: unbalanced braces, logAudit inserted inside GET
if "logAudit" in t:
    # Find where logAudit appears - should only be in DELETE, not GET/PATCH
    idx_get = t.find("export async function GET")
    idx_patch = t.find("export async function PATCH")
    idx_delete = t.find("export async function DELETE")
    idx_log = t.find("logAudit(supabase")
    print(f"GET at {idx_get}, PATCH at {idx_patch}, DELETE at {idx_delete}, first logAudit at {idx_log}")
    if idx_log != -1 and idx_delete != -1 and idx_log < idx_delete:
        print("WARNING: logAudit appears BEFORE DELETE - it was inserted in GET/PATCH, corrupting the file!")

if not has_get:
    # Insert clean GET at top, after imports
    clean_get = """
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

"""
    # Insert after last import line
    lines = t.splitlines()
    last_import_idx = -1
    for i, line in enumerate(lines):
        if line.strip().startswith("import "):
            last_import_idx = i
    if last_import_idx >= 0:
        lines.insert(last_import_idx + 1, clean_get)
        t = "\n".join(lines)
        p.write_text(t, encoding="utf-8")
        print(f"CHANGED: Restored missing GET in {p}")
    else:
        print("Could not find imports to insert GET after - paste file")
else:
    print("GET exists - if Vercel still returns 405, the GET is nested/commented/broken.")
    print("Paste the full file src/app/api/requirements/[id]/route.ts so I can see the brace mismatch.")
    # Also print GET snippet
    idx = t.find("export async function GET")
    print("\n--- GET snippet (first 800 chars) ---")
    print(t[idx:idx+800])

print("\nNext: stop dev, rm -rf .next, npm run build")
print("Check locally: grep -n 'export async function' src/app/api/requirements/\\[id\\]/route.ts  should show GET, PATCH, DELETE")
