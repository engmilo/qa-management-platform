"""
Fix all detail pages: Delete -> Move to Trash - v2
Run from repo root: python fix_move_to_trash_all_v2.py

FIX vs v1: v1 used glob("src/app/**/[id]/page.tsx") which treats [id]
as a character-class pattern, so it found 0 files.
v2 uses rglob("page.tsx") and filters by folder name == "[id]".
"""
import pathlib, re

repo = pathlib.Path(".")
# Find ALL page.tsx, then filter to detail pages
all_pages = list(repo.rglob("page.tsx"))
targets = []
for p in all_pages:
    parts = [part for part in p.parts]
    # Must be src/app/.../[id]/page.tsx
    if "src" not in parts or "app" not in parts:
        continue
    if "[id]" not in parts:
        continue
    s = str(p).replace("\\", "/")
    if "/trash/" in s:
        print(f"SKIP trash page: {s}")
        continue
    # Must be inside src/app
    if not s.startswith("src/app/"):
        continue
    targets.append(p)

print(f"Found {len(targets)} detail pages:")
for p in targets:
    print(f"  - {p}")

changed = []
for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text

    # 1) >Delete< button (with or without icon, icon is separate element)
    text = re.sub(r">\s*Delete\s*(</)", r">Move to Trash\1", text)
    # 2) Deleting... -> Moving to Trash...
    text = text.replace("Deleting...", "Moving to Trash...")
    # 3) Exact quoted 'Delete' / "Delete"
    text = re.sub(r"""(['"])Delete\1""", r"\1Move to Trash\1", text)
    # 4) Ternary deleting ? 'Delete' : ...
    text = re.sub(r"deleting\s*\?\s*['\"]Moving to Trash\.\.\.['\"]\s*:\s*['\"]Delete['\"]", "deleting ? 'Moving to Trash...' : 'Move to Trash'", text)
    # 5) Delete this X? -> Move this X to Trash?
    text = re.sub(r"Delete this\s+([a-zA-Z\s]+?)(\?|\"|'|\.)", lambda m: f"Move this {m.group(1).strip()} to Trash{m.group(2)}", text)
    # 6) Detail dialog messages
    text = text.replace("This action cannot be undone.", "You can restore it from Trash.")
    text = text.replace("This cannot be undone.", "You can restore it from Trash.")
    text = re.sub(r"Are you sure you want to delete this\s+([a-zA-Z\s]+?)\?", r"Are you sure you want to move this \1 to Trash?", text, flags=re.IGNORECASE)
    text = re.sub(r"This will delete\s+([a-zA-Z\s]+?)\.", r"This will move \1 to Trash.", text, flags=re.IGNORECASE)
    text = re.sub(r'aria-label="Delete\s+([a-zA-Z\s]+?)"', r'aria-label="Move \1 to Trash"', text)

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(str(p))
        print(f"CHANGED: {p}")
    else:
        print(f"NO CHANGE: {p}")

print("\n" + "="*60)
if changed:
    print(f"DONE: Updated {len(changed)} files")
    for f in changed:
        print(f"  - {f}")
    print("\nNext: npm run build && git add . && git commit -m \"Rename Delete to Move to Trash in detail pages\" && git push")
else:
    print("DONE: No files changed - check if button uses different text like 'Remove'")
