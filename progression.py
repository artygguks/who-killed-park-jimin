# Add the reader-only interface behaviour. Narrative projection lives in src/reader-release.js.
story = {}
for row in rows:
    table, rid = row['k'].split('/', 1)
    packed = base64.b64decode(row['x'])
    story.setdefault(table, {})[rid] = json.loads(bytes(v ^ key[i % len(key)] for i, v in enumerate(packed)))
project = "const fs=require('node:fs'), project=require('./src/reader-release'); process.stdout.write(JSON.stringify(project(JSON.parse(fs.readFileSync(0,'utf8')))));"
story = json.loads(subprocess.run(['node', '-e', project], input=json.dumps(story), text=True, capture_output=True, check=True).stdout)
# Source-level guards on opening a lead or submitting a stale attachment screen.
replace("var q = NS.rec('requests', r.id); if (!q) return view(h.nav({ back: '' }) + NS.h.empty('Request unavailable'));","var q = NS.rec('requests', r.id); if (!q || (!NS.S.reqDone[q.id] && !NS.okReal(q.req))) return view(h.nav({ back: '' }) + NS.h.empty('Request unavailable'));")
assert s.count("var keys = NS.S.savedOrder.slice().reverse();")==4
s=s.replace("var keys = NS.S.savedOrder.slice().reverse();","var keys = NS.S.savedOrder.slice().reverse().filter(k=>!k.startsWith('audio:')||NS.has('heard:'+k.slice(6)));")
replace("return NS.itemInfo(k); }); }\n  function pickRows","return NS.itemInfo(k)&&(!k.startsWith('audio:')||NS.has('heard:'+k.slice(6))); }); }\n  function pickRows")
replace("NS.saveItem(key); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill);","if(NS.saveItem(key)){ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill);}")
# Board only shows explicitly pinned people, plus the victim. Old explicit links imply a prior manual selection.
replace("function pins() { return NS.list('board', function (b) { return b.type === 'pin' && NS.okReal(b.req); }); }","function pins() { NS.ensureManualPins();return NS.list('board', function (b) { return b.type === 'pin' && NS.okReal(b.req) && (b.char==='jimin'||NS.S.poiAdded[b.char]); }); }")
replace("function onBoard(charId) { var p = NS.list('poi', function (x) { return x.char === charId && x.section !== 'inv' && NS.okReal(x.req); })[0]; return !!p || !!NS.S.poiAdded[charId]; }","function onBoard(charId) { NS.ensureManualPins();return charId==='jimin'||!!NS.S.poiAdded[charId]; }")
replace("var board = recs.filter(function (p) { return p.section !== 'inv'; }).map(function (p) { return p.char; });","NS.ensureManualPins();var board = [];")
replace("'People appear here as the case brings them in. You can also flag anyone with +.'","'Discover people in the case, then use + to add them yourself.'")
replace("h.nav({ back: 'Evidence', title: 'Board' })","h.nav({ back: 'Evidence', title: 'Board', right:h.icbtn(NS.ic.plus,'poiAdd','','Flag a person') })")
replace("esc(x.label) + '</b>' + (info ?","esc(k?x.label:NS.tr('What happened at')+' '+x.t+(NS.language()==='fr'?'\\u202f?':'?')) + '</b>' + (info ?")
replace("var known = NS.list('characters', function (ch) { return ch.known && NS.okReal(ch.known); });","var known = NS.list('characters', function (ch) { return ch.id!=='jimin'&&ch.known && NS.okReal(ch.known); });")
old_toggle="if (NS.S.poiAdded[id]) delete NS.S.poiAdded[id]; else { NS.S.poiAdded[id] = Date.now(); NS.flag('flagged:' + id); }"
assert s.count(old_toggle)==2
s=s.replace(old_toggle,"if(id==='jimin')return;NS.togglePersonPin(id);")
old="(isInv ? '<button class=\"bigbtn sec\" data-a=\"poiFlag\" data-id=\"' + esc(id) + '\">' + (NS.S.poiAdded[id] ? 'Remove from my board' : 'Add to persons of interest') + '</button>' : (!p ? '<button class=\"bigbtn sec\" data-a=\"poiFlag\" data-id=\"' + esc(id) + '\">' + (NS.S.poiAdded[id] ? 'Remove from my board' : 'Add to persons of interest') + '</button>' : ''))"
replace(old,"(id!=='jimin' && NS.char(id).known && NS.okReal(NS.char(id).known) ? '<button class=\"bigbtn sec\" data-a=\"poiFlag\" data-id=\"' + esc(id) + '\">' + (NS.S.poiAdded[id] ? 'Remove from my board' : 'Add to persons of interest') + '</button>' : '')")
# Prevent incomplete audio from showing transcript snippets in Evidence.
replace("case 'audio': info.app = r.kind === 'voicemail' ? 'phone' : 'voicememos'; info.title = r.title; info.text = (r.lines || []).slice(0, 2).map(function (l) { return NS.tr(l.x); }).join(' '); break;","case 'audio': info.app = r.kind === 'voicemail' ? 'phone' : 'voicememos'; info.title = r.title; info.text = NS.has('heard:'+id)?(r.lines || []).slice(0, 2).map(function (l) { return NS.tr(l.x); }).join(' '):''; break;")
# A full transcript is a reading alternative; opening it alone does not count as playback.
replace("if(open){markHeard(root);NS.viewed('audio',a.id);}","if(open){NS.viewed('audio',a.id);NS.watchTranscript(root,a);}")
replace("hit(x.title + ' ' + (x.lines || []).map(function (l) { return l.x; }).join(' '))","hit(x.title + ' ' + (NS.has('heard:'+x.id)?(x.lines || []).map(function (l) { return l.x; }).join(' '):''))")
# Solver must model interviews before attempting gated requests.
replace("        /* requests */","        /* follow-ups: a perfect investigator presents discovered evidence to every contradiction */\n        NS.list('interviews').forEach(function(iv){if(S.flags['iv:'+iv.id]||!okR(iv.req))return; if((iv.steps||[]).filter(s=>s.type==='press').every(s=>(s.accept||[]).some(k=>keysAvail[k]))){if(f('iv:'+iv.id))changed=true;log.push('Interview '+iv.id);}});\n        /* requests */")
# Both Pages and the standalone Reader compile the edited story with the same rules.
rows=[]
for table,records in story.items():
    for rid,value in records.items():
        raw=json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()
        rows.append({'k':table+'/'+rid,'x':base64.b64encode(bytes(v^key[i%len(key)] for i,v in enumerate(raw))).decode()})
