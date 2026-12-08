"""
Fix Requirements detail JSON error:
- useEffect: const data = await res.json() with NO guard -> throws
  "Failed to execute 'json' on 'Response': Unexpected end of JSON input"
  when API returns empty body (stale .next, 500 with no body, etc.)
  projRes already had .catch(() => ({})), res did not.
- Same unguarded res.json() in save() and remove()
- Blue badge uses req.req_key but API returns key/code, so badge blank

Fix: add safeJson helper (text -> JSON.parse if non-empty, else {}),
use it for all 3 fetches, and display req_key || key || code.

Run: python fix_requirements_detail_json.py
Then: stop dev server, rm -rf .next, npm run build
Then: git add . && git commit -m "Fix Requirements detail empty-body JSON error + Key badge" && git push
"""
import pathlib, re

p = pathlib.Path("src/app/requirements/[id]/page.tsx")
t = p.read_text(encoding="utf-8")
orig = t

# 1. Interface: add key/code so badge can use them
if "req_key" in t and "key?:" not in t:
    t = t.replace(
        "  req_key?: string;",
        "  req_key?: string;\n  key?: string;\n  code?: string;"
    )

# 2. Add safeJson helper after useState lines / before AUTO_DISMISS
if "safeJson" not in t:
    t = t.replace(
        "  // AUTO_DISMISS_BANNERS",
        "  // Safe JSON: API can return empty body (500 / stale .next) -> res.json() throws\n"
        "  // 'Unexpected end of JSON input'. Parse text instead, return {} if empty.\n"
        "  const safeJson = async (r: Response) => { const txt = await r.text(); try { return txt ? JSON.parse(txt) : {}; } catch { return {}; } };\n\n"
        "  // AUTO_DISMISS_BANNERS"
    )

# 3. useEffect: res.json() -> safeJson(res)
t = t.replace(
    "        const data = await res.json();",
    "        const data = await safeJson(res);"
)
# projRes already has .catch, but make it safeJson too for consistency (keep catch)
t = t.replace(
    "        const projData = await projRes.json().catch(() => ({}));",
    "        const projData = await safeJson(projRes).catch(() => ({}));"
)

# 4. save(): res.json() -> safeJson
# save has: const data = await res.json();  (inside save, after PATCH)
# Replace ALL remaining bare res.json() with safeJson(res)
t = re.sub(
    r"const data = await res\.json\(\);",
    "const data = await safeJson(res);",
    t
)

# 5. Badge: {req.req_key} -> req_key || key || code
t = t.replace(
    "{req.req_key}",
    "{(req.req_key || (req as any).key || (req as any).code || '')}"
)
# Header title fallback: req?.req_key -> also try key/code
t = t.replace(
    "{req?.title || req?.req_key || 'Requirement Details'}",
    "{req?.title || (req as any)?.req_key || (req as any)?.key || (req as any)?.code || 'Requirement Details'}"
)

# 6. ConfirmDialog message was wrong: said "permanently delete" for Move to Trash
t = t.replace(
    'message="This will permanently delete this requirement and unlink it from any test cases. You can restore it from Trash."',
    'message="This will move this requirement to Trash. You can restore it from Trash."'
)
t = t.replace(
    'confirmLabel="Delete requirement"',
    'confirmLabel="Move to Trash"'
)

if t != orig:
    p.write_text(t, encoding="utf-8")
    print(f"CHANGED: {p}")
else:
    print(f"NO CHANGE: {p}")

print("\nNext: stop dev server (Ctrl+C), then rm -rf .next && npm run build")
print("Then: git add . && git commit -m \"Fix Requirements detail empty-body JSON error + Key badge\" && git push")
print("\nTest: open REQ-999 detail again. If API still returns empty, you will now see")
print("'Could not load requirement.' instead of the cryptic JSON error, and Vercel logs will show the API 500.")
print("If it loads, the blue badge should now show REQ-999 (from key/code).")
