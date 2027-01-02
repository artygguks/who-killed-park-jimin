"""Build the portable, local-only Writer from the current source.
Run `node build.js --studio` first (scripts/check.sh does both), then: python3 prepare-writer.py
It starts from studio.html, which already switches the editor on, and adds the in-place editor.
The result goes to writer-preview/ and is never put in _site or published by Pages.
"""
from pathlib import Path
import json
import shutil
import subprocess
import re
import tempfile

root = Path(__file__).resolve().parent
s = (root / "studio.html").read_text(encoding="utf-8")
s = re.sub(r'<script id="private-reader-export">.*?</script>\s*', '', s, flags=re.S)
studio_source = s
js = (root / "writer-inline.js").read_text(encoding="utf-8")

def replace(old, new):
    global s
    if s.count(old) != 1:
        raise RuntimeError("Writer integration needs review: " + old[:100])
    s = s.replace(old, new, 1)

assert 'id="local-author-mode"' in s, "studio.html must come from node build.js --studio"
# The pictures sit beside the page in writer-preview/media and load when they are shown, as on the
# public site. Packed inside the page they made it 159 MB, downloaded whole at every opening, and it
# grew with every upload. Only the small set used inside SVG evidence stays embedded.
roll = re.search(r'const rollMedia = (\{[^\n]*?\}); /\* local rolls \*/', s)
assert roll, "Missing local photo collection"
separate = sorted(json.loads(roll.group(1)))
assert all((root / name).is_file() for name in separate)
s = s[:roll.start()] + 'const rollMedia = {}; window.NS_SEPARATE_MEDIA = ' + json.dumps(separate) + ';' + s[roll.end():]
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
# Bundle the tested player shell. Media come from the Writer's existing embedded images.
release = (root / '_site/index.html').read_text(encoding='utf-8')
release, count = re.subn(r'window\.NS_STORY_ROWS=\[.*?\];</script>', 'window.NS_STORY_ROWS=@@PORTABLE_ROWS@@;</script>', release, count=1, flags=re.S)
assert count == 1
release, count = re.subn(r'<script>/\* Pictures are packed.*?</script>', '<script>window.NS_EMBEDDED_MEDIA=@@PORTABLE_MEDIA@@;</script>', release, count=1, flags=re.S)
assert count == 1
external_scripts = re.findall(r'<script src="player-experience\.js(?:\?v=[0-9a-f]+)?"></script>', release)
assert len(external_scripts) == 1
external = external_scripts[0]
release = release.replace(external, '<script>' + (root / 'player-experience.js').read_text().replace('</script', '<\\/script') + '</script>')
projection = (root / 'src/reader-release.js').read_text()
portable = '<script id="private-reader-export">' + projection + '\nwindow.NS.author.readerTemplate=' + json.dumps(release, ensure_ascii=False).replace('<','\\u003c') + ';</script>'
(root / 'studio.html').write_text(studio_source.replace('</body>', portable + '\n</body>'), encoding='utf-8')
assert "NS_LOCAL_STUDIO = true" in js
gh = (root / "writer-merge.js").read_text(encoding="utf-8") + "\n" + (root / "writer-github.js").read_text(encoding="utf-8")
replace("</body>", portable + '\n<script id="writer-inline">' + js + '</script>\n<script id="writer-github">' + gh + '</script>\n</body>')

out = root / "writer-preview"
out.mkdir(exist_ok=True)
# Use the same timed player in the author preview (not the other Reader-only patches).
# The controls must also be present when a recording has no actual audio asset.
replace("    if(!NS.audioUrl(a.src))return transcriptBody(a);\n","")
replace("    return '<audio class=\"memo-media\" preload=\"none\" playsinline></audio>'+\n      '<div class=\"wave\"","    return '<div class=\"wave\"")
replace("      '<button class=\"memo-unmute\" data-a=\"pUnmute\" hidden>'+esc(NS.tr('Turn sound on'))+'</button>'+\n","")
player_source = (root / "player-experience.js").read_text(encoding="utf-8")
cut = '  // Do not load or play recordings, even when an older save contains their references.'
assert player_source.count(cut) == 1
author_player = player_source.split(cut,1)[0] + "})();\n"
replace("</body>", '<script id="private-timed-player">' + author_player + '</script>\n</body>')
(out / "index.html").write_text(s, encoding="utf-8")
shutil.copytree(root / "media", out / "media", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.mp3", "*.wav", "*.m4a", "*.ogg"))
size = (out / "index.html").stat().st_size
assert size < 40_000_000, "The Writer page is %d MB: pictures must stay in media/, not inside the page" % (size // 1_000_000)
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
