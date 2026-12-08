"""
Add filter to Audit Log: Action + Type + Search (frontend, no API change)
- Action: All, Created, Deleted, Deleted forever, Moved to Trash, Restored from Trash, Updated
- Type: All, Project, Requirement, Test Plan, Test Suite, Test Case, Test Run, Defect, Milestone
- Search: by Item name or By (user email)
- Clear button when any filter active
- Shows "X of Y entries" + empty state when no match

Run: python fix_audit_log_filter.py
Then: stop dev, rm -rf .next, npm run build
Then: git add . && git commit -m "Add Audit Log filters - Action Type Search" && git push
"""
import pathlib, re

p = pathlib.Path("src/app/audit-log/page.tsx")
if not p.exists():
    print(f"MISSING {p} - paste file")
    raise SystemExit

t = p.read_text(encoding="utf-8")
orig = t

# 1. Add filter state after existing useState for logs
# Find first useState for logs: const [logs, setLogs] or const [entries, setEntries] or const [items
m = re.search(r"const \[(logs|entries|items|data), set\w+\] = useState", t)
if m:
    var = m.group(1)
    print(f"Found list var: {var}")
    # Insert filter state after that line (first occurrence)
    # Find the line end
    idx = t.find(m.group(0))
    line_end = t.find("\n", idx)
    insert = (
        "\n  const [filterAction, setFilterAction] = useState('all');\n"
        "  const [filterType, setFilterType] = useState('all');\n"
        "  const [search, setSearch] = useState('');\n"
    )
    t = t[:line_end+1] + insert + t[line_end+1:]
else:
    print("WARN: could not find logs useState, add filter state manually")
    var = "logs"

# 2. Add filtered logic before return (before "if (loading)" or "return (")
# Insert before the first "return (" that renders the page (the main return, not early returns)
# Find "  return (" for the main render - the last return in file is usually main
# Safer: insert before "const filtered" if not exists, right before the main return
if "filteredLogs" not in t and "filtered" not in t:
    # Find the main return: search for "\n  return (\n    <div" 
    m2 = re.search(r"\n  return \(\n    <div", t)
    if m2:
        filtered_code = f"""
  // Audit Log filters - Action + Type + Search (frontend)
  const getFilterAction = (a: string) => {{
    const s = (a || '').toLowerCase();
    if (s.includes('delete_permanent') || s.includes('delete-forever')) return 'deleted_forever';
    if (s.includes('restore')) return 'restored';
    if (s.includes('move_to_trash') || s.includes('moved_to_trash') || s === 'trash') return 'moved_to_trash';
    if (s.endsWith('.delete') || s === 'delete' || s.endsWith('.deleted')) return 'deleted';
    if (s.includes('create')) return 'created';
    if (s.includes('update') || s.includes('edit')) return 'updated';
    return s;
  }};
  const filtered = ({var} ?? []).filter((log: any) => {{
    const actionKey = getFilterAction(log.action ?? log.actionType ?? '');
    if (filterAction !== 'all' && actionKey !== filterAction) return false;
    const typeVal = (log.entityType ?? log.type ?? '').toLowerCase().replace(/\\s+/g, '_');
    if (filterType !== 'all' && typeVal !== filterType) return false;
    if (search.trim()) {{
      const q = search.trim().toLowerCase();
      const hay = ((log.entityName ?? log.item ?? log.entity_name ?? '') + ' ' + (log.userEmail ?? log.user_email ?? log.by ?? '') + ' ' + (log.action ?? '')).toLowerCase();
      if (!hay.includes(q)) return false;
    }}
    return true;
  }});
  const hasFilter = filterAction !== 'all' || filterType !== 'all' || search.trim() !== '';
"""
        t = t[:m2.start()] + filtered_code + t[m2.start():]
    else:
        print("WARN: could not find main return to insert filtered logic")

# 3. Replace table rendering logs.map / entries.map with filtered.map
# Only the main table, not other maps (projects etc. - Audit Log has only logs map)
# Replace first occurrence of f"{var}.map(" with "filtered.map("
if f"{var}.map(" in t:
    t = t.replace(f"{var}.map(", "filtered.map(", 1)
    print(f"Replaced {var}.map -> filtered.map")
