"""
Fix invisible titles in light mode - New pages
Run from repo root: python fix_new_pages_title_visibility.py

Problem:
- /milestones/new: <h1 class="... text-white ...">New Milestone</h1>
  White on white in light mode -> invisible (your screenshot)
- Same pattern in other /new pages: Report Defect, New Project, etc.
  They use text-white unconditionally, but their header bg is white in light mode.

Fix:
- Only in src/app/**/new/page.tsx
- For every <h1 ...> that has text-white but NO dark:text-white,
  replace text-white with text-slate-900 dark:text-white
- Leaves dark-mode white intact, adds light-mode dark text
- Does NOT touch buttons (they are supposed to be white on purple)
"""
import pathlib, re

repo = pathlib.Path(".")
targets = list(repo.glob("src/app/**/new/page.tsx"))
# pathlib glob with ** works for new/ because no brackets
# Fallback: rglob if glob found 0
if not targets:
    targets = [p for p in repo.rglob("page.tsx") if "new" in p.parts and str(p).startswith("src/app/")]

print(f"Found {len(targets)} new pages:")
for p in targets:
    print(f"  - {p}")

changed = []
for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text

    def fix_h1(m):
        tag = m.group(0)
        # Only if it has text-white and no dark:text-white
        if "text-white" not in tag:
            return tag
        if "dark:text-white" in tag:
            return tag
        # Replace first text-white (the title color) with light+dark
        tag = tag.replace("text-white", "text-slate-900 dark:text-white", 1)
        return tag

    text = re.sub(r"<h1[^>]*>", fix_h1, text)

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(str(p))
        print(f"CHANGED: {p}")
    else:
        print(f"NO CHANGE: {p} (already has dark:text-white or no h1 text-white)")

print("\n" + "="*60)
if changed:
    print(f"DONE: Fixed {len(changed)} files")
    print("Next: npm run build && git add . && git commit -m \"Fix New pages title visibility in light mode\" && git push")
else:
    print("DONE: No files changed. Paste src/app/milestones/new/page.tsx and I'll give full file.")
