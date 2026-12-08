"""
Fix Audit Log Type filter - was checking only entityType, API returns entity_type
- Before: const typeVal = (log.entityType ?? log.type ?? '').toLowerCase()...
  -> entity_type is undefined, typeVal = '' -> never equals 'project', 'test_plan', etc.
  -> All Types works (skips check), any specific Type returns empty.
- After: check entity_type, entityType, type, resource_type, resourceType,
  and fallback to action prefix (e.g. "project.delete_permanent" -> "project")
  Normalize: lower, spaces/hyphens -> _, singularize trailing s (projects -> project)

Run: python fix_audit_log_type_filter.py
Then: stop dev, rm -rf .next, npm run build
Then: git add . && git commit -m "Fix Audit Log Type filter - check entity_type" && git push
"""
import pathlib, re

p = pathlib.Path("src/app/audit-log/page.tsx")
t = p.read_text(encoding="utf-8")
orig = t

# Replace the typeVal line with robust version
# Old: const typeVal = (log.entityType ?? log.type ?? '').toLowerCase().replace(/\s+/g, '_');
old_pattern = r"const typeVal = \(log\.entityType \?\? log\.type \?\? ''\)\.toLowerCase\(\)\.replace\(/\\s\+/g, '_'.*?\);"
new_code = """const __rawType = (log as any).entity_type ?? (log as any).entityType ?? (log as any).type ?? (log as any).resource_type ?? (log as any).resourceType ?? (log as any).category ?? (typeof (log as any).action === 'string' ? String((log as any).action).split('.')[0] : '');
    const __norm = (v: any) => String(v ?? '').toLowerCase().trim().replace(/[\\s-]+/g, '_').replace(/s$/, '');
    const typeVal = __norm(__rawType);
    const typeFilterNorm = __norm(filterType);"""

# Try exact old line first
if "const typeVal" in t:
    # Replace the whole line (up to semicolon) with new code
    t_new = re.sub(
        r"const typeVal = [^\n;]+;",
        new_code,
        t,
        count=1
    )
    # Also need to change the comparison to use typeFilterNorm
    # Old: if (filterType !== 'all' && typeVal !== filterType) return false;
    if "if (filterType !== 'all' && typeVal !== filterType)" in t_new:
        t_new = t_new.replace(
            "if (filterType !== 'all' && typeVal !== filterType) return false;",
            "if (filterType !== 'all' && typeVal !== typeFilterNorm) return false;"
        )
    t = t_new
else:
    print("WARN: typeVal line not found, searching for filterType logic")
    # Fallback: find any filterType comparison and patch it
    print(t[t.find("filterType"):t.find("filterType")+800])

if t != orig:
    p.write_text(t, encoding="utf-8")
    print(f"CHANGED: {p}")
    print(" - Type now checks entity_type + entityType + type + resource_type + action prefix")
    print(" - Normalizes spaces/hyphens/plurals: 'Test Plan' / 'test-plans' / 'test_plans' -> 'test_plan'")
else:
    print(f"NO CHANGE: {p} - paste the filter block")

print("\nNext: stop dev, rm -rf .next, npm run build")
print("Then: git add . && git commit -m \"Fix Audit Log Type filter - check entity_type\" && git push")
print("\nTest: Audit Log -> Type = Project -> should show only Project rows")
print("Type = Defect -> only Defect, Type = Test Run -> only Test Run, All Types -> all")
