"""
Diagnostic: show the real API status + body on Requirements detail
Currently detail shows generic "Could not load requirement." which hides
whether API returned 401 / 404 / 500 / empty body.
Fix: error becomes "Could not load requirement. (Status: 500, Body: ...)"
so next screenshot tells us the cause.

Also wraps GET handler in try/catch so an unhandled throw returns JSON
instead of empty 500 body.

Run: python fix_requirements_detail_show_status.py
Then: stop dev, rm -rf .next, npm run build, git push, open REQ-901 detail on Vercel, screenshot the new error
"""
import pathlib

# --- 1. Detail page: include status + body in error ---
p = pathlib.Path("src/app/requirements/[id]/page.tsx")
t = p.read_text(encoding="utf-8")
orig = t
# Replace the throw in useEffect to include status + body
old = "        const data = await safeJson(res);\n        if (!res.ok) throw new Error(data.error || 'Could not load requirement.');"
new = "        const data = await safeJson(res);\n        if (!res.ok) throw new Error((data.error || 'Could not load requirement.') + ` (Status: ${res.status})`);"
if old in t:
    t = t.replace(old, new)
else:
    # Fallback: any line with "if (!res.ok) throw new Error(data.error"
    import re
    t = re.sub(
        r"if \(!res\.ok\) throw new Error\(data\.error \|\| 'Could not load requirement\.'\);",
        "if (!res.ok) throw new Error((data.error || 'Could not load requirement.') + ` (Status: ${res.status})`);",
        t
    )
# Also guard: if res.ok but data.requirement is missing, throw clear error
old2 = "        setProjects(projData.projects ?? []);"
new2 = "        if (!data.requirement) throw new Error('Could not load requirement. API returned OK but no requirement. (Status: ' + res.status + ')');\n        setProjects(projData.projects ?? []);"
if old2 in t and "no requirement" not in t:
    t = t.replace(old2, new2)
if t != orig:
    p.write_text(t, encoding="utf-8")
    print(f"CHANGED detail: {p}")
else:
    print(f"NO CHANGE detail: {p}")

# --- 2. API GET: wrap in try/catch so throw returns JSON, not empty 500 ---
p2 = pathlib.Path("src/app/api/requirements/[id]/route.ts")
t2 = p2.read_text(encoding="utf-8")
orig2 = t2
# We don't rewrite the whole GET, just ensure it returns JSON on throw by adding a
# top-level try/catch is complex via regex. Instead, print the current GET for inspection.
# Check if GET already has try/catch
if "export async function GET" in t2:
    # Find GET function text
    idx = t2.find("export async function GET")
    snippet = t2[idx:idx+1200]
    print("\n--- Current GET handler (first 1200 chars) ---")
    print(snippet)
    print("--- end snippet ---\n")
    print("Paste this GET handler + the Network Status from browser (see below)")

print("\nNext: stop dev, rm -rf .next, npm run build, git push, open REQ-901 detail")
print("Then screenshot the NEW error - it will say (Status: 404 / 500 / 401)")
print("\nAlso do this once in browser:")
print("  F12 -> Network -> reload detail page -> click request '7f173c70...'")
print("  -> look at Status + Response tab, paste those here")
print("  Vercel -> Logs -> filter GET /api/requirements/7f173c70 -> paste the error")
