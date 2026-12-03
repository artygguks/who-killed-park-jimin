
# Discovery rules. This operates on the release copy, not the original story archive.
def unpack(row):
    return json.loads(bytes(v^key[i%len(key)] for i,v in enumerate(base64.b64decode(row['x']))))
story={}
for row in rows:
    table,rid=row['k'].split('/',1)
    story.setdefault(table,{})[rid]=unpack(row)
def gate(rec,*conditions):
    req=rec.get('req')
    rec['req']=(req if isinstance(req,list) else [req] if req else [])+list(conditions)
def discovered(*keys):
    bits=[]
    for k in keys:
        t,ident=k.split(':',1)
        if t=='audio':bits.append('heard:'+ident)
        else:
            bits.extend(['saved:'+k,'seen:'+k])
            if t not in ('m','t'):bits.append('view:'+ident)
    return '|'.join(bits)
def heard(*ids):return ['heard:'+i for i in ids]
R=story['requests']; I=story['interviews']; B=story['board']; T=story['timeline']; C=story['characters']; P=story['poi']; H=story['hints']
gate(R['r_last'], 'in:jimin')
gate(R['r_photo'], 'in:hoseok', 'heard:a_int_jk')
gate(R['r_yoongi'], 'in:hoseok', 'heard:a_int_yoongi')
gate(R['r_alibi'], 'heard:a_int_tae')
gate(R['r_sehyun'], 'in:taehyung','req:r_alibi','heard:a_int_jk',discovered('m:c_jt:saw','m:c_jt:name','notes:n_tae_letter'))
gate(R['r_inst'],discovered('mails:ml_s_transfer','mails:ml_s_counsel1','mails:ml_s_counsel2','notes:n_s_transfer','photos:p_s_transfer'))
gate(R['r_social'],'view:d_file2025')
gate(R['r_contra'],'view:d_cctv_2025','view:d_access_log','req:r_yoongi',*['iv:'+i for i, iv in I.items() if not iv.get('optional')])
gate(R['r_family'],'heard:a_tae_conf','heard:a_sj_vm_s','view:d_tae_conf')
gate(R['r_night'],'heard:a_sj_parking','view:d_registry','view:d_parking','view:d_guard2',discovered('m:c_jh:draft'))
gate(R['r_photo_date'],discovered('posts:ch_carcorr','posts:ch_carsalllook'))
gate(R['r_duty_copy'],discovered('cal:ev_sjw_off','cal:ev_desk_rota','cal:ev_sj_off','m:c_sjw_chief:extra_rota'))
gate(story['deduction']['main'],'req:r_family','req:r_contra','heard:a_sj_parking','heard:a_tae_conf','view:d_registry','view:d_cctv_2025','view:d_guard2','view:d_parking')
# Interview summaries cannot substitute for a recording the player has not reviewed.
for name in ('jk','tae','hoseok','yoongi'):
    gate(story['docs']['d_stmt_'+name],'heard:a_int_'+name)
gate(story['docs']['d_tae_conf'],'heard:a_tae_conf')
for name in ('jk','tae','hoseok','yoongi','kang'):
    gate(story['audio']['a_int_'+name],'req:r_last')
# The initial interview and a real source for every contradiction must be read before a follow-up.
ig={
 'iv_hoseok':['in:hoseok','heard:a_int_hoseok'],
 'iv_jaehyun':['in:hoseok','heard:a_int_jk'],
 'iv_yoongi':['in:hoseok','heard:a_int_yoongi'],
 'iv_taehyung':['heard:a_int_tae','req:r_photo'],
 'iv_mingyu':['in:sehyun','view:d_cctv_2025','heard:a_int_jk']
}
for rid,iv in I.items():
    gate(iv, *ig.get(rid, []))
    if iv.get('recording'): gate(iv, 'heard:'+iv['recording'])
    for step in iv.get('steps',[]):
        if step.get('type')=='press':
            # Avoid circular dependencies: an interview never requires its own final statement.
            options=[k for k in step.get('accept',[]) if k!='docs:'+str(iv.get('doc')) and k!='docs:d_tae_conf']
            assert options,rid
            gate(iv,discovered(*options))
    old=iv.get('intro',[])
    intro=next((x for x in old if x.get('w')=='sys'),None)
    opening={
      'iv_hoseok':'Hoseok, this is Detective Kim Seokjin. I have a few more questions about Jimin.',
      'iv_jaehyun':'Jaehyun, Detective Kim Seokjin here. I need to ask you about the cafeteria photograph.',
      'iv_yoongi':'Yoongi, this is Detective Kim Seokjin. Can we go over Jimin’s parties again?',
      'iv_taehyung':'Taehyung, Detective Kim Seokjin. I need to clarify your statement.',
      'iv_mingyu':'Mingyu, this is Detective Kim Seokjin. I need to ask you about February last year.'
    }
    if rid in opening and not any(line.get('w')=='me' for line in old):
        iv['intro']=[{'w':'me','x':opening[rid]}]+old
    # Preserve the old introduction as contextual metadata, not a fictional incoming text.
    if intro:iv['sub']=iv.get('sub') or intro['x']
