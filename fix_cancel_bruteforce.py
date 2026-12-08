"""
Brute-force fix: Cancel button red in Trash Delete-forever dialogs
Previous script used <button...>Cancel</button> regex - missed Test Runs
because Cancel is on its own line / with whitespace.
This script: finds every "Cancel" in trash pages, looks back 1000 chars
for the nearest className="...", and replaces any red bg in THAT className
with neutral bordered style. Delete forever buttons (which say "Delete forever",
not "Cancel") are untouched.

Run: python fix_cancel_bruteforce.py
Then: stop dev, rm -rf .next, npm run build, git push
"""
import pathlib, re

NEUTRAL = "text-xs font-normal border border-slate-300 dark:border-slate-600 rounded-md px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700"

for p in sorted(pathlib.Path("src/app").glob("*/trash/page.tsx")):
    t = p.read_text(encoding="utf-8")
    orig = t
    # Find all Cancel occurrences
    # We need to process from last to first so offsets don't shift
    indices = [m.start() for m in re.finditer(r"Cancel", t)]
    for idx in reversed(indices):
        # Look back 1200 chars for className="..."
        start = max(0, idx - 1200)
        chunk = t[start:idx]
        # Find LAST className="..." in chunk (nearest to Cancel)
        m = None
        for mm in re.finditer(r'className="([^"]*)"', chunk):
            m = mm
        if not m:
            continue
        cls = m.group(1)
        # Only fix if this className has a red bg (Cancel should be neutral)
        if "bg-red" not in cls and "bg-[#dc2626]" not in cls and "bg-[#ef4444]" not in cls and "bg-red-600" not in cls:
            continue
        # Check that this className belongs to a button that says Cancel, not Delete forever
        # The text between className end and Cancel should NOT contain "Delete forever"
        after_cls = chunk[m.end():]
        if "Delete forever" in after_cls:
            continue
        # Replace the whole className with neutral
        abs_start = start + m.start(1)
        abs_end = start + m.end(1)
        t = t[:abs_start] + NEUTRAL + t[abs_end:]
    if t != orig:
        p.write_text(t, encoding="utf-8")
        print(f"CHANGED Cancel -> neutral: {p}")
    else:
        print(f"NO CHANGE: {p} - Cancel already neutral or pattern not found, paste dialog part")

print("\nNext: stop dev, rm -rf .next, npm run build")
print("Then: git add . && git commit -m \"Fix Trash Cancel button - was red like Delete forever\" && git push")
print("\nIf any file says NO CHANGE, paste its Delete-forever dialog part:")
print("  grep -n -A 5 -B 5 Cancel src/app/test-runs/trash/page.tsx")
