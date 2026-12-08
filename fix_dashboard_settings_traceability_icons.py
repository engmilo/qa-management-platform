"""
Fix Dashboard + Settings missing icons + Traceability alignment
Run from repo root: python fix_dashboard_settings_traceability_icons.py

Root cause:
- Dashboard + Settings have TWO headers: empty-state (if !hasOrg) + main view.
  First script only patched the FIRST <h1>+<p> (empty-state), left main view bare.
  You see the main view, so icon looked missing.
- Traceability: subtitle <p> has mb-4. That extra bottom margin makes the
  text block taller, so items-center centers the icon against block+margin,
  not against the title. Fix: move mb-4 from <p> to outer wrapper.

Fix:
- Dashboard main view: wrap bare <h1>Dashboard</h1><p>...</p> in icon box
- Settings main view: wrap bare <h1>Organization Settings</h1><p>...</p> in icon box
- All three: move mb-5 / mb-4 from subtitle <p> to outer wrapper, so icon centers on title+subtitle
- Traceability: remove redundant self-center from icon box
"""
import pathlib, re

def fix_file(path, title, icon, subtitle_snippet):
    p = pathlib.Path(path)
    if not p.exists():
        print(f"NOT FOUND: {path}")
        return
    text = p.read_text(encoding="utf-8")
    orig = text

    # --- 1. Wrap BARE header (main view) that is NOT already inside an icon box ---
    # Bare header pattern: <h1 ...>Title</h1> + <p ...>...</p> that is NOT preceded
    # within 600 chars by w-9 h-9 icon box
    # We search for all occurrences and patch only bare ones.
    pattern = re.compile(
        r'(<h1[^>]*>' + re.escape(title) + r'</h1>\s*<p[^>]*>.*?</p>)',
        flags=re.DOTALL
    )
    # Collect matches first (to avoid offset issues, rebuild from end)
    matches = list(pattern.finditer(text))
    # Process from last to first so indices stay valid
    for m in reversed(matches):
        start = m.start()
        before = text[max(0, start-600):start]
        if "w-9 h-9" in before:
            continue  # already inside icon box (empty-state) - skip
        header = m.group(1)
        # Extract h1 and p separately to move mb- from p to wrapper
        h1_m = re.search(r"<h1[^>]*>.*?</h1>", header, flags=re.DOTALL)
        p_m = re.search(r"<p[^>]*>.*?</p>", header, flags=re.DOTALL)
        if not h1_m or not p_m:
            continue
        h1_tag = h1_m.group(0)
        p_tag = p_m.group(0)
        # Find mb-* in p_tag, e.g. mb-5 or mb-4
        mb_m = re.search(r"\s*mb-\d+", p_tag)
        mb_cls = mb_m.group(0).strip() if mb_m else "mb-5"
        # Remove mb-* from p_tag
        p_tag_fixed = re.sub(r"\s*mb-\d+", "", p_tag)
        # Build wrapped header - wrapper carries the mb-*
        wrapped = (
            f'<div className="flex items-center gap-2.5 {mb_cls}">\n'
            f'              <div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">\n'
            f'                <{icon} className="w-5 h-5 text-[#667eea]" />\n'
            f'              </div>\n'
            f'              <div>\n'
            f'                {h1_tag}\n'
            f'                {p_tag_fixed}\n'
            f'              </div>\n'
            f'            </div>'
        )
        text = text[:m.start()] + wrapped + text[m.end():]
        print(f"  + wrapped bare '{title}' header in {path}")

    # --- 2. Fix EXISTING icon boxes: move mb-* from subtitle <p> to outer wrapper ---
    # Find every icon-box wrapper: <div className="flex items-center gap-2.5..."> ... <h1>Title</h1> ... <p ... mb-*> ... </p>
    # We do it by regex on wrapper blocks
    def fix_existing_wrapper(m):
        block = m.group(0)
        # If wrapper already has mb-*, skip
        wrapper_open = re.search(r'<div className="flex items-center gap-2\.5([^"]*)">', block)
        if wrapper_open and "mb-" in wrapper_open.group(1):
            return block
        # Find p_tag with mb-* inside block
        p_m = re.search(r'(<p[^>]*?)\s*mb-\d+([^>]*>.*?</p>)', block, flags=re.DOTALL)
        if not p_m:
            return block
        mb = re.search(r"mb-\d+", p_m.group(0)).group(0)
        # Remove mb from p
        block_fixed = block.replace(p_m.group(0), p_m.group(1) + p_m.group(2), 1)
        # Add mb to wrapper
        block_fixed = block_fixed.replace(
            '<div className="flex items-center gap-2.5">',
            f'<div className="flex items-center gap-2.5 {mb}">',
            1
        )
        # Also handle wrapper with extra classes like "flex items-center gap-2.5" + other? Already covered
        return block_fixed

    # Apply to each wrapper block (non-greedy up to </div> of text div - use DOTALL with balanced-ish)
    # Simpler: find all occurrences of wrapper + icon + text div, up to the closing of text div
    # Use pattern that captures wrapper open + icon box + <div> + h1 + p + </div> + </div>
    wrapper_pat = re.compile(
        r'<div className="flex items-center gap-2\.5[^"]*">\s*<div className="w-9 h-9[^"]*">.*?</div>\s*<div>\s*<h1[^>]*>.*?</h1>\s*<p[^>]*>.*?</p>\s*</div>\s*</div>',
        flags=re.DOTALL
    )
    text, n = wrapper_pat.subn(fix_existing_wrapper, text)
    if n:
        print(f"  + checked {n} existing icon wrapper(s) in {path} (moved mb-* from <p> to wrapper if needed)")

    # --- 3. Traceability only: remove redundant self-center from icon box ---
    if "traceability" in path:
        if "self-center" in text:
            text = text.replace("w-9 h-9 self-center", "w-9 h-9")
            print(f"  + removed self-center from icon box in {path}")

    if text != orig:
        p.write_text(text, encoding="utf-8")
        print(f"CHANGED: {path}")
    else:
        print(f"NO CHANGE: {path}")

print("Fixing Dashboard...")
fix_file("src/app/dashboard/page.tsx", "Dashboard", "LayoutDashboard", "Overview")
print("\nFixing Settings...")
fix_file("src/app/settings/page.tsx", "Organization Settings", "Settings", "Manage your team")
print("\nFixing Traceability...")
fix_file("src/app/traceability/page.tsx", "Traceability", "GitBranch", "Requirements to Test Cases")

print("\n" + "="*60)
print("Next: npm run build")
print('Then: git add . && git commit -m "Fix Dashboard/Settings header icons + Traceability alignment" && git push')
print("Note: Do NOT run fix_page_header_icons.py again - it only patches the first <h1>.")