# No phase-only reveal of the photograph or the customer clue.
acts=R['r_last']['success']
early=[a for a in acts if 'Two things I keep coming back to.' in a.get('x','')]
assert len(early)==1
early[0]['x']='The interview recordings are on your work phone. Review them before we decide which leads to follow.'
R['r_last']['success']=[a for a in acts if a.get('flag')!='ask_leads']
story['events']['e_recordings_reviewed']={'id':'e_recordings_reviewed','order':18,'when':['req:r_last','heard:a_int_jk','heard:a_int_yoongi'],'do':[{'d':2,'msg':'namjoon','x':'You’ve reviewed Jungkook’s and Yoongi’s interviews. Which lead do you want to follow first?'},{'d':1,'flag':'ask_leads'}]}
# Do not introduce the name in the alibi dialogue before the corresponding note/interview.
for a in R['r_alibi']['success']:
    if a.get('x','').startswith('No. But Taehyung keeps writing'):
        a['x']='No. Keep reviewing his messages and notes; there may be more context.'
    elif a.get('x','').startswith('Jungkook said the name too'):
        a['x']='Check the earlier interviews as well.'
# Announce new documents without reciting their conclusions.
for a in R['r_social']['success']:
    if a.get('x','').startswith('22:52, he goes in alone'):
        a['x']='Check the timestamps in the recovered footage.'
    elif a.get('x','').startswith('Enhanced, it’s probably'):
        a['x']='The enhanced footage analysis is attached. Read it carefully.'
    elif a.get('x','').startswith('Something else. The school has a record'):
        a['x']='There is also an archive access log. Compare it with the original file.'
# Keep initial case brief factual; every other timeline item requires a concrete source.
tm={
'tl_od':[discovered('m:c_ht:hosp','m:c_ty:n1','m:c_jt:couldhave')],
'tl_tr1':[discovered('mails:ml_s_transfer','notes:n_s_transfer','photos:p_s_transfer')],
'tl_tr2':[discovered('mails:ml_s_denial')],
'tl_call':[discovered('calls:k_s_0212','calls:k_sj_0212'),discovered('m:c_s_hyung:3days')],
'tl_s1':['view:d_cctv_2025'],'tl_s2':['view:d_cctv_2025'],'tl_s3':['view:d_cctv_2025'],
'tl_s4':[discovered('web:w_courier_2025','docs:d_file2025')],
'tl_s5':['view:d_file2025'],
'tl_tae':[discovered('m:c_jt:end')],'tl_chief':['view:ml_sj_chief2'],'tl_note':['view:n_sjw_roof'],
'tl_jk':['heard:a_int_jk',discovered('m:c_center:post','m:c_center:cap','m:c_center:down')],
'tl_cam':['view:ml_j_cam'],'tl_car_in':['view:d_parking'],'tl_lib':[discovered('m:c_jh:lib')],
'tl_post':[discovered('posts:po_j_lib','photos:p_lib')],'tl_tod':['view:d_autopsy'],
'tl_badge':['view:d_guard2'],'tl_draft':[discovered('m:c_jh:draft')],
'tl_hos':[discovered('m:c_jh:here')],'tl_car_out':['view:d_parking'],
'tl_done':[discovered('m:c_s_hyung:done')],'tl_found':['introDone'],
'tl_arrive':['view:d_inc_report'],'tl_dahye':['saved:m:c_s_dahye:n1|seen:m:c_s_dahye:n1']
}
assert set(tm)==set(T)
# Explicitly check the source message for the final timeline entry.
dahye=next((m['id'] for m in story['convs']['c_s_dahye']['msgs'] if 'please just text me back' in m.get('x','').lower()),None)
assert dahye
tm['tl_dahye']=[discovered('m:c_s_dahye:'+dahye)]
for rid,conditions in tm.items():
    T[rid]['req']=conditions
