"""
Fix broken header icons commit
Run from repo root: python fix_broken_header_icons.py

Fixes:
1. test-runs: CirclePlay does not exist in this lucide-react version -> PlayCircle
   Build error was: Module '"lucide-react"' has no exported member 'CirclePlay'
2. ai-assistant: script added a SECOND icon box (skip-check missed original box
   because original is not w-9 h-9). Restore it from previous commit.
3. traceability: icon not on same level as text -> force header wrapper to
   items-center + icon box self-center + remove top margin on title/subtitle
"""
import pathlib, re, subprocess, sys

def run(cmd):
    print(f"$ {cmd}")
    r = subprocess.run(cmd, shell=True, text=True, capture_output=True)
    if r.stdout: print(r.stdout)
    if r.stderr: print(r.stderr)
    return r

# --- 1. Test Runs: CirclePlay -> PlayCircle ---
p = pathlib.Path("src/app/test-runs/page.tsx")
if p.exists():
    t = p.read_text(encoding="utf-8")
    orig = t
    t = t.replace("CirclePlay", "PlayCircle")
    if t != orig:
        p.write_text(t, encoding="utf-8")
        print("FIXED: src/app/test-runs/page.tsx CirclePlay -> PlayCircle")
    else:
        print("NO CHANGE: test-runs already has PlayCircle")

# --- 2. AI Assistant: restore from previous commit (removes duplicate icon box) ---
# Previous commit is HEAD~1 = before the broken header-icons commit
# If HEAD~1 does not have the file (should not happen), skip
r = run("git show HEAD~1:src/app/ai-assistant/page.tsx")
if r.returncode == 0 and r.stdout.strip():
    pathlib.Path("src/app/ai-assistant/page.tsx").write_text(r.stdout, encoding="utf-8")
    print("FIXED: src/app/ai-assistant/page.tsx restored from HEAD~1 (duplicate icon removed)")
else:
    print("WARN: Could not restore ai-assistant from HEAD~1 - check git log")
    print("Manual fallback: git checkout HEAD~1 -- src/app/ai-assistant/page.tsx")

# --- 3. Traceability: align icon with text ---
p = pathlib.Path("src/app/traceability/page.tsx")
if p.exists():
    t = p.read_text(encoding="utf-8")
    orig = t
    # Find the header wrapper we added: <div className="flex items-center gap-2.5">
    # Ensure it is items-center (not items-start) and icon box is self-center
    # Add self-center to the icon box div if missing
    t = t.replace(
        'className="w-9 h-9 rounded-md bg-[#eef2ff]',
        'className="w-9 h-9 self-center rounded-md bg-[#eef2ff]'
    )
    # If wrapper is items-start, fix to items-center
    # Only for the wrapper that contains GitBranch - do a targeted replace
    # Find GitBranch icon box and walk back to its wrapper
    # Simpler: replace any "flex items-start gap-2.5" that is within 500 chars before GitBranch
    def fix_wrapper(m):
        block = m.group(0)
        block = block.replace("items-start", "items-center")
        return block
    # Apply to the chunk containing GitBranch
    # We do a regex that captures from the wrapper div to the GitBranch tag
    t = re.sub(
        r'(<div className="flex items-start gap-2\.5">.*?<GitBranch)',
        lambda m: m.group(0).replace("items-start", "items-center"),
        t, flags=re.DOTALL
    )
    # Remove top margin that pushes text down relative to icon:
    # In traceability, the <h1> or <p> may have mt-1 / mt-0.5 - remove mt- from the header h1/p
    # Only for the h1 that is inside the header wrapper (first h1 in file)
    h1_m = re.search(r"(<h1[^>]*className=\"[^\"]*)", t)
    if h1_m:
        cls_part = h1_m.group(1)
        # Remove mt-1, mt-0.5, mt-2 from h1 class
        new_cls = re.sub(r"\s*mt-\d+(\.\d+)?", "", cls_part)
        t = t[:h1_m.start(1)] + new_cls + t[h1_m.end(1):]
    if t != orig:
        p.write_text(t, encoding="utf-8")
        print("FIXED: src/app/traceability/page.tsx - icon aligned (self-center + items-center + removed h1 mt-)")
    else:
        print("NO CHANGE: traceability already aligned - if still off, paste its header for full file")

print("\n" + "="*60)
print("Next:")
print("  npm run build   <- must pass now (no CirclePlay error)")
print('  git add . && git commit -m "Fix header icons: PlayCircle + remove AI Assistant duplicate + align Traceability" && git push')
print("Vercel will redeploy from the fix commit.")