# Also handle {logs.length} count in table / empty state: keep original for total, filtered for shown
# If there's a "Trash is empty" style empty check using logs.length, replace with filtered.length
# e.g. {logs.length === 0 && ...} -> {filtered.length === 0 && ...}
t = re.sub(rf"\{{{var}\.length === 0", "{filtered.length === 0", t)

# 4. Insert filter UI before the table container
# Find the table wrapper: <div className="bg-white ... rounded-md overflow-hidden ..."> or <table
m3 = re.search(r'<div className="bg-white[^>]*>\s*<table', t)
if m3:
    filter_ui = """<div className="bg-white dark:bg-[#182232] border border-[#cbd5e1] dark:border-[#28374d] shadow-sm dark:shadow-none rounded-md px-4 py-3 mt-4 flex flex-wrap gap-2 items-center">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by item or user..." className="flex-1 min-w-[180px] bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-3 py-1.5 text-xs font-normal" />
        <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className="bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 text-xs font-normal">
          <option value="all">All Actions</option>
          <option value="created">Created</option>
          <option value="deleted">Deleted</option>
          <option value="deleted_forever">Deleted forever</option>
          <option value="moved_to_trash">Moved to Trash</option>
          <option value="restored">Restored from Trash</option>
          <option value="updated">Updated</option>
        </select>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="bg-white dark:bg-[#101622] text-slate-900 dark:text-white border border-[#b6c2cf] dark:border-[#28374d] rounded px-2 py-1.5 text-xs font-normal">
          <option value="all">All Types</option>
          <option value="project">Project</option>
          <option value="requirement">Requirement</option>
          <option value="test_plan">Test Plan</option>
          <option value="test_suite">Test Suite</option>
          <option value="test_case">Test Case</option>
          <option value="test_run">Test Run</option>
          <option value="defect">Defect</option>
          <option value="milestone">Milestone</option>
        </select>
        {hasFilter && <button onClick={() => { setFilterAction('all'); setFilterType('all'); setSearch(''); }} className="text-xs font-normal border border-slate-300 dark:border-slate-600 rounded px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700">Clear</button>}
        <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-auto">{filtered.length} of {(""" + var + """ ?? []).length} entries</span>
      </div>
      """
    t = t[:m3.start()] + filter_ui + t[m3.start():]
else:
    print("WARN: could not find table wrapper to insert filter UI - look for <table or bg-white div before table")
    # Fallback: insert before <table
    m4 = re.search(r"<table", t)
    if m4:
        filter_ui2 = """<div className="flex flex-wrap gap-2 items-center mt-4"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by item or user..." className="flex-1 min-w-[180px] border rounded px-3 py-1.5 text-xs" /><select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className="border rounded px-2 py-1.5 text-xs"><option value="all">All Actions</option><option value="created">Created</option><option value="deleted">Deleted</option><option value="deleted_forever">Deleted forever</option><option value="moved_to_trash">Moved to Trash</option><option value="restored">Restored from Trash</option><option value="updated">Updated</option></select><select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="border rounded px-2 py-1.5 text-xs"><option value="all">All Types</option><option value="project">Project</option><option value="requirement">Requirement</option><option value="test_plan">Test Plan</option><option value="test_suite">Test Suite</option><option value="test_case">Test Case</option><option value="test_run">Test Run</option><option value="defect">Defect</option><option value="milestone">Milestone</option></select>{hasFilter && <button onClick={() => { setFilterAction('all'); setFilterType('all'); setSearch(''); }} className="text-xs border rounded px-3 py-1.5">Clear</button>}</div>\n      """
        t = t[:m4.start()] + filter_ui2 + t[m4.start():]

if t != orig:
    p.write_text(t, encoding="utf-8")
    print(f"CHANGED: {p}")
else:
    print(f"NO CHANGE: {p} - paste audit-log/page.tsx")

print("\nNext: stop dev, rm -rf .next, npm run build")
print("Then: git add . && git commit -m \"Add Audit Log filters - Action Type Search\" && git push")