# Known-person directory is separate from pins. Only discovered sources qualify.
known={
 'jimin':'introDone','seokjin':'introDone','namjoon':'introDone',
 'hoseok':discovered('m:c_jh:lib','m:c_jh:here','audio:a_int_hoseok'),
 'taehyung':discovered('audio:a_int_tae','m:c_jt:end','m:c_center:down'),
 'jungkook':discovered('audio:a_int_jk','m:c_center:post'),
 'yoongi':discovered('audio:a_int_yoongi','m:c_yoongi:favors','m:c_yoongi:wait'),
 'jaehyun':discovered('m:c_center:post','m:c_center:cap','m:c_j_jaehyun_dm:n1'),
 'mingyu':discovered('m:c_center:n32','m:c_jt:saw','docs:d_cctv_2025'),
 'sehyun':discovered('audio:a_int_jk','m:c_jt:name','notes:n_tae_letter','web:w_courier_2025'),
 'kang':discovered('mails:ml_j_cam','audio:a_int_kang'),
 'dahye':discovered('m:c_s_dahye:'+dahye),
 'minho_r':discovered('m:c_tk:minho')
}
for c,condition in known.items(): C[c]['known']=condition
for b in B.values():
    if b['type']=='pin':
        b['req']=known[b['char']]
        if b['char']=='seokjin':b['req']=['in:seokjin','view:d_registry']
    elif b['type'] in ('slot','link'):
        gate(b,discovered(*b['accept']))
# Profiles: audit each line rather than exposing the full file on phase unlock.
poi_lines={
'poi_hoseok':[['heard:a_int_hoseok'],['heard:a_int_hoseok'],[discovered('m:c_jh:here'),discovered('m:c_jh:n36')],['view:n_h_night']],
'poi_taehyung':[['heard:a_int_tae'],[discovered('m:c_jt:end','notes:n_tae_letter')],[discovered('m:c_jt:saw','notes:n_tae_letter','audio:a_tae_conf')],['req:r_alibi']],
'poi_jungkook':[['heard:a_int_jk'],['req:r_alibi']],
'poi_yoongi':[['heard:a_int_yoongi'],[discovered('m:c_yoongi:wait','m:c_yoongi:dont')],['req:r_yoongi']],
'poi_kang':[[discovered('mails:ml_j_cam','audio:a_int_kang')],['heard:a_int_kang'],['req:r_inst']],
'poi_mingyu':[['view:d_cctv_2025'],['req:r_night']],
'poi_jaehyun':[['view:d_cctv_2025','req:r_photo'],['req:r_night']],
'inv_seokjin':[['view:d_inc_report'],['view:ml_sjw_hr'],['introDone']],
'inv_namjoon':[['introDone'],['view:d_file2025']]
}
assert set(poi_lines)==set(P)
for rid,conditions in poi_lines.items():
    p=P[rid]
    assert len(conditions)==len(p['lines'])
    if p.get('section')!='inv':p['req']=known[p['char']]
    for line,cond in zip(p['lines'],conditions):line['req']=cond
# Hints follow their respective leads and cannot bypass an interview.
hints={'h_last':'r_last','h_photo':'r_photo','h_alibi':'r_alibi','h_sehyun':'r_sehyun','h_inst':'r_inst','h_social':'r_social','h_contra':'r_contra','h_family':'r_family','h_night':'r_night'}
for h,r in hints.items():H[h]['req']=R[r]['req']
H['h_deduce']['req']=story['deduction']['main']['req']
# The early four witness recordings must be reviewed before the personal phone.
gate(R['r_contra'],*heard('a_int_kang','a_int_hoseok','a_int_tae','a_int_jk','a_int_yoongi'))
# The roof note's VERIFIED timeline reading waits until the r_contra lead is available (not completed: that would be circular).
T['tl_note']['req']=['view:n_sjw_roof']+list(R['r_contra']['req'])
# Avoid spoiling report text in the first notice; readers can inspect the real document.
for a in story['events']['e_nj_file']['do']:
    if a.get('x','').startswith('Three days. No student interviews'):
        a['x']='Read the closure report and compare it with what we have recovered.'
    elif a.get('x','').startswith('And my name is on it'):
        a['x']='We need to establish who signed it.'
# Source-level guards on opening a lead or submitting a stale attachment screen.
replace("var q = NS.rec('requests', r.id); if (!q) return view(h.nav({ back: '' }) + NS.h.empty('Request unavailable'));","var q = NS.rec('requests', r.id); if (!q || (!NS.S.reqDone[q.id] && !NS.okReal(q.req))) return view(h.nav({ back: '' }) + NS.h.empty('Request unavailable'));")
replace("var r = NS.rec('requests', rid); if (!r) return { ok: false };","var r = NS.rec('requests', rid); if (!r || !NS.okReal(r.req) || NS.S.reqDone[rid]) return { ok: false }; keys=keys.filter(k=>NS.isSaved(k)&&(!k.startsWith('audio:')||NS.has('heard:'+k.slice(6))));")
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
# Strip audio sources again after encoding the revised story; add the extra event.
for a in story['audio'].values():a.pop('src',None)
rows=[]
for table,records in story.items():
    for rid,value in records.items():
        raw=json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()
        rows.append({'k':table+'/'+rid,'x':base64.b64encode(bytes(v^key[i%len(key)] for i,v in enumerate(raw))).decode()})
print('Discovery audit: all 12 leads, 5 follow-ups, 33 board entries, 26 timeline entries, 9 people files.')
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
