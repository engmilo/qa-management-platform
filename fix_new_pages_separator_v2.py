"""
Add separator (border-b) to all New pages - like Milestones / Defects
v2 - FIXED for Windows: previous version used startswith("src/app/") which
never matches on Windows (paths are src\\app\\...), so it found 0 files.

Run from repo root: python fix_new_pages_separator_v2.py
"""
import pathlib, re

# Use Path("src/app") directly - works on Windows + Mac/Linux
app_dir = pathlib.Path("src") / "app"
targets = sorted([p for p in app_dir.rglob("page.tsx") if "new" in p.parts])
print(f"Found {len(targets)} new pages:")
for p in targets:
    print(f"  - {p.as_posix()}")

SEPARATOR = " border-b border-[#e2e8f0] dark:border-[#28374d]"
changed = []

for p in targets:
    text = p.read_text(encoding="utf-8")
    orig = text
    # Snapshot for lookahead - patch_div reads from this, not the mutating text
    src = text

    def patch_div(m):
        full = m.group(0)
        cls = m.group(1)
        # Header div must look like a header:
        # - has padding: px-6 / p-6 / pt-6 (covers px-6 py-4, p-6 pb-4, pt-6, etc.)
        # - is NOT the outer card: card has rounded-md / shadow-sm
        if not ("px-6" in cls or "p-6" in cls or "pt-6" in cls):
            return full
        if "rounded" in cls or "shadow" in cls:
            return full
        if "border-b" in cls:
            return full  # already has separator
        # Look ahead: <h1> must be nearby (within 800 chars)
        start = m.end()
        ahead = src[start:start+800]
        if "<h1" not in ahead:
            return full
        h1_pos = ahead.find("<h1")
        # If a <label> or <input> appears before <h1>, this div is not the header
        label_pos = ahead.find("<label")
        input_pos = ahead.find("<input")
        select_pos = ahead.find("<select")
        if label_pos != -1 and label_pos < h1_pos:
            return full
        if input_pos != -1 and input_pos < h1_pos:
            return full
        if select_pos != -1 and select_pos < h1_pos:
            return full
        # Patch
        new_cls = cls + SEPARATOR
        return full.replace(f'"{cls}"', f'"{new_cls}"', 1)

    text = re.sub(r'<div className="([^"]*)">', patch_div, text)

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(p.as_posix())
        print(f"CHANGED: {p.as_posix()} - added border-b separator")
    else:
        print(f"NO CHANGE: {p.as_posix()} (already has border-b, or header not in px-6/p-6 div)")

print("\n" + "="*60)
if changed:
    print(f"DONE: Fixed {len(changed)} files")
    for c in changed:
        print(f"  - {c}")
    print("Next: npm run build")
    print('Then: git add . && git commit -m "Add separator to all New pages" && git push')
else:
    print("DONE: No files changed.")
    print("If a page still shows no line, paste its src/app/.../new/page.tsx and I'll give full file.")
