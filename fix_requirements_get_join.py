"""
Fix REQ-999 detail: GET /api/requirements/[id] returns empty / 404
- Detail GET uses .select('*, projects(id,name)') - if that join fails
  (no FK, RLS on projects blocks it, bad project_id), PostgREST errors
  and detail returns empty, while list (SELECT '*') still works.
- Detail page doesn't need the join: it already fetches /api/projects
  separately for the Project dropdown.
Fix: GET + PATCH use .select('*') only, return real DB error message
so next time you see the DB reason, not generic "Requirement not found."

Run: python fix_requirements_get_join.py
Then: stop dev server (Ctrl+C), rm -rf .next, npm run build
Then: git add . && git commit -m "Fix Requirements detail - remove projects join that broke GET" && git push
"""
import pathlib, re

p = pathlib.Path("src/app/api/requirements/[id]/route.ts")
if not p.exists():
    print(f"MISSING {p}")
    raise SystemExit

t = p.read_text(encoding="utf-8")
orig = t

# 1. Remove projects join from all selects in this file (GET + PATCH)
# '*, projects(id,name)' -> '*'
t = t.replace(".select('*, projects(id,name)')", ".select('*')")
t = t.replace('.select("*, projects(id,name)")', '.select("*")')
# Also handle variants with spaces: '*, projects (id, name)' etc.
t = re.sub(r"\.select\(['\"]\*,\s*projects\([^'\"]*\)['\"]\)", ".select('*')", t)

# 2. Make GET error return real DB message, not generic
# GET has: if (error || !data) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });
# Change to include error.message when error exists, so you can see why
# Only replace the FIRST occurrence (GET handler)
if "if (error || !data)" in t:
    t = t.replace(
        "if (error || !data) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });",
        "if (error) return NextResponse.json({ error: 'Requirement not found. DB: ' + error.message }, { status: 404 });\n  if (!data) return NextResponse.json({ error: 'Requirement not found.' }, { status: 404 });",
        1
    )

if t != orig:
    p.write_text(t, encoding="utf-8")
    print(f"CHANGED: {p}")
    print(" - Removed projects(id,name) join from GET/PATCH")
    print(" - GET now returns DB error message when join/query fails")
else:
    print(f"NO CHANGE: {p} - join already removed? Paste GET handler")

print("\nNext: stop dev server, rm -rf .next && npm run build")
print("Then: git add . && git commit -m \"Fix Requirements detail - remove projects join that broke GET\" && git push")
print("\nTest: open REQ-999 detail again on Vercel after deploy.")
print("If it still says Could not load, it will now show the DB reason, paste that error.")