print('Discovery audit:', ', '.join(f'{len(story[t])} {name}' for t, name in [('requests','leads'), ('interviews','follow-ups'), ('board','board entries'), ('timeline','timeline entries'), ('poi','people files')]))
# French strings for the revised, non-spoiling dialogue and controls.
translations={
 'The interview recordings are on your work phone. Review them before we decide which leads to follow.':'Les enregistrements des auditions sont sur ton téléphone pro. Écoute-les avant qu’on décide quelles pistes suivre.',
 'You’ve reviewed Jungkook’s and Yoongi’s interviews. Which lead do you want to follow first?':'Tu as écouté les auditions de Jungkook et Yoongi. On commence par quelle piste ?',
 'No. Keep reviewing his messages and notes; there may be more context.':'Non. Continue de regarder ses messages et ses notes, il y a peut-être autre chose.',
 'Check the earlier interviews as well.':'Vérifie aussi les premières auditions.',
 'Check the timestamps in the recovered footage.':'Regarde les heures sur les images récupérées.',
 'The enhanced footage analysis is attached. Read it carefully.':'Je t’ai joint l’analyse des images améliorées. Lis-la attentivement.',
 'There is also an archive access log. Compare it with the original file.':'Il y a aussi un registre de consultation des archives. Compare-le au dossier d’origine.',
 'Read the closure report and compare it with what we have recovered.':'Lis le rapport de clôture et compare-le avec ce qu’on a récupéré.',
 'We need to establish who signed it.':'Il faut vérifier qui l’a signé.',
 'Discover people in the case, then use + to add them yourself.':'Découvre les personnes dans le dossier, puis utilise + pour les ajouter toi-même.',
 'Hoseok, this is Detective Kim Seokjin. I have a few more questions about Jimin.':'Hoseok, c’est l’inspecteur Kim Seokjin. J’ai encore quelques questions sur Jimin.',
 'Jaehyun, Detective Kim Seokjin here. I need to ask you about the cafeteria photograph.':'Jaehyun, c’est l’inspecteur Kim Seokjin. J’ai des questions sur la photo de la cantine.',
 'Yoongi, this is Detective Kim Seokjin. Can we go over Jimin’s parties again?':'Yoongi, c’est l’inspecteur Kim Seokjin. On peut revenir sur les soirées de Jimin ?',
 'Taehyung, Detective Kim Seokjin. I need to clarify your statement.':'Taehyung, c’est l’inspecteur Kim Seokjin. J’ai besoin de précisions sur ta déposition.',
 'Mingyu, this is Detective Kim Seokjin. I need to ask you about February last year.':'Mingyu, c’est l’inspecteur Kim Seokjin. J’ai des questions sur le mois de février de l’année dernière.'
}
replace("</body>",'<script>Object.assign(window.NS_LOCALES.fr,'+json.dumps(translations,ensure_ascii=False).replace('</','<\\/')+');</script>\\n</body>')
