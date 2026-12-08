"""
Fix Audit Log - missing label for delete_permanent
Run from repo root: python fix_audit_log_labels.py

What it does:
- Finds the action label map / formatAction in src/app/audit-log/page.tsx
- Adds missing entries so delete_permanent shows as
  "Permanently deleted" instead of raw "milestone.delete_permanent"
- Also adds a fallback: any action ending in .delete_permanent
  -> "Permanently deleted", so future types are covered too
"""
import pathlib, re, sys

p = pathlib.Path("src/app/audit-log/page.tsx")
if not p.exists():
    print(f"NOT FOUND: {p} - run from repo root")
    sys.exit(1)

text = p.read_text(encoding="utf-8")
orig = text

# 1) Add explicit entries next to existing delete/restore entries
# Look for a line like: 'milestone.delete': 'Deleted',
# Insert after it if not already present.
labels_to_add = [
    ("milestone.delete_permanent", "Permanently deleted"),
    ("project.delete_permanent", "Permanently deleted"),
    ("test_suite.delete_permanent", "Permanently deleted"),
    ("test_plan.delete_permanent", "Permanently deleted"),
    ("test_case.delete_permanent", "Permanently deleted"),
    ("test_run.delete_permanent", "Permanently deleted"),
    ("requirement.delete_permanent", "Permanently deleted"),
    ("defect.delete_permanent", "Permanently deleted"),
]

for key, label in labels_to_add:
    if key in text:
        print(f"SKIP already has: {key}")
        continue
    # Try to insert after the matching base key, e.g. 'milestone.delete':
    base_key = key.replace(".delete_permanent", ".delete")
    # Pattern: 'base_key': '...' ,  or "base_key": "...",
    m = re.search(rf"(['\"]{re.escape(base_key)}['\"]\s*:\s*['\"][^'\"]+['\"]\s*,)", text)
    if m:
        insert_at = m.end()
        text = text[:insert_at] + f"\n      '{key}': '{label}'," + text[insert_at:]
        print(f"ADDED after {base_key}: {key}")
    else:
        print(f"WARN no base key found for: {base_key} - will rely on fallback")

# 2) Add fallback for any .delete_permanent action
# Find a function like: const formatAction = (action: string) => { ... }
# or: function formatAction(...) { ... } or: const getActionLabel = ...
# Insert fallback at top of that function if not already present.
if "delete_permanent" in orig and "Permanently deleted" in orig:
    print("Fallback may already exist - checking...")
    
if "endsWith('delete_permanent')" not in text and 'endsWith("delete_permanent")' not in text:
    # Find formatAction / getActionLabel / formatActionLabel function start
    m2 = re.search(r"(const\s+(formatAction|getActionLabel|formatActionLabel|actionLabel)\s*=\s*\(.*?\)\s*=>\s*\{)", text)
    if not m2:
        m2 = re.search(r"(function\s+(formatAction|getActionLabel|formatActionLabel)\s*\(.*?\)\s*\{)", text)
    if m2:
        insert_at = m2.end()
        fallback = "\n    if (action?.endsWith('delete_permanent')) return 'Permanently deleted';"
        # Need to know param name - try to extract first param
        # m2 group contains (action: string) or (a: string) - default to 'action'
        # If param is not named 'action', adjust
        func_sig = m2.group(0)
        param_match = re.search(r"\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*[:\)]", func_sig)
        param = param_match.group(1) if param_match else "action"
        fallback = f"\n    if ({param}?.endsWith('delete_permanent')) return 'Permanently deleted';"
        text = text[:insert_at] + fallback + text[insert_at:]
        print(f"ADDED fallback in {m2.group(0)[:60]}...")
    else:
        print("WARN: Could not find formatAction function - manual fix needed:")
        print("  Add at top of your action-label function:")
        print("    if (action?.endsWith('delete_permanent')) return 'Permanently deleted';")
else:
    print("SKIP fallback already exists")

if text == orig:
    print("No changes made - check file manually")
else:
    p.write_text(text, encoding="utf-8")
    print(f"\nDONE: Updated {p}")
    print("Then: npm run build && git add . && git commit -m \"Fix Audit Log delete_permanent label\" && git push")
