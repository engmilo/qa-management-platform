"""
Check all page header icon sizes - are they all the same?
Run from repo root: python check_icon_sizes.py

Checks src/app/*/page.tsx main list pages:
- Box size: w-? h-? in the div that wraps the header icon
- Icon size: w-? h-? in the <Icon /> inside that box
Prints a table. Any row that is not w-9 h-9 / w-5 h-5 is off.
"""
import pathlib, re

app_dir = pathlib.Path("src") / "app"
pages = sorted([p for p in app_dir.glob("*/page.tsx")])

print(f"{'Page':<18} {'Box':<12} {'Icon':<12} {'Icon Name':<18} Status")
print("-" * 70)

for p in pages:
    text = p.read_text(encoding="utf-8")
    # Find all header icon boxes: <div className="w-? h-? ..."> <Icon ... />
    # Pattern: box div + icon tag
    boxes = re.findall(
        r'<div className="(w-\d+ h-\d+)[^"]*">\s*<(\w+)\s+className="(w-\d+ h-\d+)[^"]*"',
        text
    )
    # Also catch bare icons near <h1> (no box) - e.g. old AI Assistant style
    bare = []
    if not boxes:
        # Look for <Sparkles|... /> within 600 chars before first <h1>
        h1_idx = text.find("<h1")
        if h1_idx != -1:
            before = text[max(0, h1_idx-600):h1_idx]
            m = re.search(r"<(\w+)\s+className=\"(w-\d+ h-\d+)[^\"]*\"\s*/>", before)
            if m:
                bare.append((m.group(1), m.group(2)))
    slug = p.parent.name
    if boxes:
        for box_size, icon_name, icon_size in boxes:
            ok = "OK" if box_size == "w-9 h-9" and icon_size == "w-5 h-5" else "OFF <--"
            print(f"{slug:<18} {box_size:<12} {icon_size:<12} {icon_name:<18} {ok}")
    elif bare:
        for icon_name, icon_size in bare:
            print(f"{slug:<18} {'(no box)':<12} {icon_size:<12} {icon_name:<18} OFF - bare icon, no box <--")
    else:
        print(f"{slug:<18} {'(none)':<12} {'(none)':<12} {'':<18} NO HEADER ICON")

print("\nExpected for all: Box = w-9 h-9, Icon = w-5 h-5")
print("Sidebar icons are intentionally smaller (w-4 h-4) - this check is only page headers.")
