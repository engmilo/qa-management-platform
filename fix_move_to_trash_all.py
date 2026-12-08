"""
Fix all detail pages: Delete -> Move to Trash
Run from repo root: python fix_move_to_trash_all.py

What it does:
- Only touches DETAIL pages: src/app/**/ [id] /page.tsx
- Skips Trash pages: any path containing /trash/
- Skips already-fixed Test Suites detail if it already says Move to Trash
- Renames:
    Delete button -> Move to Trash button
    Deleting... -> Moving to Trash...
    Delete this X? -> Move this X to Trash?
    ConfirmDialog confirmLabel="Delete" -> "Move to Trash"
    Dialog message "This cannot be undone" in detail pages
      -> "You can restore it from Trash."
- NEVER touches:
    Delete forever / Permanently delete / Deleted forever
    Trash pages, list pages, or any other file
"""
import pathlib, re, sys

repo = pathlib.Path(".")
# Find all detail pages: src/app/**/[id]/page.tsx
candidates = list(repo.glob("src/app/**/[id]/page.tsx"))
# Also cover (group) folders if any: src/app/**/([id])/page.tsx already covered by ** above
# Filter out trash pages
targets = []
for p in candidates:
    s = str(p).replace("\\", "/")
    if "/trash/" in s:
        print(f"SKIP trash page: {s}")
        continue
    targets.append(p)

print(f"Found {len(targets)} detail pages to check:")
for p in targets:
    print(f"  - {p}")

changed_files = []

for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text

    # --- 1) Button text: >Delete< -> >Move to Trash< ---
    # Avoid Delete forever: negative lookahead
    # Matches: >Delete<  >Delete</  >Delete </button> etc.
    text = re.sub(r">\s*Delete\s*(</)", r">Move to Trash\1", text)

    # --- 2) Ternary: 'Deleting...' -> 'Moving to Trash...' ---
    text = text.replace("Deleting...", "Moving to Trash...")
    text = text.replace("deleting ? 'Delete'", "deleting ? 'Moving to Trash...'")
    # Common pattern: {deleting ? 'Deleting...' : 'Delete'}
    text = re.sub(r"\{\s*deleting\s*\?\s*['\"]Moving to Trash\.\.\.['\"]\s*:\s*['\"]Delete['\"]\s*\}", "{deleting ? 'Moving to Trash...' : 'Move to Trash'}", text)
    text = re.sub(r"deleting\s*\?\s*['\"]Deleting\.\.\.['\"]\s*:\s*['\"]Delete['\"]", "deleting ? 'Moving to Trash...' : 'Move to Trash'", text)

    # --- 3) Standalone string literals: 'Delete' / "Delete" as label ---
    # Only when it's exactly Delete, not Delete forever / Delete this
    # e.g. confirmLabel="Delete" , title="Delete", label: 'Delete'
    # Use word boundary + not followed by space+forever / space+this
    # For quoted strings:
    def replace_exact_delete_quoted(m):
        quote = m.group(1)
        return f"{quote}Move to Trash{quote}"
    # 'Delete' or "Delete" - exact
    text = re.sub(r"""(['"])Delete\1""", replace_exact_delete_quoted, text)

    # --- 4) ConfirmDialog props ---
    # confirmLabel="Delete" already handled by #3, but also handle:
    # confirmLabel={deleting ? 'Deleting...' : 'Delete'} -> already handled
    # title="Delete this project?" -> "Move this project to Trash?"
    # title="Delete this milestone?" etc.
    def replace_delete_this_title(m):
        prefix = m.group(1)  # e.g. title=" or Delete this
        entity = m.group(2)  # e.g. project, milestone, test case
        suffix = m.group(3)  # ? or " etc.
        return f"{prefix}Move this {entity} to Trash{suffix}"
    # Patterns: Delete this project? / Delete this milestone? / Delete this test suite?
    text = re.sub(r"(Delete this\s+)([a-zA-Z\s]+?)(\?|\"|'|\.)", lambda m: f"Move this {m.group(2).strip()} to Trash{m.group(3)}", text)
    # Patterns: Delete {name}? -> Move {name} to Trash? - skip, too risky, leave

    # --- 5) Dialog message in detail pages: soft-delete should NOT say "cannot be undone" ---
    # Only in detail pages, the Move to Trash dialog should say restore is possible.
    # This is safe because Trash Delete-forever dialogs are in /trash/ pages which we skipped.
    # Replace common phrases:
    # "This cannot be undone." -> "You can restore it from Trash."
    # "This action cannot be undone." -> "You can restore it from Trash."
    text = text.replace("This action cannot be undone.", "You can restore it from Trash.")
    text = text.replace("This cannot be undone.", "You can restore it from Trash.")
    text = text.replace("This cannot be undone, even from Trash.", "You can restore it from Trash.")  # shouldn't happen in detail, but safe
    # "Are you sure you want to delete this..." -> "Are you sure you want to move this... to Trash?"
    text = re.sub(r"Are you sure you want to delete this\s+([a-zA-Z\s]+?)\?", r"Are you sure you want to move this \1 to Trash?", text, flags=re.IGNORECASE)
    # "This will delete..." -> "This will move... to Trash..."
    text = re.sub(r"This will delete\s+([a-zA-Z\s]+?)\.", r"This will move \1 to Trash.", text, flags=re.IGNORECASE)

    # --- 6) Aria / title attributes: aria-label="Delete" -> aria-label="Move to Trash" ---
    # Already handled by #3 for quoted, but also handle aria-label="Delete project" etc.
    text = re.sub(r'aria-label="Delete\s+([a-zA-Z\s]+?)"', r'aria-label="Move \1 to Trash"', text)

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed_files.append(str(p))
        print(f"CHANGED: {p}")
    else:
        print(f"NO CHANGE: {p} (already Move to Trash or no Delete button)")

print("\n" + "="*60)
if changed_files:
    print(f"DONE: Updated {len(changed_files)} files:")
    for f in changed_files:
        print(f"  - {f}")
    print("\nNext:")
    print("  npm run build")
    print("  git add . && git commit -m \"Rename Delete to Move to Trash in detail pages\" && git push")
else:
    print("DONE: No files needed changes.")
    print("Check: maybe your detail pages use a different label like 'Remove' or 'Archive'?")
    print("Paste one detail page if you still see Delete.")
