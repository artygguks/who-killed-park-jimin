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
# French interface fixes: lock screen wording, mail recipient label, contact card action.
replace('"Swipe up to open": "Faites glisser jusqu\'à ouvrir",','"Swipe up to open": "Balayez vers le haut pour ouvrir",')
replace('"Swipe up to unlock": "Faites glisser vers le haut pour déverrouiller",','"Swipe up to unlock": "Balayez vers le haut pour déverrouiller",')
replace('"To:": "Pour :",','"To:": "À :",\n  "Open Messages": "Ouvrir dans Messages",')
replace("'To: ' + (m.toName || m.to)","NS.tr('To:') + ' ' + NS.tr(m.toName || m.to)")
replace('"Sent": "Envoyé",','"Sent": "Envoyés",')
replace("""<div class="mt">To: ' + esc(m.toName || m.to || '') + (m.cc ? ' · Cc: ' + esc(m.cc) : '')""","""<div class="mt">' + esc(NS.tr('To:')) + ' ' + esc(NS.tr(m.toName || m.to || '')) + (m.cc ? ' · Cc: ' + esc(m.cc) : '')""")
replace('"Office of the Principal": "Bureau du Directeur général",','"Office of the Principal": "Bureau du proviseur",')
# Restore timed captions on close/pagehide and pace the actual Evidence follow-ups.
replace("window.addEventListener('pagehide',P.stop);","window.addEventListener('pagehide',()=>P.stop());")
replace("function push(s, lines) { (lines || []).forEach(function (l) { s.log.push({ w: l.w, x: l.x, k: l.k }); }); }","function push(s, lines) { NS.ivQueue(s,lines); }")
replace("NS.flag('iv:' + iv.id);","NS.ivFlag(s,'iv:' + iv.id);")
replace("s.log.push({ w: 'sys', x: 'Statement added to Case Files.' });","push(s,[{w:'sys',x:'Statement added to Case Files.'}]);")
replace("s.log.push({ w: 'sys', x: 'The interview ended before you caught every lie. Start over to try again.' });","push(s,[{w:'sys',x:'The interview ended before you caught every lie. Start over to try again.'}]);")
replace("s.log.push({ w: 'me', x: q.q }); push(s, q.a);","push(s,[{w:'me',x:q.q}]); push(s, q.a);")
replace("s.log.push({ w: 'sys', x: 'You let it go. He looks relieved.' });","push(s,[{w:'sys',x:'You let it go. He looks relieved.'}]);")
replace("s.log.push({ w: 'ev', k: k });","push(s,[{w:'ev',k:k}]);")
replace("s.log.push({ w: 'sys', x: step.bad || 'That doesn\\'t prove anything.' });","push(s,[{w:'sys',x:step.bad || 'That doesn\\'t prove anything.'}]);")
replace("s.log.push({ w: 'sys', x: '💡 ' + NS.tr('Pointer') + ': ' + NS.tr(helps[s.help]) });","push(s,[{w:'sys',x:'💡 '+NS.tr('Pointer')+': '+NS.tr(helps[s.help])}]);")
replace("var s = ivState(iv.id); fn(iv, s, el); rerenderBottom();","var s = ivState(iv.id); if(NS.ivBusy(s))return; fn(iv, s, el); rerenderBottom();")
replace("var s = ivState(iv.id), step = iv.steps[s.s], k = el.dataset.k;","var s = ivState(iv.id), step = iv.steps[s.s], k = el.dataset.k; if(NS.ivBusy(s)){ui.closeLayer();return;}")
replace("var html = h.nav({ back: 'Interviews', right: '' })","if(NS.ivBusy(s))chips='';\n    var html = h.nav({ back: 'Interviews', right: '' })")
replace("s.log.map(function (l) { return bubble(l); }).join('') + '</div></div>'","s.log.map(function (l) { return bubble(l); }).join('') + NS.ivPacingMarkup(s) + '</div></div>'")
replace("'<div class=\"inputbar ivbar\" style=\"flex-direction:column;align-items:stretch\"><div class=\"chips\">' + chips + '</div></div>'","'<div class=\"inputbar ivbar\" style=\"flex-direction:column;align-items:stretch\"><div class=\"chips\">' + chips + '</div>'+NS.ivComposeMarkup(s,iv.id)+'</div>'")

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
exec(Path('progression.py').read_text())
match=re.search(pattern,s)
s=s[:match.start(1)]+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+s[match.end(1):]
replace("</body>",'<script src="player-experience.js"></script>\n</body>')
out=Path("_site");out.mkdir(exist_ok=True)
(out/"index.html").write_text(s)
shutil.copyfile(".nojekyll",out/".nojekyll")
shutil.copyfile("player-experience.js",out/"player-experience.js")
shutil.copytree("media",out/"media",dirs_exist_ok=True,ignore=shutil.ignore_patterns("*.mp3","*.wav","*.m4a","*.ogg"))
assert not list(out.rglob("*.mp3"))
assert "audio-preview.js" not in s
# Allow the shared pacing queue to rebase overdue live messages before the original tick.
# Apply to the generated release HTML; all narrative and progression gates stay intact.
release=out/"index.html"
s=release.read_text()
replace("var now = Date.now(), ran = false;\n    NS.S.pending.sort","var now = Date.now(), ran = false;\n    if(NS.pacePending)NS.pacePending(now);\n    NS.S.pending.sort")
release.write_text(s)

