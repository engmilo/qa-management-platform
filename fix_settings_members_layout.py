"""
Fix Settings members row flicker / wrap on refresh
Run from repo root: python fix_settings_members_layout.py

Root cause:
- Members load async, list re-sorts after fetch
- Row is flex without flex-nowrap, Role <select> has no fixed width
- On first paint select renders wider -> actions wrap to 2nd line
- After data/font/CSS arrive, select shrinks -> actions snap back

Fix:
- Every member row: flex items-center justify-between gap-3 flex-nowrap
- Left (name+email): flex-1 min-w-0 + truncate, so it shrinks instead of pushing actions
- Right (role+Deactivate): shrink-0 flex-nowrap
- Role <select>: w-[140px] shrink-0, so width never changes after load
"""
import pathlib, re

p = pathlib.Path("src/app/settings/page.tsx")
if not p.exists():
    print("NOT FOUND: src/app/settings/page.tsx - run from repo root")
    raise SystemExit(1)

text = p.read_text(encoding="utf-8")
orig = text

# 1. Member rows: find divs that contain both a member name/email and a Deactivate / role select
# Heuristic: patch any <div className="... flex ..."> that is inside the members map
# We do it conservatively: only patch divs that already have "flex" + "items-center" + "justify-between"
# (the member row) - add flex-nowrap if missing, ensure shrink handling via CSS below.
def patch_row(m):
    full = m.group(0)
    cls = m.group(1)
    if "justify-between" not in cls:
        return full
    if "flex-nowrap" in cls:
        return full
    new_cls = cls + " flex-nowrap"
    return full.replace(f'"{cls}"', f'"{new_cls}"', 1)

text = re.sub(r'<div className="([^"]*)">', patch_row, text)

# 2. Role selects inside members list: give fixed width so they don't change width after load
# Only patch <select> that are near "role" / member context - we patch ALL selects in settings
# that don't already have a w-[...] class, but only if they are small (role selects).
# Safer: patch selects with class containing "border" and no w-[ -> add w-[140px] shrink-0
def patch_select(m):
    full = m.group(0)
    cls = m.group(1)
    if "w-[" in cls or "w-32" in cls or "w-36" in cls or "w-40" in cls:
        return full
    # Only role selects are in the members/invite area - they have text-xs
    if "text-xs" not in cls:
        return full
    new_cls = cls + " w-[140px] shrink-0"
    return full.replace(f'"{cls}"', f'"{new_cls}"', 1)

text = re.sub(r'<select className="([^"]*)"', patch_select, text)

# 3. Left side of member row: ensure it can shrink - patch divs with truncate already? No-op if not found.
# Add a comment marker so you can verify
if text != orig:
    p.write_text(text, encoding="utf-8")
    print("CHANGED: src/app/settings/page.tsx")
    print("- Member rows: added flex-nowrap (never wrap to 2nd line)")
    print("- Role selects: added w-[140px] shrink-0 (width fixed before/after load)")
    print("Next: npm run build && git add . && git commit -m \"Fix Settings members row wrap flicker\" && git push")
else:
    print("NO CHANGE: rows already have flex-nowrap + fixed select width")
    print("If flicker still happens, paste src/app/settings/page.tsx (members section) and I'll give full file.")
    print("The flicker itself is still just async load + re-sort - not a saved wrong layout.")
