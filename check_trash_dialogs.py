"""
Check all Trash pages for broken Delete forever dialog
Run from repo root: python check_trash_dialogs.py

Correct dialog (Milestones Trash, confirmed working):
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
    <div className="w-full max-w-sm bg-white ..."> ... [Cancel] [Delete forever]

Broken dialog (Projects Trash screenshot):
  - Overlay is solid red (bg-red-600 / bg-[#dc2626]) instead of bg-black/60
  - Dialog is right-aligned / cut off (justify-end / items-end / right-0) instead of centered
  - No Cancel button, or dialog not centered
"""
import pathlib, re

app_dir = pathlib.Path("src") / "app"
trash_pages = sorted([p for p in app_dir.rglob("trash/page.tsx")])
print(f"Found {len(trash_pages)} Trash pages:")
for p in trash_pages:
    print(f"  - {p.as_posix()}")

print("\n" + "="*70)
for p in trash_pages:
    text = p.read_text(encoding="utf-8")
    issues = []
    # 1. Overlay color
    if "bg-black/60" not in text and "bg-black/50" not in text:
        issues.append("NO dim overlay bg-black/60")
    if "bg-red-600" in text or "bg-[#dc2626]" in text:
        # Check if red is used as OVERLAY (fixed inset-0 + bg-red) vs button (that's ok)
        if re.search(r"fixed inset-0[^>]*bg-(red|#dc2626)", text):
            issues.append("RED overlay (fixed inset-0 + bg-red) - should be bg-black/60")
    # 2. Centering
    if "items-center justify-center" not in text and "flex items-center justify-center" not in text:
        issues.append("Dialog NOT centered (no items-center justify-center)")
    if "justify-end" in text or "items-end" in text:
        issues.append("Dialog right/bottom aligned (justify-end/items-end) - cut off")
    # 3. Cancel button in dialog
    if "Cancel" not in text:
        issues.append("No Cancel button in dialog")
    # 4. Uses ConfirmDialog component?
    uses_confirm = "ConfirmDialog" in text
    status = "OK - centered + dim + Cancel" if not issues else "BROKEN: " + "; ".join(issues)
    print(f"{p.parent.parent.name:<15} {status}  {'[uses ConfirmDialog]' if uses_confirm else '[custom div dialog]'}")

print("\n" + "="*70)
print("If several show BROKEN, run fix_trash_dialogs_all.py next (I'll give it).")
print("If only Projects shows BROKEN, paste src/app/projects/trash/page.tsx for full file fix.")