# Fix live bubble delivery rather than injecting entire multi-line messages at once.
replace("if (!NS.preview.all && !NS.timeOk(m.t, devId)) return false;\n      return true;", "if (!NS.preview.all && !NS.timeOk(m.t, devId)) return false;\n      if(c.live&&devId===NS.mainDev()&&NS.liveStaticVisible&&!NS.liveStaticVisible(c,m))return false;\n      return true;")
replace("aud: a.aud, silent: a.silent });", "aud: a.aud, silent: a.silent, paced:true, chatFull:a.chatFull,chatIndex:a.chatIndex,chatCount:a.chatCount,chatFinal:a.chatFinal,sourceKey:a.sourceKey });")
replace("from: 'me', x: a.x, img: a.img, doc: a.doc });","from: 'me', x: a.x, img: a.img, doc: a.doc, aud:a.aud,paced:true,chatFull:a.chatFull,chatIndex:a.chatIndex,chatCount:a.chatCount,chatFinal:a.chatFinal,sourceKey:a.sourceKey });")
replace("var f = tm.from === 'me' ? owner : tm.from, tk = 't:' + tm.id, docs", "var f = tm.from === 'me' ? owner : tm.from, tk = tm.sourceKey || 't:' + tm.id, docs")
replace("lv.push({ id: tm.id, f: f, t: tm.t, x: tm.x, aud: tm.aud, tkey: tk, live: true });", "lv.push({ id: tm.sourceKey?tm.sourceKey.split(':').pop():tm.id, f: f, t: tm.t, x: tm.paced&&NS.chatText?NS.chatText(tm):tm.x, aud: tm.aud, tkey: tk, live: true, paced:tm.paced });")
replace("if (!m.x || m.f === 'sys') return [m];","if (!m.x || m.f === 'sys' || m.paced) return [m];")
replace("if (!m.x || m.from === 'sys') return [m];","if (!m.x || m.from === 'sys') return [m];\n      if(m.paced)return [Object.assign({},m,{x:NS.chatText?NS.chatText(m):m.x})];")
replace("text: tm.x || (tm.img ? '[Photo]' : tm.doc ? '[Attachment]' : '')","text: (tm.chatFinal&&tm.chatFull?tm.chatFull:tm.x) || (tm.img ? '[Photo]' : tm.doc ? '[Attachment]' : '')")
replace("sub: 'Investigation channel', text: tm.x, app: 'evidence'","sub: 'Investigation channel', text: tm.chatFinal&&tm.chatFull?tm.chatFull:tm.x, app: 'evidence'")
replace("if (th) { var t = th+':'+NS.typingFor(th);", "if (th) { var info=NS.typingInfo(th);var t = th+':'+(info?info.side+':'+info.key:'idle');")
# Keep the timeline of delivered bubbles stable if the story changes the clock.
replace("m.t = m.t || NS.caseNow();\n    arr.push(m);","m.t = m.t || NS.caseNow();\n    if(m.paced&&arr.length&&arr[arr.length-1].t>m.t)m.t=arr[arr.length-1].t;\n    arr.push(m);")
# A stable composer and realistic no-double-indicator rendering.
replace("</body>",'<style>.wkpj-compose{min-height:1em}.fld:has(.wkpj-compose){display:flex;align-items:flex-end;min-height:38px;max-height:108px;overflow:auto}.typing{flex-shrink:0}.chat{overflow-anchor:none}</style>\n</body>')

release.write_text(s)

# Preserve the mounted live conversation, including its scroll container, media and typing dots.
replace("var old = els.stack.querySelector('.view');\n    NS.player?.stopWithin(els.stack);","var old = els.stack.querySelector('.view');\n    var chatKey=NS.S.active+':'+rkey(app,r);\n    if(!anim&&old&&old.dataset.chatKey===chatKey&&NS.updateLiveView&&NS.updateLiveView(old,html)){renderStatus();NS.emit('view',app,r);return;}\n    NS.player?.stopWithin(els.stack);")
replace("var v = els.stack.querySelector('.view');\n    if (v && !v.querySelector", "var v = els.stack.querySelector('.view');\n    if(v)v.dataset.chatKey=chatKey;\n    if (v && !v.querySelector")
replace("ui.rerender = function () { if (NS.D().app) { saveScroll(); renderView(); } };","var queuedChatFrame=0;\n  ui.rerender = function () { if (!NS.D().app)return; var current=els.stack.querySelector('.view'),route=ui.route(),app=NS.D().app,routeKey=NS.S.active+':'+rkey(app,route); if(current&&current.dataset.chatKey===routeKey&&NS.isLiveView&&NS.isLiveView(current)){if(queuedChatFrame)return;queuedChatFrame=requestAnimationFrame(function(){queuedChatFrame=0;if(!NS.S||!NS.D().app||routeKey!==NS.S.active+':'+rkey(NS.D().app,ui.route()))return;saveScroll();renderView();});return;} saveScroll();renderView(); };")

release.write_text(s)
# Keep typing visible until the scheduled delivery, then process promptly.
replace("setInterval(function () { try { tick(); } catch (e) { console.error(e); } }, 450);","setInterval(function () { try { tick(); } catch (e) { console.error(e); } }, 100);")
release.write_text(s)
# Check all modified inline JS plus the new player script.
for i, m in enumerate(re.finditer(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)):
    if not m.group(1).strip():continue
    p=Path("/tmp")/("wkpj-inline-%d.js"%i)
    p.write_text(m.group(1));subprocess.run(["node","--check",str(p)],check=True,capture_output=True)
subprocess.run(["node","--check",str(out/"player-experience.js")],check=True)
print(f"Prepared {count} silent timed recording records; all inline scripts passed syntax checks.")

subprocess.run(['node','validate-progression.cjs'],check=True)

subprocess.run(['node','validate-pacing.cjs'],check=True)
