"""
Fix AI Assistant icon to match others - put it in the same box
Run from repo root: python fix_ai_assistant_icon_box.py

Problem:
- Dashboard / Projects / etc: <div className="w-9 h-9 rounded-md bg-[#eef2ff] ..."><Icon /></div>
- AI Assistant: bare <Sparkles className="w-5 h-5 text-[#667eea]" /> with NO box
  Because fix_broken_header_icons.py restored it from HEAD~1 (original bare-icon version)

Fix:
- Finds bare <Sparkles ... /> near <h1>AI Assistant</h1>
- Wraps it in the exact same box as the others
- If it already has the box, does nothing
"""
import pathlib, re

p = pathlib.Path("src/app/ai-assistant/page.tsx")
if not p.exists():
    print("NOT FOUND: src/app/ai-assistant/page.tsx - run from repo root")
    raise SystemExit(1)

text = p.read_text(encoding="utf-8")
orig = text

# If AI Assistant already has the box (w-9 h-9 + Sparkles within 500 chars), skip
h1_idx = text.find("AI Assistant")
if h1_idx != -1:
    before = text[max(0, h1_idx-800):h1_idx]
    if "w-9 h-9" in before and "Sparkles" in before:
        print("NO CHANGE: AI Assistant already has the box")
        print("If screenshot still shows bare icon, hard-refresh (Ctrl+Shift+R) - localhost may be cached.")
        raise SystemExit(0)

# Find bare <Sparkles ... /> - not already inside a w-9 h-9 box
# Pattern: <Sparkles className="..." />  (self-closing)
m = re.search(r"<Sparkles[^>]*/>", text)
if not m:
    print("NO CHANGE: No <Sparkles /> found. Paste src/app/ai-assistant/page.tsx and I'll give full file.")
    raise SystemExit(0)

sparkles_tag = m.group(0)
# Normalize its class to match others: w-5 h-5 text-[#667eea]
# Keep whatever class it has if it already is w-5 h-5, else replace
if 'className=' in sparkles_tag:
    sparkles_fixed = re.sub(r'className="[^"]*"', 'className="w-5 h-5 text-[#667eea]"', sparkles_tag)
else:
    sparkles_fixed = sparkles_tag.replace("/>", ' className="w-5 h-5 text-[#667eea]" />')

boxed = (
    '<div className="w-9 h-9 rounded-md bg-[#eef2ff] dark:bg-[#1f2c3f] border border-[#e2e8f0] dark:border-[#28374d] flex items-center justify-center shrink-0">\n'
    f'                {sparkles_fixed}\n'
    f'              </div>'
)
text = text[:m.start()] + boxed + text[m.end():]

# Also: ensure the header wrapper has mb-* moved from <p> to wrapper, like the other pages
# Find wrapper <div className="flex items-center gap-2.5"> that now contains the box + h1
# and the <p> after h1 that has mb-*
# Do the same move as in the previous fix: p mb-* -> wrapper mb-*
wrapper_m = re.search(
    r'(<div className="flex items-center gap-2\.5)([^"]*)(">\s*<div className="w-9 h-9[^>]*>.*?<h1[^>]*>AI Assistant</h1>\s*<p[^>]*?)\s*mb-\d+',
    text, flags=re.DOTALL
)
if wrapper_m:
    # Remove mb- from p, add to wrapper
    # Rebuild: wrapper open + wrapper extra + mb + rest
    # Simpler: do two replaces in the header block
    # Find the header block first
    header_block_m = re.search(
        r'<div className="flex items-center gap-2\.5[^"]*">\s*<div className="w-9 h-9.*?</div>\s*</div>',
        text, flags=re.DOTALL
    )
    if header_block_m:
        block = header_block_m.group(0)
        mb = re.search(r"mb-\d+", block)
        if mb:
            mb_cls = mb.group(0)
            # Remove mb from p inside block
            block_fixed = re.sub(r'(<p[^>]*?)\s*mb-\d+', r'\1', block, count=1)
            # Add mb to wrapper if not already there
            if mb_cls not in block_fixed.split('">')[0]:
                block_fixed = block_fixed.replace(
                    '<div className="flex items-center gap-2.5">',
                    f'<div className="flex items-center gap-2.5 {mb_cls}">',
                    1
                )
            text = text[:header_block_m.start()] + block_fixed + text[header_block_m.end():]
            print(f"  + moved {mb_cls} from <p> to wrapper (so icon centers correctly)")

if text != orig:
    p.write_text(text, encoding="utf-8")
    print("CHANGED: src/app/ai-assistant/page.tsx - Sparkles now in same box as others")
    print("Next: npm run build")
    print('Then: git add . && git commit -m "Put AI Assistant icon in same box as other pages" && git push')
    print("Then hard-refresh (Ctrl+Shift+R) on /ai-assistant to bypass cache.")
else:
    print("NO CHANGE")
