"""
Add header icon box to all main list pages - like AI Assistant
Run from repo root: python fix_page_header_icons.py

AI Assistant header (correct):
  <div className="flex items-center gap-2.5">
    <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border ... flex items-center justify-center shrink-0">
      <Sparkles className="w-5 h-5 text-[#667eea]" />
    </div>
    <div>
      <h1>AI Assistant</h1>
      <p>Generate test cases...</p>
    </div>
  </div>

Other pages (wrong): just <h1>Title</h1><p>Subtitle</p> with no icon box.

Fix:
- For each src/app/<page>/page.tsx list page, finds <h1>...</h1> + <p>...</p> header
- Wraps it in the same flex + icon-box as AI Assistant
- Adds the lucide icon import if missing
- Skips AI Assistant (already has it) and skips pages that already have an icon box
- Skips /new and /[id] pages - only main list pages
"""
import pathlib, re

# page slug -> lucide icon (same as sidebar)
ICONS = {
    "dashboard": "LayoutDashboard",
    "projects": "FolderKanban",
    "milestones": "Flag",
    "requirements": "FileText",
    "test-plans": "ClipboardList",
    "test-suites": "Layers",
    "test-cases": "ListChecks",
    "test-runs": "CirclePlay",
    "defects": "Bug",
    "traceability": "GitBranch",
    "reports": "BarChart3",
    "audit-log": "History",
    "settings": "Settings",
    "ai-assistant": "Sparkles",  # already has it, will be skipped
}

app_dir = pathlib.Path("src") / "app"
# Only main list pages: src/app/<slug>/page.tsx where <slug> is exactly one level
targets = []
for slug in ICONS.keys():
    p = app_dir / slug / "page.tsx"
    if p.exists():
        targets.append((slug, p))
    else:
        print(f"NOT FOUND: {p.as_posix()}")

print(f"Found {len(targets)} main pages")

changed = []
for slug, p in targets:
    icon = ICONS[slug]
    text = p.read_text(encoding="utf-8")
    orig = text

    # Skip if already has an icon box right before h1 (AI Assistant style)
    # Heuristic: w-9 h-9 rounded-md + <Icon within 500 chars before <h1
    h1_idx = text.find("<h1")
    if h1_idx != -1:
        before = text[max(0, h1_idx-600):h1_idx]
        if "w-9 h-9" in before and icon in before:
            print(f"NO CHANGE: {p.as_posix()} - already has {icon} icon box")
            continue
        # Also skip if ANY w-9 h-9 icon box is just before h1 (even different icon)
        if "w-9 h-9" in before and "<h1" not in before:
            print(f"NO CHANGE: {p.as_posix()} - already has an icon box before h1")
            continue

    # Find <h1>...</h1> + <p>...</p> header pair
    # Use non-greedy, DOTALL
    m = re.search(r"(<h1[^>]*>.*?</h1>\s*<p[^>]*>.*?</p>)", text, flags=re.DOTALL)
    if not m:
        print(f"NO CHANGE: {p.as_posix()} - no <h1>+<p> header pair found, paste this file for full fix")
        continue

    header = m.group(1)
    # If header already inside a flex icon wrapper, skip (should have been caught above)
    new_header = (
        f'<div className="flex items-center gap-2.5">\n'
        f'              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">\n'
        f'                <{icon} className="w-5 h-5 text-[#667eea]" />\n'
        f'              </div>\n'
        f'              <div>\n'
        f'                {header}\n'
        f'              </div>\n'
        f'            </div>'
    )
    # Replace only the first occurrence
    text = text[:m.start()] + new_header + text[m.end():]

    # Ensure lucide import has the icon
    lucide_m = re.search(r"import\s*\{([^}]*)\}\s*from\s*['\"]lucide-react['\"]", text)
    if lucide_m:
        imports = lucide_m.group(1)
        if icon not in imports:
            # Add icon, keep alphabetical-ish: append at end
            new_imports = imports.rstrip() + f", {icon}" if imports.strip() else icon
            text = text[:lucide_m.start(1)] + new_imports + text[lucide_m.end(1):]
            print(f"  + added {icon} to lucide import")
    else:
        # No lucide import - add one after first import line
        text = re.sub(
            r"(import[^\n]*\n)",
            r"\1import { " + icon + " } from 'lucide-react';\n",
            text, count=1
        )
        print(f"  + added new lucide import for {icon}")

    if text != orig:
        p.write_text(text, encoding="utf-8")
        changed.append(p.as_posix())
        print(f"CHANGED: {p.as_posix()} - added {icon} header icon box")
    else:
        print(f"NO CHANGE: {p.as_posix()}")

print("\n" + "="*60)
if changed:
    print(f"DONE: Fixed {len(changed)} pages")
    for c in changed:
        print(f"  - {c}")
    print("Next: npm run build")
    print('Then: git add . && git commit -m "Add header icons to all main pages like AI Assistant" && git push')
else:
    print("DONE: No pages changed. If a page still has no icon, paste its src/app/.../page.tsx and I'll give full file.")
