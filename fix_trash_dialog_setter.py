"""
Fix Trash dialog overlay setter name - per-page variable name
Run from repo root: python fix_trash_dialog_setter.py

Bug from fix_trash_dialogs_all.py:
- It hardcoded onClick={() => { setShowPermanent(false); setItemToDelete(null); }}
- But each Trash page names its state differently:
  Projects: itemToDelete / setItemToDelete
  Test Suites: suiteToDelete / setSuiteToDelete
  Defects: defectToDelete / setDefectToDelete (etc.)
- Build error: Cannot find name 'setItemToDelete' in test-suites/trash/page.tsx

Fix:
- For each trash page, find its real setter: const [xxxToDelete, setXxxToDelete]
- Replace the overlay onClick's setItemToDelete(null) with that page's real setter
- Leaves Projects (already correct) untouched
"""
import pathlib, re

app_dir = pathlib.Path("src") / "app"
trash_pages = sorted([p for p in app_dir.rglob("trash/page.tsx")])
# Skip milestones - uses ConfirmDialog, no overlay we added
targets = [p for p in trash_pages if "milestones" not in p.parts]

changed = []
for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text

    # Find real setter: const [xxxToDelete, setXxxToDelete] = useState...
    m = re.search(r"const\s*\[\s*(\w+ToDelete)\s*,\s*(set\w+ToDelete)\s*\]", text)
    if not m:
        print(f"SKIP: {p.as_posix()} - no xxxToDelete state found")
        continue
    var_name, setter = m.group(1), m.group(2)
    print(f"{p.parent.parent.name:<15} real setter = {setter} (var {var_name})")

    # Our overlay onClick we added: onClick={() => { setShowPermanent(false); setItemToDelete(null); }}
    # Replace ONLY in the overlay div (fixed inset-0 ...), not in Cancel buttons (they already use correct setter)
    # Overlay pattern is unique: <div className="fixed inset-0 ... onClick={() => { setShowPermanent(false); setItemToDelete(null); }}>
    if "setItemToDelete(null)" in text and setter != "setItemToDelete":
        # Replace only the overlay occurrence - it is in the fixed inset-0 div
        # Use regex to target that div specifically
        text = re.sub(
            r'(<div className="fixed inset-0[^>]*onClick=\{\(\) => \{ setShowPermanent\(false\); )setItemToDelete\(null\)',
            r'\1' + setter + '(null)',
            text
        )
        print(f"  -> fixed overlay onClick to {setter}(null)")

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(p.as_posix())
        print(f"CHANGED: {p.as_posix()}")
    else:
        print(f"NO CHANGE: {p.as_posix()} (already correct)")

print("\n" + "="*60)
if changed:
    print(f"DONE: Fixed {len(changed)} pages")
    for c in changed:
        print(f"  - {c}")
else:
    print("DONE: All pages already use correct setter.")
print("Next: npm run build  <- must pass now, no setItemToDelete error")
print('Then: git add . && git commit -m "Fix Trash dialog overlay setter per page" && git push')
