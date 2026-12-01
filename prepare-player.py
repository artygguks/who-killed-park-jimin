from pathlib import Path
import re, json, base64, shutil, subprocess
source=Path("index.html")
s=source.read_text()
# Patch the player output only; never rewrite the source story or save storage.
def replace(old,new):
    global s
    if s.count(old)!=1: raise RuntimeError("Unexpected player source: "+old[:100])
    s=s.replace(old,new,1)
replace("    if(!NS.audioUrl(a.src))return transcriptBody(a);\n","")
replace("    return '<audio class=\"memo-media\" preload=\"none\" playsinline></audio>'+\n      '<div class=\"wave\"","    return '<div class=\"wave\"")
replace("      '<button class=\"memo-unmute\" data-a=\"pUnmute\" hidden>'+esc(NS.tr('Turn sound on'))+'</button>'+\n","")
replace("    var credit=NS.tr(a.credit||'Recorded audio · subtitles from the case file');","    var credit=NS.language()==='fr'?'Sous-titres en direct':'Live subtitles';")
replace("(url?'<a href=\"'+esc(url)+'\" target=\"_blank\" rel=\"noopener\">'+esc(NS.tr('Open the audio file'))+'</a>':'')+","''+")
replace("if (conv.live && devId === NS.mainDev() && NS.typingFor(conv.live)) out.push('<div class=\"typing\"><i></i><i></i><i></i></div>');","if (conv.live && devId === NS.mainDev()) out.push(NS.typingMarkup(conv.live));")
replace("if (NS.typingFor(r.id)) out.push('<div class=\"typing\"><i></i><i></i><i></i></div>');","out.push(NS.typingMarkup(r.id));")
replace("NS.dialoguesFor(conv.live).slice(-1) : [];","(NS.composingFor(conv.live)?[]:NS.dialoguesFor(conv.live).slice(-1)) : [];")
replace("var dl = NS.dialoguesFor(r.id).slice(-1);","var dl = NS.composingFor(r.id)?[]:NS.dialoguesFor(r.id).slice(-1);")
replace("(ms.length ? out.join('') : '<div class=\"sys\">No messages in this backup.</div>')","(out.length ? out.join('') : '<div class=\"sys\">No messages in this backup.</div>')")
replace("(sms ? 'Text Message' : 'iMessage') + '</button>')","(conv.live&&devId===NS.mainDev()?NS.composerMarkup(conv.live,sms?'Text Message':'iMessage'):(sms?'Text Message':'iMessage')) + '</button>')")
replace("esc(chips ? 'Choose a reply above' : 'Waiting for the investigation…')","NS.composerMarkup(r.id,chips ? 'Choose a reply above' : 'Waiting for the investigation…')")
replace("if (th) { var t = NS.typingFor(th); if (t !== lastTyping) { lastTyping = t; ui.rerender(); } }\n    }, 700);","if (th) { var t = th+':'+NS.typingFor(th); if (t !== lastTyping) { lastTyping = t; ui.rerender(); } NS.updateComposer(); } else lastTyping=null;\n    }, 120);")
# Remove actual recording sources from the deployed story, but preserve every cue and record.
pattern=r'window\.NS_STORY_ROWS=(\[.*?\]);</script>'
match=re.search(pattern,s)
assert match
rows=json.loads(match.group(1));key=b'hanseong-roof-0211'
count=0
for row in rows:
    if not row['k'].startswith('audio/'):continue
    a=json.loads(bytes(v^key[i%len(key)] for i,v in enumerate(base64.b64decode(row['x']))))
    a.pop('src',None)
    raw=json.dumps(a,ensure_ascii=False,separators=(',',':')).encode()
    row['x']=base64.b64encode(bytes(v^key[i%len(key)] for i,v in enumerate(raw))).decode()
    count+=1
assert count>=21, count
s=s[:match.start(1)]+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+s[match.end(1):]
replace("</body>",'<script src="player-experience.js"></script>\n</body>')
out=Path("_site");out.mkdir(exist_ok=True)
(out/"index.html").write_text(s)
shutil.copyfile(".nojekyll",out/".nojekyll")
shutil.copyfile("player-experience.js",out/"player-experience.js")
shutil.copytree("media",out/"media",dirs_exist_ok=True,ignore=shutil.ignore_patterns("*.mp3","*.wav","*.m4a","*.ogg"))
assert not list(out.rglob("*.mp3"))
assert "audio-preview.js" not in s
# Check all modified inline JS plus the new player script.
for i, m in enumerate(re.finditer(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)):
    if not m.group(1).strip():continue
    p=Path("/tmp")/("wkpj-inline-%d.js"%i)
    p.write_text(m.group(1));subprocess.run(["node","--check",str(p)],check=True,capture_output=True)
subprocess.run(["node","--check",str(out/"player-experience.js")],check=True)
print(f"Prepared {count} silent timed recording records; all inline scripts passed syntax checks.")
