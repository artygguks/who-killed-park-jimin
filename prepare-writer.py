"""Build the portable, local-only Writer from the current source.
Run `node build.js --studio` first (scripts/check.sh does both), then: python3 prepare-writer.py
It starts from studio.html, which already switches the editor on, and adds the in-place editor.
The result goes to writer-preview/ and is never put in _site or published by Pages.
"""
from pathlib import Path
import shutil
import subprocess
import re
import tempfile

root = Path(__file__).resolve().parent
s = (root / "studio.html").read_text(encoding="utf-8")
js = (root / "writer-inline.js").read_text(encoding="utf-8")

def replace(old, new):
    global s
    if s.count(old) != 1:
        raise RuntimeError("Writer integration needs review: " + old[:100])
    s = s.replace(old, new, 1)

assert 'id="local-author-mode"' in s, "studio.html must come from node build.js --studio"
replace("  function putRec(t, id, rec) {", """  ST.inlineApply = function(records) {
    if(!NS.canEdit || !NS.author.local) return;
    if(NS.D().app) NS.ui.saveScroll();
    Object.entries(records).forEach(function(pair){
      if(pair[1]===null) delete NS.DRAFT[pair[0]];
      else NS.DRAFT[pair[0]]=NS.clone(pair[1]);
    });
    saveDraft();
  };
  function putRec(t, id, rec) {""")
# Exact profile identity instead of guessing from a reused picture.
replace("  function profAv(pid, size) {", "  function profAvRaw(pid, size) {")
replace("  function profAvRaw(pid, size) {", """  function profAv(pid,size) {
    var html=profAvRaw(pid,size);
    return NS.author.local ? html.replace(/^<span /,'<span data-w-profile="'+esc(pid)+'" ') : html;
  }
  function profAvRaw(pid, size) {""")
# Remove injected stylesheet from the reader export.
replace("head.querySelector('#local-author-mode')?.remove();",
        "head.querySelector('#local-author-mode')?.remove();head.querySelector('#writer-inline-style')?.remove();head.querySelector('#writer-github')?.remove();")
# Keep the editor script inline for portable/offline use; its marker is already
# excluded by the existing exportReader filter.
assert "NS_LOCAL_STUDIO = true" in js
gh = (root / "writer-github.js").read_text(encoding="utf-8")
replace("</body>", '<script id="writer-inline">' + js + '</script>\n<script id="writer-github">' + gh + '</script>\n</body>')

out = root / "writer-preview"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(s, encoding="utf-8")
shutil.copytree(root / "media", out / "media", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.mp3", "*.wav", "*.m4a", "*.ogg"))
# Validate all scripts if Node is present.
if shutil.which("node"):
    with tempfile.TemporaryDirectory() as tmp:
        for i, match in enumerate(re.finditer(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)):
            if not match.group(1).strip():
                continue
            p = Path(tmp) / ("%d.js" % i)
            p.write_text(match.group(1),encoding="utf-8")
            subprocess.run(["node","--check",str(p)],check=True)
    print("All writer scripts passed syntax checks.")
else:
    print("Node not available: skipped JS syntax checks.")
print("Writer preview:", out / "index.html")
print("Open on your own device. Do not publish this directory on the player site.")
