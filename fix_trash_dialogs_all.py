"""
Fix Delete forever dialog in ALL Trash pages - like Milestones Trash
Run from repo root: python fix_trash_dialogs_all.py

Bug (Projects Trash screenshot + pasted file):
- Outer dialog wrapper has a BUTTON class:
  <div className="text-xs font-normal bg-red-600 hover:bg-red-700 ... px-3.5 py-2 ...">
  No fixed, no inset-0, no bg-black/60, no centering -> big red block, cut off right
- Cancel button is also red (bg-[#dc2626]) instead of neutral
- Buttons are justify-start (left) instead of justify-end (right)

Fix (same as Milestones ConfirmDialog):
- Outer wrapper -> fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4
  + onClick to close on overlay click
- Inner dialog -> onClick stopPropagation
- Cancel button -> neutral white/slate, not red
- Buttons row -> justify-end
- Skips milestones/trash (already uses ConfirmDialog, correct)
"""
import pathlib, re

app_dir = pathlib.Path("src") / "app"
trash_pages = sorted([p for p in app_dir.rglob("trash/page.tsx")])
# Skip milestones - it already uses ConfirmDialog correctly
targets = [p for p in trash_pages if "milestones" not in p.parts]
print(f"Found {len(trash_pages)} Trash pages, fixing {len(targets)} (skip milestones):")
for p in targets:
    print(f"  - {p.as_posix()}")

changed = []
for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text

    # --- 1. Outer wrapper: button class -> centered dim overlay ---
    # Pattern: <div className="text-xs ... bg-red-600 ..."> that is immediately followed by inner dialog <div className="bg-white
    # We replace ONLY that outer div, not the Delete forever buttons (they are <button>, not <div>)
    def fix_outer(m):
        # m is the outer <div ...> tag
        return '<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => { setShowPermanent(false); setItemToDelete(null); }}>'

    # Find <div className="... bg-red-600 ..."> where next 300 chars contain bg-white dialog
    # Use a function with re.sub on all div opens, checking lookahead
    def patch_div(m):
        full = m.group(0)
        cls = m.group(1)
        # Only the dialog wrapper: has bg-red-600 + px-3.5 py-2 + rounded-md + whitespace-nowrap
        if "bg-red-600" not in cls:
            return full
        if "px-3.5" not in cls or "whitespace-nowrap" not in cls:
            return full
        start = m.end()
        ahead = text[start:start+400]
        if 'bg-white dark:bg-[#182232] rounded-lg' not in ahead:
            return full
        # This is the dialog wrapper - replace whole opening tag
        return '<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => { setShowPermanent(false); setItemToDelete(null); }}>'

    text = re.sub(r'<div className="([^"]*)">', patch_div, text)

    # --- 2. Inner dialog: add stopPropagation so clicking inside doesn't close ---
    text = text.replace(
        '<div className="bg-white dark:bg-[#182232] rounded-lg p-5 w-full max-w-md shadow-xl">',
        '<div className="bg-white dark:bg-[#182232] rounded-lg p-5 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>'
    )

    # --- 3. Cancel button: red -> neutral ---
    # Cancel is the <button> with onClick that sets setShowPermanent(false) + setItemToDelete(null)
    # and has red class bg-[#dc2626] or bg-red-600
    # We patch only buttons whose onClick contains setShowPermanent(false)
    def fix_cancel(m):
        full = m.group(0)
        # m groups: 1 = <button ...>, 2 = class, 3 = rest
        # Only if onClick in full contains setShowPermanent(false) AND class is red
        if "setShowPermanent(false)" not in full:
            return full
        if "bg-[#dc2626]" not in full and "bg-red-600" not in full:
            return full
        # Replace red class with neutral Cancel style
        full = full.replace("bg-[#dc2626] hover:bg-[#b91c1c] text-white", "bg-white dark:bg-[#1f2c3f] border border-[#d8dee4] dark:border-[#28374d] text-slate-700 dark:text-slate-200")
        full = full.replace("bg-red-600 hover:bg-red-700 text-white", "bg-white dark:bg-[#1f2c3f] border border-[#d8dee4] dark:border-[#28374d] text-slate-700 dark:text-slate-200")
        # Also normalize padding to match Milestones Cancel: px-3 py-2 rounded
        full = full.replace("px-3 py-1.5", "px-3 py-2")
        return full

    text = re.sub(r"<button[^>]*>", fix_cancel, text)

    # --- 4. Buttons row: justify-start -> justify-end (Cancel + Delete on right) ---
    # Only the dialog buttons row: <div className="flex gap-2 mt-5 justify-start">
    text = text.replace(
        '<div className="flex gap-2 mt-5 justify-start">',
        '<div className="flex gap-2 mt-5 justify-end">'
    )

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(p.as_posix())
        print(f"CHANGED: {p.as_posix()}")
    else:
        print(f"NO CHANGE: {p.as_posix()} (already fixed or pattern not found - paste file for full fix)")

print("\n" + "="*60)
if changed:
    print(f"DONE: Fixed {len(changed)} Trash pages")
    for c in changed:
        print(f"  - {c}")
    print("Next: npm run build")
    print('Then: git add . && git commit -m "Fix Trash Delete forever dialog: centered dim overlay + neutral Cancel" && git push')
    print("Then test: Projects Trash -> Delete forever -> should be centered, dim background, Cancel (white) + Delete forever (red), not cut off.")
else:
    print("DONE: No pages changed.")
