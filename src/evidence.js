
/* evidence.js — the secure investigation app shared by every device */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, h = NS.h, ui = NS.ui, $$ = NS.$$;
  var view = NS.view, big = NS.big;
  function copy(en, fr, es) { return NS.copy ? NS.copy(en, fr, es) : NS.language() === 'fr' ? fr : en; }
  function checkLabel(n) {
    if (!n) return copy('Select evidence', 'Choisir des preuves', 'Elegir pruebas');
    const plural = n > 1 ? 's' : '';
    return copy('Check ' + n + ' item' + plural, 'Vérifier ' + n + ' élément' + plural, 'Comprobar ' + n + ' prueba' + plural);
  }
  var sel = { pick: null, items: [] };

  function threads() { return ((NS.M && NS.M.threads) || []).filter(function (t) { return NS.okReal(t.req); }); }
  function unreadTotal() { var n = 0; for (var k in NS.S.unread) n += NS.S.unread[k]; return n; }
  function phaseLabel() { var p = (NS.M.phases || [])[NS.S.phase || 0]; return p || ''; }
  function itemThumb(info) {
    if (!info) return '<span class="it">?</span>';
    if (info.img) return '<span class="it" style="background-image:url(\'' + h.photoUrl(info.img) + '\')"></span>';
    var icon = { messages: NS.ic.comment, mail: NS.ic.mail, notes: NS.ic.doc, files: NS.ic.doc, safari: NS.ic.globe, photos: NS.ic.grid, voicememos: NS.ic.wave, phone: NS.ic.phone, calendar: NS.ic.clock, evidence: NS.ic.shield, glimpse: NS.ic.grid, chirp: NS.ic.comment }[info.app] || NS.ic.doc;
    return '<span class="it">' + icon + '</span>';
  }
  // The detail screen is also a restorable route. Keep the same locks as the original.
  function inspectable(key) {
    const info=NS.itemInfo(key);
    if(!info || NS.preview.all)return info;
    const d=info.rec;
    if(info.table==='docs' && (!NS.visible(d,d.device==='evidence'?'evidence':info.dev) ||
      NS.docLocked?.(info.id) || (d.filedBy && !NS.has('iv:'+d.filedBy))))return null;
    if(info.table==='notes' && d.lock && !NS.has('solved:'+info.id))return null;
    return info;
  }
  NS.evidenceInfo = inspectable;
  NS.evidenceThumb = itemThumb;
  function itemRow(key, opts) {
    opts = opts || {};
    var info = inspectable(key); if (!info) return '';
    var s = NS.S.saved[key] || {};
    var dv = info.dev && NS.dev(info.dev);
    var src = [dv && NS.field(dv,'label'), NS.ui.appName(info.app), info.t ? NS.fullDate(info.t) : ''].filter(Boolean).join(' · ');
    return '<button class="item' + (opts.sel ? ' sel' : '') + '" data-a="' + (opts.act || 'evOpen') + '" data-k="' + esc(key) + '"' + (opts.noLp ? '' : h.lp(key)) + '>' + itemThumb(info) + '<span class="ib"><b>' + esc(info.title || '') + '</b>' + (info.text && info.text!==info.title ? '<p>' + esc(info.text) + '</p>' : '') + '<small>' + esc(src) + '</small>' + (s.note ? '<small style="display:block;color:var(--blue)">✎ ' + esc(s.note) + '</small>' : '') + (opts.status ? NS.evidenceBadge(key,opts.requestId) : '') + '</span>' + (opts.check ? '<span class="ck">' + (opts.sel ? NS.ic.check : '') + '</span>' : '') + '</button>';
  }

  var A = NS.apps.evidence = {
    render: function (r, c) {
      switch (r.v) {
        case 'thread': return threadView(r);
        case 'devices': return devicesView();
        case 'exhibit': return exhibitView(r);
        case 'saved': return savedView(r);
        case 'requests': return requestsView();
        case 'request': return requestView(r);
        case 'attach': return attachView(r);
        case 'poi': return poiView(r);
        case 'person': return personView(r);
        case 'timeline': return timelineView(r);
        case 'files': return filesView();
        case 'doc': return NS.docView(r, c, 'Case Files');
        case 'web': return NS.pageView(r, c).replace('<div class="urlbar glass">', '<div class="urlbar glass" style="display:none">').replace('<div class="view">', '<div class="view">' + h.nav({ back: 'Back' }));
        case 'notes': return notesView();
        case 'theories': return theoriesView(r);
        case 'compare': return compareView(r);
        case 'deduce': return deduceView(r);
        case 'threads': return threadsView();
        default: return rootView();
      }
    },
    after: function (v, r) {
      if (r.v === 'thread') {
        NS.S.unread[r.id] = 0; NS.S.lastThread = r.id; NS.save();
        var sc = v.querySelector('.scroll'); if (sc) sc.scrollTop = sc.scrollHeight;
      }
      if (r.v === 'doc' && v && v.querySelector('.docwrap > .paper')) { NS.viewed('docs', r.id); NS.bindZoom(v); }
      if (r.v === 'web') NS.viewed('web', r.id);
      if (r.v === 'person') {
        var ta = v.querySelector('#poiNote'); if (ta) ta.addEventListener('input', function () { NS.S.poiNotes[r.id] = ta.value; NS.save(); });
      }
      if (r.v === 'notes') {
        $$('textarea[data-pn]', v).forEach(function (ta) { ta.addEventListener('input', function () { var n = NS.S.pnotes.filter(function (x) { return x.id === ta.dataset.pn; })[0]; if (n) { n.x = ta.value; n.t2 = Date.now(); NS.save(); } }); });
      }
      const note = v.querySelector('#ex-note');
      if (note) note.addEventListener('input', () => {
        if (NS.isSaved(r.id)) { NS.S.saved[r.id].note=note.value; NS.save(); }
      });
      if (r.v === 'deduce') bindDeduce(v);
      if (r.v === 'theories') bindTheory(v);
      const f=v.querySelector('[data-efilter]');
      if(f) f.addEventListener('input', function () {
        const q=NS.norm(f.value), rows=$$('.ex-row,.item:not(.ex-row .item)',v);
        rows.forEach(row=>{ row.hidden=!!q && !NS.norm(row.textContent).includes(q); });
        const empty=v.querySelector('.ex-nomatch');
        if(empty)empty.hidden=!rows.length || rows.some(row=>!row.hidden);
      });
    },
    act: {
      go: function (el) { ui.push({ v: el.dataset.v, id: el.dataset.id }); },
      thread: function (el) { ui.push({ v: 'thread', id: el.dataset.id }); },
      evOpen: function (el) { NS.openItem(el.dataset.k); },
      swDev: function (el) { ui.switchDevice(el.dataset.d, function () { NS.D().app = null; ui.renderAll(); }); },
      choose: function (el) { NS.choose(el.dataset.d, +el.dataset.i); ui.rerender(); },
      hint: function () { showHint(false); },
      openReqs: function (el) { ui.push({ v: 'requests' }); },
      req: function (el) { ui.push({ v: 'request', id: el.dataset.id }); },
      attach: function (el) { sel.items = []; ui.push({ v: 'attach', id: el.dataset.id }); },
      toggleSel: function (el) { var k = el.dataset.k, i = sel.items.indexOf(k); if(i<0&&NS.evidenceStatus(k,ui.route().id)!=='green'){ui.toast(NS.language()==='fr'?'Cette preuve ne correspond pas à cette piste.':'This evidence does not match this lead.');return;} if (i >= 0) sel.items.splice(i, 1); else sel.items.push(k); el.classList.toggle('sel', i < 0); el.querySelector('.ck').innerHTML = i < 0 ? NS.ic.check : ''; var b = document.querySelector('#sendReq'); if (b) { b.disabled = !sel.items.length; b.textContent = checkLabel(sel.items.length); } },
      sendReq: function (el) {
        var rid = el.dataset.id, rq = NS.rec('requests', rid);
        var proof = sel.items.filter(function (key) { return !NS.itemInfo(key)?.optional; });
        if (!proof.length && sel.items.length) { ui.toast(NS.optionalEvidenceResponse(NS.itemInfo(sel.items[0]))); return; }
        var res = NS.submitRequest(rid, proof); sel.items = [];
        var st = ui.navOf('evidence');
        if (res.ok) {
          st.length = 1; st.push({ v: 'requests' }); NS.save(); ui.rerender();
          ui.sound('unlock');
          ui.dialog({ title: 'Lead closed', text: copy('“' + rq.title + '” holds up. Keep an eye on his phone: something is about to come in.', 'La piste « ' + NS.tr(rq.title) + ' » est confirmée. Surveille son téléphone, un message va arriver.', 'Se confirma la pista «' + NS.tr(rq.title) + '». Vigila su teléfono, está a punto de llegar algo.'), buttons: [{ label: 'OK', pri: true }] });
        } else { st.pop(); NS.save(); ui.rerender(); ui.sound('err'); ui.toast('Not everything holds up yet'); }
      },
      attItem: function (el) { NS.openItem(el.dataset.k); },
      tmImg: function (el) {
        const film=el.closest('.ex-visual')?.querySelectorAll('.ex-film button');
        ui.openPhoto(el.dataset.id,film?.length?{list:Array.from(film,b=>b.dataset.id)}:undefined);
      },
      tmAud: function (el) { ui.openAudioSheet(el.dataset.id); },
      tmDoc: function (el) { ui.push({ v: 'doc', id: el.dataset.id }); },
      poiLevel: function (el) { NS.S.poiMark[el.dataset.id] = el.dataset.l; NS.save(); ui.rerender(); },
      poiFlag: function (el) { var id = el.dataset.id; if (NS.S.poiAdded[id]) delete NS.S.poiAdded[id]; else { NS.S.poiAdded[id] = Date.now(); NS.flag('flagged:' + id); } NS.save(); ui.rerender(); },
      poiAdd: function () {
        var known = NS.list('characters', function (ch) { return ch.known && NS.okReal(ch.known); });
        ui.sheet({ title: 'Flag a person', html: '<p style="color:var(--label2);font-size:14px;margin:0 4px 10px">Anyone you have encountered in the case can be added to your board.</p><div class="grp" style="margin:0;background:var(--fill2)">' + known.map(function (ch) { return '<button class="row" data-a="poiFlagSheet" data-id="' + esc(ch.id) + '">' + h.portrait(ch.id, 36) + '<span class="rb"><span class="rt">' + esc(ch.full || ch.name) + '</span><span class="rs">' + esc(ch.role || '') + '</span></span><span class="rv">' + (onBoard(ch.id) ? NS.ic.check : '') + '</span></button>'; }).join('') + '</div>' });
      },
      poiFlagSheet: function (el) { var id = el.dataset.id; if (NS.S.poiAdded[id]) delete NS.S.poiAdded[id]; else { NS.S.poiAdded[id] = Date.now(); NS.flag('flagged:' + id); } NS.save(); ui.closeLayer(); ui.rerender(); },
      seg: function (el) { var r = ui.route(); r.sub = el.dataset.s; NS.save(); ui.rerender(); },
      newNote: function () { NS.S.pnotes.unshift({ id: NS.uid('pn'), x: '', t: NS.caseNow() }); NS.save(); ui.rerender(); setTimeout(function () { var t = document.querySelector('textarea[data-pn]'); if (t) t.focus(); }, 60); },
      delNote: function (el) { NS.S.pnotes = NS.S.pnotes.filter(function (n) { return n.id !== el.dataset.id; }); NS.save(); ui.rerender(); },
      cmpPick: function (el) { var r = ui.route(); if (!r.id) r.id = el.dataset.k; else if (!r.id2 && el.dataset.k !== r.id) r.id2 = el.dataset.k; NS.save(); ui.rerender(); if (r.id && r.id2) NS.flag('compared:' + r.id + '|' + r.id2); },
      cmpReset: function () { var r = ui.route(); r.id = null; r.id2 = null; NS.save(); ui.rerender(); },
      cmpSwap: function () { var r = ui.route(); r.id2 = null; NS.save(); ui.rerender(); },
      dedText: function () { }, dedOpt: function (el) { var a = NS.S.deduction.answers; a[el.dataset.q] = +el.dataset.i; NS.save(); ui.rerender(); },
      dedCls: function (el) { var a = NS.S.deduction.answers; a[el.dataset.q] = a[el.dataset.q] || {}; a[el.dataset.q][el.dataset.i] = el.dataset.c; NS.save(); ui.rerender(); },
      dedPick: function (el) { pickEvidence(el.dataset.q); },
      dedRm: function (el) { var a = NS.S.deduction.answers; a[el.dataset.q] = (a[el.dataset.q] || []).filter(function (k) { return k !== el.dataset.k; }); NS.save(); ui.rerender(); },
      dedSubmit: function () { submitDeduction(); },
      replayEnd: function () { if (NS.ui.showEnd) NS.ui.showEnd(true); },
      savePage: function (el) { var k = 'web:' + el.dataset.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.rerender(); },
      reportReply: function () {
        var route = ui.route(), thread = route && route.id, fr = NS.language() === 'fr';
        if (NS.composingFor && NS.composingFor(thread)) { ui.toast(fr ? 'Attends la fin de l’échange avant de répondre.' : 'Wait for the current exchange to finish.'); return; }
        var dialogue = NS.dialoguesFor(thread).slice(-1)[0];
        var canReply = dialogue && (dialogue.opts || []).some(function (o) { return !o.req || NS.okReal(o.req); });
        var canReport = NS.requestsVisible().some(function (q) { return (q.by || 'namjoon') === thread; });
        ui.toast(canReply || canReport ? (fr ? 'Choisis l’une des actions proposées.' : 'Choose one of the actions above.') : (fr ? 'Tu ne peux pas contacter cette personne pour le moment. Poursuis ton enquête.' : 'You can’t message this person right now. Keep investigating.'));
      },
      noop: function () { }
    }
  };

  /* ---------- root ---------- */
  function rootView() {
    var reqs = NS.requestsVisible();
    var saved = NS.S.savedOrder.filter(k=>NS.evidenceStatus(k)!=='used').length;
    var devs = NS.devList();
    var ded = NS.rec('deduction', 'main');
    var dedOn = ded && NS.okReal(ded.req) && !NS.has('deduced');
    var files = NS.list('docs', function (d) { return d.device === 'evidence' && NS.visible(d); }).length;
    var M = NS.M;
    var caseTiles = [
      ['devices', 'Forensic images', (devs.length - 1) + ' in this case', NS.ic.devices, '#0a84ff', 0],
      ['files', 'Case Files', files + ' document' + (files === 1 ? '' : 's'), NS.ic.folder, '#64d2ff', 0]
    ];
    var noteTiles = [
      ['requests', 'Leads', reqs.length ? reqs.length + ' open' : 'None open', NS.ic.flag, '#30d158', reqs.length],
      ['saved', NS.language()==='fr'?'Preuves collectées':'Collected evidence', saved + (NS.language()==='fr'?' élément':' item') + (saved === 1 ? '' : 's'), NS.ic.bookmarkFill, '#ff9f0a', 0],
      ['poi', 'People', 'Who’s who, your suspicions', NS.ic.people, '#bf5af2', 0],
      ['timeline', 'Timeline', 'What happened when', NS.ic.timeline, '#ff375f', 0],
      ['compare', 'Compare', 'Side by side', NS.ic.compare, '#5e5ce6', 0],
      ['notes', 'My Notes', NS.S.pnotes.length + ' note' + (NS.S.pnotes.length === 1 ? '' : 's'), NS.ic.edit, '#8e8e93', 0]
    ];
    if (NS.interactTiles) noteTiles = noteTiles.slice(0, 1).concat(NS.interactTiles(), noteTiles.slice(1));
    const fr = NS.language() === 'fr';
    const tools = caseTiles.concat(noteTiles);
    const tile = t => '<button class="case-row" data-a="go" data-v="' + t[0] + '">' +
      '<span class="case-symbol" style="--symbol:' + t[4] + '">' + t[3] + '</span>' +
      '<span class="case-label"><b>' + esc(t[1]) + '</b><small>' + esc(t[2]) + '</small></span>' +
      (t[5] ? '<span class="case-count">' + t[5] + '</span>' : '') + NS.ic.chev + '</button>';
    const r = ui.route?.() || {}, tab = r.sub || 'overview';
    const segments = [['overview',fr?'Dossier':'Overview'],['collected',fr?'Collectées':'Collected'],['used',fr?'Utilisées':'Used']];
    const latest = tab==='overview' ? [] : NS.S.savedOrder.slice().reverse().filter(k => inspectable(k) && (NS.evidenceStatus(k)==='used') === (tab==='used'));
    const controls = h.icbtn(NS.ic.search,'caseSearch','',fr?'Rechercher des preuves':'Search evidence') +
      h.icbtn(NS.ic.dots,'caseOptions','',fr?'Détails du dossier':'Case details');
    const card = progressCard(M);
    const overview = '<div class="case-list">' + ['saved','devices','files','requests','interviews'].map(id=>tools.find(t=>t[0]===id)).filter(Boolean).map(tile).join('') + '</div>' +
      '<div class="nbhead"><b>Your notebook</b><span>Only you can see this part. It isn’t on his phone.</span></div>' +
      '<div class="case-list">' + tools.filter(t=>!['saved','files','devices','requests','interviews'].includes(t[0])).map(tile).join('') + '</div>' +
      '<button class="bigbtn sec" data-a="hint">' + NS.ic.hint + ' Stuck? Get a nudge</button>' +
      '<div class="gf">Long-press anything on any phone (a message, photo, note, email, document or page) to save it to your notebook. A lead closes when what you saved proves every point.</div>';
    const html = h.nav({title:'Evidence', right:controls}) +
      '<div class="scroll evi case-scroll"><div class="case-title"><h1>Evidence</h1><span>' +
      esc(fr?'Enquête WKPJ':'WKPJ Investigation') + '</span></div>' + card +
      (dedOn ? '<button class="bigbtn" data-a="go" data-v="deduce">' + NS.ic.flag + ' ' + esc(ded.cta || 'Reconstruct the case') + '</button>' : '') +
      (NS.S.ending ? '<button class="bigbtn sec" data-a="replayEnd">Case closed · view final summary</button>' : '') +
      '<div class="seg case-switch">' + segments.map(([id,text])=>'<button data-a="caseSegment" data-s="'+id+'" class="'+(id===tab?'on':'')+'" aria-pressed="'+(id===tab)+'">'+text+'</button>').join('') + '</div>' +
      (tab==='overview' ? overview : collectedRows(latest, tab === 'used')) + '</div>';
    return view(html, { grouped:true, cls:'evi case-home' });
  }

  A.act.caseSegment = function (el) {
    const next = Object.assign({},ui.route(),{sub:el.dataset.s});
    ui.saveScroll(); ui.replace(next);
  };
  A.act.caseSearch = function () {
    ui.push({v:'saved',sub:'search'});
    const input = document.querySelector('.appwin.on [data-efilter]');
    if (input) input.focus({preventScroll:true});
  };
  A.act.caseOptions = function () {
    const fr = NS.language()==='fr', m = NS.M;
    const sheet = ui.sheet({title:fr?'Détails du dossier':'Case details',html:
      '<div class="case-brief"><small>METROPOLITAN POLICE · DIGITAL EVIDENCE</small><h3>'+esc(m.caseTitle)+'</h3><p>'+
      esc(m.caseLine)+'</p><p>'+esc(phaseLabel() || 'Open')+'</p><small>'+esc(m.caseNo)+' · LEAD: DET. KIM SEOKJIN</small></div>' +
      '<button class="bigbtn sec" data-case-help>'+NS.ic.hint+' Stuck? Get a nudge</button>'});
    sheet.querySelector('[data-case-help]').onclick = () => {ui.closeLayer();showHint(false);};
  };
  function collectedRows(keys,used) {
    const fr = NS.language()==='fr';
    keys=keys.filter(inspectable);
    if (!keys.length) return h.empty(used ? (fr?'Aucune preuve utilisée':'No used evidence') : 'Nothing saved yet',
      used ? (fr?'Les preuves utilisées apparaîtront ici.':'Used evidence will appear here.') : 'Long-press a message, photo or document on any device and choose “Save to Evidence”.');
    return '<div class="ex-list">' + keys.map(k=>'<div class="ex-row">' +
      itemRow(k,{act:'inspectSaved',status:true}) + '<button class="ex-source" data-a="evOpen" data-k="'+esc(k)+'" aria-label="'+(fr?'Voir la source':'Open at source')+'">'+NS.ic.link+'</button></div>').join('') + '</div>';
  }
  A.act.inspectSaved = function (el) {
    if (NS.isSaved(el.dataset.k)) ui.push({v:'exhibit',id:el.dataset.k});
  };
  A.act.exOptions = function (el) {
    const b=el.getBoundingClientRect(); ui.itemMenu(el.dataset.k,b.left+b.width/2,b.bottom);
  };
  A.act.exFrame = function (el) {
    const frame=el.closest('.ex-visual');
    frame.querySelectorAll('.ex-film button').forEach(button=>button.setAttribute('aria-pressed',String(button===el)));
    const main=frame.querySelector('.ex-full');
    main.dataset.id=el.dataset.id;
    // Start each selection with the exact packaged path and no previous
    // responsive source. A late worker result belongs to the old node only.
    const picture=el.querySelector('img').cloneNode(false);
    picture.removeAttribute('sizes');
    picture.removeAttribute('srcset');
    main.replaceChildren(picture);
  };
  function exhibitView(r) {
    const k=r.id, info=NS.isSaved(k) && inspectable(k);
    if (!info) return view(h.nav({back:'Evidence'}) + h.empty('Nothing saved yet'));
    const entry=NS.S.saved[k], fr=NS.language()==='fr', key=esc(k);
    const nav=h.nav({back:'',title:'Evidence',right:h.icbtn(NS.ic.dots,'exOptions',' data-k="'+key+'"',fr?'Options de la preuve':'Evidence options')});
    const device=entry.dev || info.dev, dev=device && NS.dev(device);
    const images = (info.rec?.imgs || (info.img?[info.img]:[])).filter(id=>NS.rec('photos',id));
    const photo = id=>'<img alt="'+esc(NS.rec('photos',id).alt || info.title)+'" src="'+esc(h.photoUrl(id))+'">';
    const preview = images.length ? '<div class="ex-visual"><button class="ex-full" data-a="tmImg" data-id="'+esc(images[0])+'">'+photo(images[0])+'</button>' +
      (images.length>1 ? '<div class="ex-film">'+images.map((id,i)=>'<button data-a="exFrame" data-id="'+esc(id)+'" aria-pressed="'+(i===0)+'">'+photo(id)+'</button>').join('')+'</div>':'')+'</div>' :
      '<button class="ex-quote" data-a="evOpen" data-k="'+key+'">'+itemThumb(info)+'<span>'+esc(info.text || info.title)+'</span></button>';
    const meta=[['Source',ui.appName(info.app)],[fr?'Appareil':'Device',dev?.label],[fr?'Date et heure':'Date & time',info.t && NS.fullDate(info.t)+' · '+NS.hm(info.t)],[fr?'Lieu':'Location',info.rec?.place],['Conversation',info.table==='convs' && info.sub]];
    return view(nav+'<div class="scroll evi exhibit">'+preview+'<h2>'+esc(info.title)+'</h2>'+NS.evidenceBadge(k)+
      (images.length && info.text && info.text!==info.title ? '<p>'+esc(info.text)+'</p>':'')+
      '<div class="ex-meta"><b>'+(fr?'Détails':'Details')+'</b>'+meta.filter(pair=>pair[1]).map(([a,b])=>'<div><span>'+a+'</span><span>'+esc(b)+'</span></div>').join('')+'</div>'+
      '<button class="bigbtn" data-a="evOpen" data-k="'+key+'">'+NS.ic.link+' '+(fr?'Voir la source':'Open at source')+'</button>'+
      '<div class="ex-meta"><label for="ex-note">'+(fr?'Note sur cette preuve':'Note on this item')+'</label><textarea data-verbatim id="ex-note" rows="3" placeholder="'+NS.copy('Add a note…','Ajouter une note…')+'">'+esc(entry.note||'')+'</textarea></div>'+
      '<button class="bigbtn sec" data-a="compareEx" data-k="'+key+'">'+NS.ic.compare+' '+(fr?'Comparer avec…':'Compare with…')+'</button>'+
      (NS.requestsVisible().length ? '<button class="bigbtn sec" data-a="openReqs">'+NS.ic.flag+' Leads</button>':'')+'</div>',{grouped:true});
  }
  A.act.compareEx = function(el){ui.push({v:'compare',id:el.dataset.k});};
  function threadsView() { return rootView(); }

  /* The notebook reads the case milestones. Its entries are personal notes. */
  var checkpoints = [
    { id: 'first', at: 0, label: 'First impressions' },
    { id: 'second', at: 30, label: 'A second look' },
    { id: 'third', at: 60, label: 'Weighing the evidence' }
  ];
  // Keep the original phase-based theory notebook unlocks; the displayed percentage is independent.
  function theoryProgress() {
    if (NS.has('epilogueDone')) return 100;
    if (NS.S.ending) return 95;
    // Phase flags are permanent, including in saves with an older phase cursor.
    for (var phase = 9; phase > 0; phase--) {
      if (NS.has('phase:' + phase) || NS.S.phase >= phase) return phase * 10;
    }
    return 0;
  }
  function reachedCheckpoints(percent) {
    return checkpoints.filter(function (checkpoint) { return checkpoint.at <= percent; });
  }
  function progressCard(M) {
    var percent = NS.storyProgress(), reached = reachedCheckpoints(theoryProgress()), latest = reached[reached.length - 1];
    var entry = NS.S.theories[latest.id];
    var number = new Intl.NumberFormat(NS.language ? NS.language() : 'en', { style: 'percent' }).format(percent / 100);
    // Reuse the public report only once it is available on the work phone.
    const news=NS.rec('web','w_courier_jimin'), picture=news && NS.rec('photos',news.img);
    const cover=picture && NS.visible(news,NS.mainDev()) && NS.visible(picture,NS.mainDev()) && picture.src
      ? '<img class="case-photo" alt="" src="'+esc(h.photoUrl(picture.id))+'">' : '';
    return '<section class="case-progress" style="--p:' + percent + '">' +
      '<div class="case-cover">'+cover+'<div class="case-text"><small>'+esc(M.caseNo)+'</small><h3>'+esc(M.caseTitle || '')+'</h3>' +
      '<span>'+esc(phaseLabel() || 'Open')+'</span></div><div class="progress-heading"><i class="ring" aria-hidden="true"></i>' +
      '<span>'+esc(number)+'</span><b id="story-progress-label">Story progress</b></div></div>' +
      '<progress aria-labelledby="story-progress-label" max="100" value="' + percent + '"></progress>' +
      '<button data-a="go" data-v="theories" data-id="' + latest.id + '">'+NS.ic.edit+'<span><strong>' +
      (entry && (entry.suspect || entry.reason) ? 'Revisit my theory' : 'Record a theory') +
      '</strong><small>' + esc(latest.label) + '</small></span>' + NS.ic.chev + '</button></section>';
  }
  function theoriesView(r) {
    var reached = reachedCheckpoints(theoryProgress());
    var selected = reached.find(function (checkpoint) { return checkpoint.id === r.id; }) || reached[reached.length - 1];
    var entry = NS.S.theories[selected.id] || {};
    var picker = reached.length === 1 ? '<h2>' + esc(selected.label) + '</h2>' :
      '<label for="theory-checkpoint">Checkpoint</label><select id="theory-checkpoint">' + reached.map(function (checkpoint) {
        return '<option value="' + checkpoint.id + '"' + (checkpoint === selected ? ' selected' : '') + '>' + esc(checkpoint.label) + '</option>';
      }).join('') + '</select>';
    return view(h.nav({ back: 'Evidence', title: 'My theories' }) + '<div class="scroll"><div class="ltitle">My theories</div>' +
      '<div class="theory-entry" data-checkpoint="' + selected.id + '">' + picker +
      '<p>You can skip or revise any entry without changing the ending.</p>' +
      '<label for="theory-suspect">Who do you suspect?</label>' +
      '<input id="theory-suspect" data-verbatim autocomplete="off" type="text" value="' + esc(entry.suspect) + '">' +
      '<label for="theory-reason">What makes you think so?</label>' +
      '<textarea id="theory-reason" data-verbatim rows="4">' + esc(entry.reason) + '</textarea>' +
      '<small>Your entries save automatically in your notebook.</small></div></div>', { grouped: true });
  }
  function bindTheory(v) {
    var form = v.querySelector('.theory-entry'), id = form.dataset.checkpoint;
    var picker = form.querySelector('select');
    if (picker) picker.addEventListener('change', function () {
      ui.replace({ v: 'theories', id: picker.value });
      var nextPicker = document.getElementById('theory-checkpoint');
      if (nextPicker) nextPicker.focus();
    });
    var suspect = form.querySelector('input'), reason = form.querySelector('textarea');
    form.addEventListener('input', function (e) {
      if (e.target !== suspect && e.target !== reason) return;
      if (suspect.value || reason.value) NS.S.theories[id] = { suspect: suspect.value, reason: reason.value };
      else delete NS.S.theories[id];
      NS.save();
    });
  }

  /* ---------- thread ---------- */
  function threadView(r) {
    var t = threads().filter(function (x) { return x.id === r.id; })[0] || { id: r.id, label: NS.char(r.id).name };
    var arr = (NS.S.threads[r.id] || []).flatMap(function (m) {
      if (!m.x || m.from === 'sys') return [m];
      var parts = NS.textBubbles(m.x,m);
      return parts.map(function (x, i) {
        var part = Object.assign({}, m, { x: x });
        if (i < parts.length - 1) { delete part.img; delete part.aud; delete part.doc; delete part.att; }
        return part;
      });
    });
    var out = [], prevT = null, prevF = null;
    arr.forEach(function (m, i) {
      if (m.from === 'sys') { out.push('<div class="sys">' + esc(m.x) + '</div>'); prevF = null; return; }
      var gap = !prevT || (NS.pd(m.t) - NS.pd(prevT)) > 3600e3;
      if (gap) out.push('<div class="stamp">' + NS.chatStamp(m.t, NS.caseNow()) + '</div>');
      var next = arr[i + 1]; var last = !next || next.from !== m.from;
      var me = m.from === 'me';
      var key = 't:' + m.id;
      var inner = esc(m.x || '');
      if (m.img) inner = '<img src="' + h.photoUrl(m.img) + '" style="border-radius:14px;margin:-2px -6px 4px;max-width:calc(100% + 12px)" data-a="tmImg" data-id="' + esc(m.img) + '" alt="">' + inner;
      if (m.aud) inner += '<button class="att" data-a="tmAud" data-id="' + esc(m.aud) + '">' + NS.ic.wave + ' ' + esc((NS.rec('audio', m.aud) || {}).title || 'Recording') + '</button>';
      if (m.doc) [].concat(m.doc).forEach(function (d) { inner += '<button class="att" data-a="tmDoc" data-id="' + esc(d) + '">' + NS.ic.doc + ' ' + esc((NS.rec('docs', d) || {}).title || 'Document') + '</button>'; });
      if (m.att && !me) [].concat(m.att).forEach(function (k) { var inf = NS.itemInfo(k); if (inf) inner += '<button class="att" data-a="attItem" data-k="' + esc(k) + '">' + NS.ic.link + ' ' + esc(NS.excerpt(inf.title,40)) + '</button>'; });
      out.push('<div class="mrow' + (me ? ' me' : '') + (last ? ' last' : '') + (prevF !== m.from && !gap ? ' gap' : '') + '">' + (me ? '' : h.portrait(m.from, 30)) + '<div class="bub' + (NS.isSaved(key) ? ' saved' : '') + '"' + (me ? '' : h.lp(key)) + '>' + inner + '</div></div>');
      prevT = m.t; prevF = m.from;
    });
    if (NS.typingFor(r.id)) out.push('<div class="typing"><i></i><i></i><i></i></div>');
    var dl = NS.dialoguesFor(r.id).slice(-1);
    var reqs = NS.requestsVisible().filter(function (q) { return (q.by || 'namjoon') === r.id; });
    var chips = dl.map(function (d) { return (d.opts || []).filter(function (o) { return !o.req || NS.okReal(o.req); }).map(function (o) { return '<button class="chip glass" data-a="choose" data-d="' + esc(d.id) + '" data-i="' + d.opts.indexOf(o) + '">' + esc(NS.catalog?NS.field(o,'label'):o.label) + '</button>'; }).join(''); }).join('');
    if (reqs.length) chips = '<button class="chip primary" data-a="openReqs">Send findings (' + reqs.length + ')</button>' + chips;
    if (t.hints) chips += '<button class="chip glass" data-a="hint">' + NS.ic.hint.replace(/20/g, '15') + ' Ask for a pointer</button>';
    var html = h.nav({ back: '', right: '' }) + '<div class="chatfade"></div><button class="chathead" data-a="go" data-v="person" data-id="' + esc(r.id) + '">' + h.portrait(r.id, 52) + '<span class="glass">' + esc(t.label || NS.char(r.id).name) + ' ›</span></button>' +
      '<div class="scroll notop"><div class="chat" style="padding-bottom:' + (chips ? 130 : 96) + 'px"><div class="sys">' + esc(t.intro || 'End-to-end encrypted investigation channel.') + '</div>' + out.join('') + '</div></div>' +
      '<div class="inputbar" style="flex-direction:column;align-items:stretch">' + (chips ? '<div class="chips">' + chips + '</div>' : '') + '<div style="display:flex;gap:8px"><button class="fld glass" data-a="reportReply" style="flex:1">' + esc(chips ? 'Choose a reply above' : 'Waiting for the investigation…') + '</button></div></div>';
    return view(html, { bottom: true });
  }

  /* ---------- devices ---------- */
  function devicesView() {
    var list = NS.devList();
    var html = h.nav({ back: 'Evidence', title: 'Devices' }) + '<div class="scroll">' + big('Forensic images', 'Phones added to case 2026-HS-0211. Each one opens on its own. Tap ◀ Evidence at the top left to come back.') + '<div class="grp">' + list.map(function (d) {
      var w = d.wallpaper || {}, url = NS.wallUrl(w);
      var D = NS.D(d.id), cur = d.id === NS.S.active;
      return '<button class="devcard" data-a="swDev" data-d="' + esc(d.id) + '"><span class="mini" style="' + (url ? 'background-image:url(\'' + url + '\')' : 'background:' + (w.css || '#333')) + '">' + h.portrait(d.owner, 38) + '</span><span><b>' + esc(NS.field(d,'label')) + '</b><span>' + esc(NS.field(d,'source')) + '</span><span>' + esc(NS.field(d,'sub')) + '</span><span class="st' + (cur ? ' cur' : '') + '">' + (d.id === NS.mainDev() ? 'His phone · the one in your hand' : cur ? 'Open now' : (D.unlocked || !d.passcode) ? 'Accessible' : 'Locked · passcode required') + '</span></span></button>';
    }).join('') + '</div><div class="gf">You can also swipe up and hold from the bottom edge (or double-click the bar) to switch phones.</div></div>';
    return view(html, { grouped: true });
  }

  /* ---------- saved ---------- */
  function savedView(r) {
    var seg = r.sub || 'all';
    var keys = NS.S.savedOrder.slice().reverse();
    var used=keys.filter(k=>NS.evidenceStatus(k)==='used');
    var collected=keys.filter(k=>NS.evidenceStatus(k)!=='used');
    var filt = keys.filter(function (k) {
      if(seg==='search')return true;
      if(seg==='used')return used.includes(k);
      if(!collected.includes(k))return false;
      var info = NS.itemInfo(k); if (!info) return false;
      if (seg === 'all') return true;
      if (seg === 'msg') return ['messages', 'evidence', 'glimpse', 'chirp'].indexOf(info.app) >= 0 && !info.img;
      if (seg === 'media') return !!info.img || info.app === 'voicememos' || info.app === 'photos';
      return ['mail', 'files', 'notes', 'safari', 'calendar', 'phone'].indexOf(info.app) >= 0;
    });
    var html = h.nav({ back: 'Evidence', title: 'Saved' }) + '<div class="scroll evi">' + big(NS.language()==='fr'?'Preuves':'Evidence', NS.language()==='fr'?'Vert : prête · Orange : plus tard · Rouge : non pertinente':'Green: ready · Orange: later · Red: not relevant') +
      '<div class="seg">' + [['search', NS.language()==='fr'?'Tout':'All'], ['all', NS.language()==='fr'?'Collectées':'Collected'], ['used', NS.copy('Used','Utilisées','Utilizadas')+' ('+used.length+')']].map(function (s) { return '<button class="' + (seg === s[0] ? 'on' : '') + '" data-a="seg" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<div class="searchf">' + NS.ic.search + '<input placeholder="' + (NS.language()==='fr'?'Rechercher une preuve':'Search saved evidence') + '" data-efilter="1"></div>' +
      collectedRows(filt, seg==='used') + '<div class="ex-nomatch" hidden>' + esc(NS.language()==='fr'?'Aucun résultat':'No results') + '</div></div>';
    return view(html, { grouped: true });
  }

  /* ---------- requests ---------- */
  function requestsView() {
    var open = NS.requestsVisible();
    var opening = '';
    // Explain the one thing between the reader and the next lead: a reply to Namjoon, or the active suspect's interview.
    var choosing = NS.list('dialogues', function (d) { return (d.thread || 'namjoon') === 'namjoon' && NS.S.chosen[d.id] === undefined && NS.okReal(d.req) && (d.opts || []).some(function (o) { return o.lead; }); }).length;
    var listen = [['photo', 'a_int_jk', 'Jungkook’s', 'de Jungkook', 'de Jungkook'], ['yoongi', 'a_int_yoongi', 'Yoongi’s', 'de Yoongi', 'de Yoongi'],
      ['tae', 'a_int_tae', 'Taehyung’s', 'de Taehyung', 'de Taehyung'], ['hoseok', 'a_int_hoseok', 'Hoseok’s', 'de Hoseok', 'de Hoseok'],
      ['mingyu', 'a_int_mingyu', 'Mingyu’s', 'de Mingyu', 'de Mingyu']].filter(function (l) {
      var a = NS.rec('audio', l[1]);
      return NS.has('lead_' + l[0] + '_open') && !NS.has('lead_' + l[0] + '_reported') && !NS.has('heard:' + l[1]) && a && NS.okReal(a.req);
    })[0];
    if (NS.has('req:r_last') && !NS.has('phase:2')) opening = copy('Finish your exchange with Namjoon. He will send the next instructions.', 'Termine ton échange avec Namjoon. Il te donnera la suite.', 'Termina de hablar con Namjoon. Te dará las siguientes instrucciones.');
    else if (choosing) opening = copy('Open Messages and choose your next lead with Namjoon.', 'Ouvre Messages et choisis avec Namjoon la prochaine piste.', 'Abre Mensajes y elige con Namjoon la siguiente pista.');
    else if (listen) opening = copy('Review ' + listen[2] + ' interview in Voice Memos on your work phone first.', 'Écoute d’abord l’audition ' + listen[3] + ' dans Dictaphone, sur ton téléphone pro.', 'Revisa primero la entrevista ' + listen[4] + ' en Notas de Voz, en el móvil del trabajo.');
    else {
      // The active suspect's follow-up is waiting in Interviews.
      var follow = [['photo', 'iv_jaehyun', 'Jaehyun'], ['yoongi', 'iv_yoongi', 'Yoongi'], ['tae', 'iv_taehyung', 'Taehyung'], ['hoseok', 'iv_hoseok', 'Hoseok'], ['mingyu', 'iv_mingyu', 'Mingyu']].filter(function (l) {
        var iv = NS.rec('interviews', l[1]);
        return NS.has('lead_' + l[0] + '_open') && iv && !NS.has('iv:' + l[1]) && NS.okReal(iv.req);
      });
      // The active suspect first; a save upgraded from an older build may also owe the follow-up of a lead it had already reported.
      var again = follow.filter(function (l) { return !NS.has('lead_' + l[0] + '_reported'); })[0] || follow[0];
      if (again) opening = copy('Question ' + again[2] + ' again: the follow-up is waiting in Interviews.', 'Réentends ' + again[2] + ' : l’audition de suivi t’attend dans Auditions.', 'Vuelve a interrogar a ' + again[2] + ': la entrevista de seguimiento te espera en Entrevistas.');
    }
    var done = NS.list('requests', function (q) { return NS.S.reqDone[q.id]; }).sort(function (a, b) { return NS.S.reqDone[b.id] - NS.S.reqDone[a.id]; });
    var card = function (q, isDone) { return '<button class="req' + (isDone ? ' done' : '') + '" data-a="req" data-id="' + esc(q.id) + '"><span class="rby">' + esc(isDone ? 'Closed' : 'Open lead') + '</span><b>' + esc(q.title) + '</b><p>' + esc(q.ask || '') + '</p>' + (!isDone && q.groups ? '<span class="rg">' + q.groups.map(function (g) { return '<span>' + esc(g.label) + '</span>'; }).join('') + '</span>' : '') + '</button>'; };
    var html = h.nav({ back: 'Evidence', title: 'Leads' }) + '<div class="scroll evi">' + big('Leads', 'What you need to prove next. Attach saved evidence that covers every point. The story moves when you can show it.') +
      (open.length ? (opening ? '<div class="gf" style="margin-top:0">' + esc(opening) + '</div>' : '') + open.map(function (q) { return card(q); }).join('') : NS.h.empty('No open leads', opening || (NS.has('in:jimin') && !NS.has('ask_start') && !NS.has('req:r_last') ? 'Open Messages and send Namjoon an update using one of the proposed replies. He’ll give you the first lead.' : 'Keep reading his phone. New leads open as the case develops.'))) +
      (done.length ? '<div class="gh">Closed</div>' + done.map(function (q) { return card(q, true); }).join('') : '') + '</div>';
    return view(html, { grouped: true });
  }
  function requestView(r) {
    var q = NS.rec('requests', r.id); if (!q || (!NS.S.reqDone[q.id] && !NS.okReal(q.req))) return view(h.nav({ back: '' }) + NS.h.empty('Request unavailable'));
    var isDone = !!NS.S.reqDone[q.id];
    var fb = (NS.S.reqFb || {})[q.id];
    var html = h.nav({ back: 'Leads', title: q.title }) + '<div class="scroll evi">' + big(q.title, isDone ? 'Closed' : 'Open lead') +
      '<div class="pnote" style="white-space:normal">' + NS.md(q.brief || q.ask || '') + '</div>' +
      '<div class="gh">What the evidence needs to show</div><div class="grp">' + (q.groups || []).map(function (g) { return '<div class="row"><span class="sq" style="background:var(--fill2);color:var(--label2)">' + NS.ic.flag + '</span><span class="rb"><span class="rt" style="white-space:normal">' + esc(g.label) + '</span>' + (g.help ? '<span class="rs">' + esc(g.help) + '</span>' : '') + '</span></div>'; }).join('') + '</div>' +
      (!isDone && fb ? '<div class="leadfb">' + (fb.x ? '<p>' + esc(fb.x) + '</p>' : '') + (fb.good.length ? '<p class="ok">✓ Holds up: ' + esc(fb.good.join('; ')) + '</p>' : '') + (fb.miss.length ? '<p class="no">Not shown yet: ' + esc(fb.miss.join('; ')) + '</p>' : '') + '</div>' : '') +
      (isDone ? '<div class="gf" style="margin-top:0">Closed. Watch his phone: the story has moved.</div>' : '<button class="bigbtn" data-a="attach" data-id="' + esc(q.id) + '">Attach evidence…</button>') + '</div>';
    return view(html, { grouped: true });
  }
  function attachView(r) {
    var q = NS.rec('requests', r.id);
    var keys = NS.S.savedOrder.slice().reverse();
    keys=keys.filter(k=>NS.evidenceStatus(k)!=='used'||NS.requestAccepts(q,k));
    keys.sort((a,b)=>({green:0,orange:1,red:2,used:3}[NS.evidenceStatus(a,q.id)]-({green:0,orange:1,red:2,used:3}[NS.evidenceStatus(b,q.id)])));
    var html = h.nav({ back: 'Request', title: 'Attach' }) + '<div class="scroll evi">' + big('Attach evidence', 'Choose the saved items that make the case. Only what you send is considered.') +
      '<div class="searchf">' + NS.ic.search + '<input placeholder="' + (NS.language()==='fr'?'Rechercher une preuve':'Search saved evidence') + '" data-efilter="1"></div>' +
      '<div class="grp">' + (keys.length ? keys.map(function (k) { return itemRow(k, { act: 'toggleSel', check: true, sel: sel.items.indexOf(k) >= 0, noLp: true, status:true, requestId:q.id }); }).join('') : NS.h.empty('No saved evidence', 'Save items from the devices first.')) + '</div></div>' +
      '<div style="position:absolute;left:0;right:0;bottom:24px;z-index:30"><button class="bigbtn" id="sendReq" data-a="sendReq" data-id="' + esc(q.id) + '"' + (sel.items.length ? '' : ' disabled') + '>' + (checkLabel(sel.items.length)) + '</button></div>';
    return view(html, { grouped: true });
  }

  /* ---------- persons of interest ---------- */
  function poiRecs() { return NS.list('poi', function (p) { return NS.okReal(p.req); }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function onBoard(charId) { var p = NS.list('poi', function (x) { return x.char === charId && x.section !== 'inv' && NS.okReal(x.req); })[0]; return !!p || !!NS.S.poiAdded[charId]; }
  var LV = { none: 'Not assessed', l1: 'Low', l2: 'Medium', l3: 'High', cleared: 'Cleared' };
  function poiCard(p, charId) {
    var ch = NS.char(charId);
    var lvl = NS.S.poiMark[charId] || 'none';
    return '<button class="poi" data-a="go" data-v="person" data-id="' + esc(charId) + '"><span class="ph3">' + h.portrait(charId, 52) + '<span><b>' + esc(ch.full || ch.name) + '</b><span>' + esc((p && p.rel) || ch.role || '') + '</span></span><span class="lvl ' + lvl + '">' + esc(p && p.section === 'inv' && !NS.S.poiAdded[charId] ? 'Investigator' : LV[lvl]) + '</span></span></button>';
  }
  function poiView(r) {
    var recs = poiRecs();
    var board = recs.filter(function (p) { return p.section !== 'inv'; }).map(function (p) { return p.char; });
    Object.keys(NS.S.poiAdded).forEach(function (c) { if (board.indexOf(c) < 0) board.push(c); });
    var inv = recs.filter(function (p) { return p.section === 'inv'; });
    var html = h.nav({ back: 'Evidence', title: 'People', right: h.icbtn(NS.ic.plus, 'poiAdd', '', 'Flag a person') }) + '<div class="scroll evi">' + big('Persons of interest', 'Your board. Set your own suspicion level and keep notes on each person.') +
      (board.length ? board.map(function (c) { var p = recs.filter(function (x) { return x.char === c; })[0]; return poiCard(p, c); }).join('') : NS.h.empty(NS.tr('No one yet'), NS.tr('People appear here as the case brings them in. You can also flag anyone with +.'))) +
      '<div class="gh" style="margin-top:12px">Assigned investigators</div>' + inv.filter(function (p) { return !NS.S.poiAdded[p.char]; }).map(function (p) { return poiCard(p, p.char); }).join('') + '</div>';
    return view(html, { grouped: true });
  }
  function personView(r) {
    var id = r.id, ch = NS.char(id);
    var p = NS.list('poi', function (x) { return x.char === id && NS.okReal(x.req); })[0];
    var lines = p ? (p.lines || []).filter(function (l) { return NS.okReal(l.req); }) : [];
    var secs = {}; lines.forEach(function (l) { (secs[l.k] = secs[l.k] || []).push(l); });
    var lvl = NS.S.poiMark[id] || 'none';
    var isInv = p && p.section === 'inv';
    var html = h.nav({ back: '', title: ch.full || ch.name }) + '<div class="scroll evi"><div style="text-align:center;padding:0 0 14px">' + h.portrait(id, 90) + '<div style="font-size:24px;font-weight:700;margin-top:10px">' + esc(ch.full || ch.name) + '</div><div style="color:var(--label2);font-size:14px">' + esc((p && p.rel ? NS.field(p, 'rel') : ch.role ? NS.field(ch, 'role') : '')) + (ch.age ? ' · ' + esc(ch.age) : '') + '</div></div>' +
      '<div class="gh">Your assessment</div><div class="seg" style="margin-bottom:6px">' + ['none', 'l1', 'l2', 'l3', 'cleared'].map(function (l) { return '<button class="' + (lvl === l ? 'on' : '') + '" data-a="poiLevel" data-id="' + esc(id) + '" data-l="' + l + '">' + (l === 'none' ? '—' : LV[l]) + '</button>'; }).join('') + '</div>' +
      (isInv ? '<button class="bigbtn sec" data-a="poiFlag" data-id="' + esc(id) + '">' + (NS.S.poiAdded[id] ? 'Remove from my board' : 'Add to persons of interest') + '</button>' : (!p ? '<button class="bigbtn sec" data-a="poiFlag" data-id="' + esc(id) + '">' + (NS.S.poiAdded[id] ? 'Remove from my board' : 'Add to persons of interest') + '</button>' : '')) +
      '<div class="pnote" style="white-space:normal">' + (Object.keys(secs).length ? Object.keys(secs).map(function (k) { return '<div class="poisec"><h5>' + esc(k) + '</h5>' + secs[k].map(function (l) { return '<div class="ln">' + NS.md(l.x) + '</div>'; }).join('') + '</div>'; }).join('') : '<span style="color:var(--label2)">' + esc(ch.bio || 'Nothing on file yet.') + '</span>') + '</div>' +
      '<div class="gh">Your notes</div><div class="pnote" style="padding:8px"><textarea id="poiNote" rows="5" placeholder="' + esc(NS.tr('Theories, questions, contradictions…')) + '" style="width:100%;border:0;background:none;outline:none;font-size:15px;color:var(--label);resize:vertical">' + esc(NS.S.poiNotes[id] || '') + '</textarea></div></div>';
    return view(html, { grouped: true });
  }

  /* ---------- timeline ---------- */
  function timelineView(r) {
    var seg = r.sub || 'all';
    var ents = NS.list('timeline', function (t) { return NS.okReal(t.req); }).map(function (t) { return { t: t.t, x: t.x, kind: t.kind || 'fact', src: t.src }; });
    if (seg !== 'facts') NS.S.savedOrder.forEach(function (k) { var i = inspectable(k); if (i && i.t) ents.push({ t: i.t, x: [NS.tr(i.title||''), i.text && i.text!==i.title ? NS.excerpt(i.text,120) : ''].filter(Boolean).join(' · '), kind: 'saved', key: k }); });
    if (seg === 'facts') ents = ents.filter(function (e) { return e.kind !== 'saved'; });
    ents.sort(function (a, b) { return a.t < b.t ? -1 : 1; });
    var lastY = null, fr=NS.language()==='fr';
    var html = h.nav({ back: 'Evidence', title: 'Timeline' }) + '<div class="scroll evi">' + big('Timeline', 'Verified facts, statements and your saved items, in order.') +
      '<div class="seg">' + [['all', 'Everything'], ['facts', 'Case record only']].map(function (s) { return '<button class="' + (seg === s[0] ? 'on' : '') + '" data-a="seg" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tl">' + ents.map(function (e) {
        var y = (e.t || '').slice(0, 4), yh = '';
        if (y !== lastY) { yh = (lastY===null?'':'</details>')+'<details class="tl-year" open><summary>'+esc(y)+'</summary>'; lastY = y; }
        var col = e.kind === 'fact' ? 'var(--green)' : e.kind === 'claim' ? 'var(--orange)' : e.kind === 'speculation' ? 'var(--purple)' : 'var(--blue)';
        const lab = (fr ? {fact:'VÉRIFIÉ',claim:'DÉCLARATION',saved:'ENREGISTRÉ',speculation:'NON VÉRIFIÉ'} :
          {fact:'VERIFIED',claim:'STATEMENT',saved:'SAVED',speculation:'UNVERIFIED'})[e.kind] || e.kind.toUpperCase();
        const date=esc(NS.fullDate(e.t).replace(/, \d{4}$/, '')) + ' · ' + esc(NS.hm(e.t));
        const summary='<small>'+date+'<span class="tg '+e.kind+'">'+lab+'</span></small><p>'+esc(e.x)+'</p>';
        // A case fact can stand alone. Only link material the player has actually saved.
        if(!e.key)return yh+'<div class="tle" style="--c:'+col+'">'+summary+'</div>';
        return yh+'<details class="tle" style="--c:'+col+'"><summary>'+summary+'</summary><div class="ex-row">'+
          itemRow(e.key,{act:'inspectSaved',status:true})+'</div></details>';
      }).join('') + (ents.length ? '</details>' : NS.h.empty('Nothing yet')) + '</div></div>';
    return view(html, { grouped: true });
  }

  /* ---------- files ---------- */
  function awaitingInterviewReview() {
    var work = NS.mainDev();
    return NS.has('req:r_last') && NS.list('docs').some(function (d) {
      if (d.device !== 'evidence' || !d.req || (d.t && !NS.timeOk(d.t, work))) return false;
      var missing = [].concat(d.req).filter(function (condition) { return !NS.okReal(condition); });
      if (missing.length !== 1 || !missing[0].startsWith('heard:')) return false;
      var recording = NS.rec('audio', missing[0].slice(6));
      return recording && recording.device === work && NS.visible(recording, work);
    });
  }
  function interviewReviewPrompt() {
    return '<p class="hintp" data-verbatim>' + (copy('Review each interview recording to open its summary.', 'Les résumés se débloquent après la consultation des enregistrements correspondants.', 'Revisa cada grabación para desbloquear su resumen.')) + '</p>' +
      '<button class="bigbtn sec" data-a="reviewCaseRecordings" data-verbatim>' +
      (copy('Open Voice Memos', 'Ouvrir Dictaphone', 'Abrir Notas de Voz')) + '</button>';
  }
  ui.actions.reviewCaseRecordings = function (button) {
    if (button.closest('.sheet')) ui.closeLayer();
    ui.go({ dev: NS.mainDev(), app: 'voicememos', r: { v: 'root' } });
  };
  function filesView() {
    var ds = NS.list('docs', function (d) { return d.device === 'evidence' && NS.visible(d); }).sort(function (a, b) { return (b.t || '') > (a.t || '') ? 1 : -1; });
    var groups = {}; ds.forEach(function (d) { (groups[d.folder || 'Case documents'] = groups[d.folder || 'Case documents'] || []).push(d); });
    var aud = NS.list('audio', function (a) { return a.device === 'evidence' && NS.visible(a); });
    var html = h.nav({ back: 'Evidence', title: 'Case Files' }) + '<div class="scroll evi">' + big('Case files', 'Documents released to you by the investigators.') +
      Object.keys(groups).sort().map(function (g) { return '<div class="gh">' + esc(g) + '</div><div class="grp">' + groups[g].map(function (d) { return '<button class="row" data-a="go" data-v="doc" data-id="' + esc(d.id) + '"' + h.lp('docs:' + d.id) + '><span class="sq" style="background:' + (d.conf ? '#b3261e' : '#5e5ce6') + '">' + NS.ic.doc + '</span><span class="rb"><span class="rt">' + esc(d.title) + '</span><span class="rs">' + esc((d.t ? NS.fullDate(d.t) + ' · ' : '') + (d.kind || 'Document')) + '</span></span></button>'; }).join('') + '</div>'; }).join('') +
      (aud.length ? '<div class="gh">Recordings</div><div class="grp">' + aud.map(function (a) { return '<button class="row" data-a="tmAud" data-id="' + esc(a.id) + '"' + h.lp('audio:' + a.id) + '><span class="sq" style="background:#ff453a">' + NS.ic.wave + '</span><span class="rb"><span class="rt">' + esc(a.title) + '</span><span class="rs">' + esc(NS.fullDate(a.t)) + '</span></span></button>'; }).join('') + '</div>' : '') +
      (awaitingInterviewReview() ? interviewReviewPrompt() : ds.length || aud.length ? '' : NS.h.empty('No case files yet')) + '</div>';
    return view(html, { grouped: true });
  }

  /* ---------- notes ---------- */
  function notesView() {
    var withNotes = NS.S.savedOrder.filter(function (k) { return NS.S.saved[k] && NS.S.saved[k].note; });
    var html = h.nav({ back: 'Evidence', title: 'My Notes', right: h.icbtn(NS.ic.plus, 'newNote', '', 'New note') }) + '<div class="scroll evi">' + big('My notes', 'Theories, questions and contradictions. Only you see these.') +
      NS.S.pnotes.map(function (n) { return '<div class="pnote"><small>' + esc(NS.fullDate(n.t)) + ' <button data-a="delNote" data-id="' + esc(n.id) + '" style="float:right;color:var(--red);font-size:13px">Delete</button></small><textarea data-pn="' + esc(n.id) + '" rows="4" placeholder="Write a theory…" style="width:100%;border:0;background:none;outline:none;font-size:15px;color:var(--label);resize:vertical">' + esc(n.x) + '</textarea></div>'; }).join('') +
      (NS.S.pnotes.length ? '' : '<button class="bigbtn sec" data-a="newNote">' + NS.ic.plus + ' New note</button>') +
      (withNotes.length ? '<div class="gh">Notes on saved items</div><div class="grp">' + withNotes.map(function (k) { return itemRow(k); }).join('') + '</div>' : '') + '</div>';
    return view(html, { grouped: true });
  }

  /* ---------- compare ---------- */
  function cmpCol(k) {
    var i = NS.itemInfo(k); if (!i) return '<div class="cc">Unavailable</div>';
    var dv = i.dev && NS.dev(i.dev);
    var body = i.text || '';
    if (i.table === 'docs' || i.table === 'notes' || i.table === 'mails' || i.table === 'web') body = (NS.field(i.rec, 'body') || '').replace(/[#*=|]/g, '');
    if (i.table === 'audio') body = (i.rec.lines || []).map(function (l) { return NS.tr(NS.char(l.who).name || '') + ': ' + NS.field(l, 'x'); }).join('\n');
    if (i.table === 'calls') body = i.text;
    return '<div class="cc"><small>' + esc([dv && NS.field(dv,'label'), ui.appName(i.app), i.t ? NS.fullDate(i.t) + ' ' + NS.hm(i.t) : ''].filter(Boolean).join(' · ')) + '</small>' + (i.img ? '<img src="' + h.photoUrl(i.img) + '" alt="">' : '') + '<b style="display:block;margin-bottom:4px">' + esc(i.title || '') + '</b><div class="ctext">' + esc(body) + '</div><button class="att" style="margin-top:8px;background:var(--fill2)" data-a="evOpen" data-k="' + esc(k) + '">' + NS.ic.link + ' Open at source</button></div>';
  }
  function compareView(r) {
    var keys = NS.S.savedOrder.slice().reverse();
    var html = h.nav({ back: 'Evidence', title: 'Compare' }) + '<div class="scroll evi">' + big('Compare', r.id && r.id2 ? 'Side by side' : (r.id ? NS.copy('Pick a second saved item','Choisis une deuxième preuve','Elige una segunda prueba') : NS.copy('Pick the first saved item','Choisis une première preuve','Elige la primera prueba')));
    if (r.id && r.id2) html += '<div class="cmp">' + cmpCol(r.id) + cmpCol(r.id2) + '</div><div style="display:flex;gap:8px;padding:14px 16px"><button class="bigbtn sec" style="margin:0;flex:1" data-a="cmpSwap">Change second</button><button class="bigbtn sec" style="margin:0;flex:1" data-a="cmpReset">Start over</button></div>';
    else html += (r.id ? '<div class="gh">First item</div><div class="grp">' + itemRow(r.id, { act: 'noop', noLp: true }) + '</div><div class="gh">Choose the second</div>' : '') + '<div class="grp">' + (keys.length ? keys.filter(function (k) { return k !== r.id; }).map(function (k) { return itemRow(k, { act: 'cmpPick', noLp: true }); }).join('') : NS.h.empty('Nothing saved yet')) + '</div>';
    return view(html + '</div>', { grouped: true });
  }

  /* ---------- deduction ---------- */
  function deduceView(r) {
    var d = NS.rec('deduction', 'main'); if (!d) return view(h.nav({ back: '' }) + NS.h.empty('Not available'));
    var a = NS.S.deduction.answers;
    var html = h.nav({ back: 'Evidence', title: d.title || 'Reconstruction' }) + '<div class="scroll evi">' + big(d.title || 'Reconstruct the case', d.intro || '') + '<div class="ded">' +
      (d.steps || []).map(function (s, si) {
        var out = '<div class="q"><h4>' + (si + 1) + '. ' + esc(s.q) + '</h4>' + (s.help ? '<p>' + esc(s.help) + '</p>' : '');
        if (s.type === 'text') out += '<input type="text" data-ded="' + esc(s.id) + '" value="' + esc(a[s.id] || '') + '" placeholder="' + esc(s.ph || 'Full name') + '" autocomplete="off">';
        if (s.type === 'long') out += '<textarea data-ded="' + esc(s.id) + '" rows="3" placeholder="' + esc(s.ph || '') + '">' + esc(a[s.id] || '') + '</textarea>';
        if (s.type === 'choice') out += (s.opts || []).map(function (o, i) { return '<button class="opt' + (a[s.id] === i ? ' on' : '') + '" data-a="dedOpt" data-q="' + esc(s.id) + '" data-i="' + i + '"><span class="ck"></span><span>' + esc(o) + '</span></button>'; }).join('');
        if (s.type === 'evidence') { var ks = a[s.id] || []; out += '<div class="slot">' + ks.map(function (k) { var inf = NS.itemInfo(k); return '<div class="sitem">' + NS.ic.bookmarkFill + '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(inf ? NS.tr(inf.title) + ' · ' + NS.excerpt(inf.text,40) : k) + '</span><button data-a="dedRm" data-q="' + esc(s.id) + '" data-k="' + esc(k) + '">Remove</button></div>'; }).join('') + '<button class="bigbtn sec" style="margin:4px 0 0;width:100%;height:44px;font-size:15px" data-a="dedPick" data-q="' + esc(s.id) + '">' + NS.ic.plus + ' Attach saved evidence</button></div>'; }
        if (s.type === 'classify') { var cv = a[s.id] || {}; out += '<div class="cls">' + (s.items || []).map(function (it, i) { return '<div class="clr"><p>' + esc(it.x) + '</p><div class="clb">' + (s.opts || []).map(function (o) { return '<button class="' + (cv[i] === o ? 'on' : '') + '" data-a="dedCls" data-q="' + esc(s.id) + '" data-i="' + i + '" data-c="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>'; }
        return out + '<div class="dfb" data-fb="' + esc(s.id) + '" style="font-size:14px;margin-top:8px;color:var(--red)"></div></div>';
      }).join('') + '</div><button class="bigbtn" data-a="dedSubmit">Submit reconstruction</button><div class="gf" style="margin-top:-8px">You can revise and resubmit. Nothing here can lock you out of the ending.</div></div>';
    return view(html, { grouped: true });
  }
  function bindDeduce(v) {
    $$('[data-ded]', v).forEach(function (inp) { inp.addEventListener('input', function () { NS.S.deduction.answers[inp.dataset.ded] = inp.value; NS.save(); }); });
    var fb = NS.S.deduction.fb || {};
    Object.keys(fb).forEach(function (k) { var el = v.querySelector('[data-fb="' + k + '"]'); if (el) { el.textContent = fb[k].x; el.style.color = fb[k].ok ? 'var(--green)' : 'var(--red)'; } });
  }
  function pickEvidence(qid) {
    var keys = NS.S.savedOrder.slice().reverse();
    var cur = NS.S.deduction.answers[qid] || [];
    var sh = ui.sheet({ title: 'Attach evidence', html: '<div class="grp evi" style="margin:0;background:var(--fill2)">' + (keys.length ? keys.map(function (k) { return itemRow(k, { act: 'dedToggle', check: true, sel: cur.indexOf(k) >= 0, noLp: true }).replace('data-a="dedToggle"', 'data-a="dedToggle" data-q="' + esc(qid) + '"'); }).join('') : NS.h.empty('Nothing saved')) + '</div><button class="bigbtn" style="margin:14px 0 0;width:100%" data-a="closeLayerRe">Done</button>' });
  }
  ui.actions.dedToggle = function (el) { var q = el.dataset.q, k = el.dataset.k; var a = NS.S.deduction.answers; a[q] = a[q] || []; var i = a[q].indexOf(k); if (i >= 0) a[q].splice(i, 1); else a[q].push(k); el.classList.toggle('sel', i < 0); el.querySelector('.ck').innerHTML = i < 0 ? NS.ic.check : ''; NS.save(); };
  ui.actions.closeLayerRe = function () { ui.closeLayer(); ui.rerender(); };
  function submitDeduction() {
    var d = NS.rec('deduction', 'main'); var a = NS.S.deduction.answers; var fb = {}; var allOk = true;
    NS.S.deduction.tries = (NS.S.deduction.tries || 0) + 1;
    (d.steps || []).forEach(function (s) {
      var ok = true, msg = '';
      if (s.type === 'text') {
        ok = NS.checkAnswerText(s, a[s.id] || '');
        if (!ok) { var v = NS.norm(a[s.id] || ''); msg = s.wrongDefault || 'The evidence you have does not point there.'; (s.wrong || []).forEach(function (w) { if (w.m.some(function (m) { return v.indexOf(NS.norm(m)) >= 0; })) msg = w.x; }); if (!v) msg = 'Name the person you believe is responsible.'; }
      }
      if (s.type === 'long') { ok = !s.need || (a[s.id] || '').trim().length >= (s.need || 0); if (!ok) msg = 'Write a little more.'; }
      if (s.type === 'choice') { ok = a[s.id] === s.correct; if (!ok) msg = a[s.id] === undefined ? 'Choose an answer.' : (s.why && s.why[a[s.id]]) || 'That explanation doesn’t hold up against what you have.'; }
      if (s.type === 'evidence') { var ks = a[s.id] || []; ok = ks.some(function (k) { return (s.any || []).indexOf(k) >= 0; }); if (!ok) msg = ks.length ? (s.weak || 'None of these actually establishes this point.') : 'Attach at least one saved item.'; }
      if (s.type === 'classify') { var cv = a[s.id] || {}; var wrong = (s.items || []).filter(function (it, i) { return cv[i] !== it.a; }).length; ok = wrong === 0; if (!ok) msg = copy(wrong + ' of ' + s.items.length + ' statements are not classified the way the evidence supports.', 'Classements à revoir au vu des preuves • ' + wrong + ' / ' + s.items.length, 'Declaraciones que debes reclasificar según las pruebas · ' + wrong + ' / ' + s.items.length); }
      fb[s.id] = { ok: ok, x: ok ? (s.right || '✓') : msg };
      if (!ok) allOk = false;
    });
    NS.S.deduction.fb = fb; NS.save();
    if (allOk) {
      NS.S.deduction.done = true;
      NS.flag('deduced');
      NS.runActions(d.success || [], 'deduce');
      var st = ui.navOf('evidence'); st.length = 1; NS.save();
      ui.dialog({ title: 'It holds up', text: 'Every point stands. You know whose phone this is now. Keep it close and watch what comes in.', buttons: [{ label: 'OK', pri: true }] });
    } else { NS.flag('deduceTry'); ui.sound('err'); ui.toast('Not everything holds up yet'); }
    ui.rerender();
  }

  NS.on('thread', function (th) { if (NS.D().app === 'evidence') { var r = ui.route(); if (r && (r.v === 'thread' && r.id === th || r.v === 'root')) ui.rerender(); } });
  NS.on('change', function () { if (NS.D() && NS.D().app === 'evidence') { var r = ui.route(); if (r && (r.v === 'thread' || r.v === 'root')) { ui.rerender(); } } });
  ui.viewingThread = function () {
    var D = NS.D(); var r = ui.route();
    if (D.app === 'evidence') return r && r.v === 'thread' ? r.id : null;
    if (D.app === 'messages' && NS.S.active === NS.mainDev() && r && r.v === 'conv') { var c = NS.rec('convs', r.id); return (c && c.live) || null; }
    return null;
  };
  /* Stuck guidance (audit 12 Dec): a required lead, interview or the reconstruction can be
     hidden until the player has reviewed specific material (release gates in reader-release.js).
     The hints share those gates, so without this the player saw "Nothing is blocking you".
     Point at the first thing the player can act on now, without naming anything not yet reachable. */
  function deviceOpen(id) { return NS.devAuthorized(id) && (NS.has('in:' + id) || !NS.dev(id).passcode); }
  function reachableKey(key) {
    var p = String(key).split(':'), t = p[0], id = p[1], work = NS.mainDev();
    if (t === 't') return !!NS.itemInfo(key);
    if (t === 'm') {
      var c = NS.rec('convs', id); if (!c) return null;
      var dv = (c.devices || []).find(function (d) {
        return deviceOpen(d) && NS.convsFor(d, c.app || 'messages').some(function (x) { return x.id === id; }) &&
          (NS.msgsFor(c, d).some(function (x) { return x.id === p[2]; }) ||
           (c.msgs || []).some(function (m) { return m.id === p[2] && m.draft && m.on === d && NS.okReal(m.req) && NS.timeOk(m.t, d); }));
      });
      return dv || null;
    }
    var r = NS.rec(t, p.slice(1).join(':')); if (!r) return null;
    // A web page behind a search is reachable: the player only has to type one of its keywords.
    if (t === 'web' && (r.kw || []).length && deviceOpen(work) && (!r.t || NS.timeOk(r.t, work)) &&
        [].concat(r.req || []).every(function (term) { return String(term).split('|').some(function (a) { return a.trim().indexOf('search:') === 0; }) || NS.okReal(term); })) return work;
    if (!NS.okReal(r.req)) return null;
    if (r.deleted && !NS.okReal(r.delReq || 'never')) return null;
    if (t === 'posts') return NS.devList().some(function (d) { return (d.apps || []).indexOf(r.app || 'glimpse') >= 0 && deviceOpen(d.id) && NS.visible(r, d.id) && r.t <= NS.socialNow(d.id); }) || null;
    var devs = !r.device || r.device === 'evidence' ? [work] : [].concat(r.device);
    return devs.find(function (d) {
      if (!deviceOpen(d) || !NS.visible(r, d)) return false;
      return !(t === 'photos' && r.hidden && !NS.okReal(NS.dev(d).hiddenReq || 'never'));
    }) || null;
  }
  function termKey(term) {
    var c = term.indexOf(':'), type = term.slice(0, c), id = term.slice(c + 1);
    if (type === 'heard') return 'audio:' + id;
    if (type === 'saved' || type === 'seen') return id;
    if (type === 'view') { var table = NS.TABLES.find(function (x) { return x !== 'm' && NS.rec(x, id); }); return table ? table + ':' + id : null; }
    return null;
  }
  function pointerFor(condition, depth) {
    if (depth > 3 || NS.okReal(condition)) return null;
    var parts = String(condition).split('|');
    for (var i = 0; i < parts.length; i++) {
      var term = parts[i].trim(); if (!term || term[0] === '!') continue;
      var c = term.indexOf(':'), type = term.slice(0, c), id = term.slice(c + 1);
      if (type === 'req') {
        var lead = NS.rec('requests', id); if (!lead || NS.S.reqDone[id] || NS.has('req:' + id)) continue;
        if (NS.okReal(lead.req)) return { kind: 'lead', id: id, label: lead.title };
        var inner = pointerForRecord(lead, depth + 1); if (inner) return inner;
      } else if (type === 'iv') {
        var iv = NS.rec('interviews', id); if (!iv) continue;
        if (NS.okReal(iv.req)) return { kind: 'interview', id: id, label: iv.title };
        var deeper = pointerForRecord(iv, depth + 1); if (deeper) return deeper;
      } else if (type === 'in') {
        if (NS.devAuthorized(id)) return { kind: 'phone', id: id, label: NS.dev(id).label || id };
      } else {
        var key = termKey(term), dev = key && reachableKey(key);
        if (!dev) continue;
        var info = NS.itemInfo(key); if (!info) continue;
        var label = key.indexOf('m:') === 0 ? NS.convTitle(NS.rec('convs', key.split(':')[1]), typeof dev === 'string' ? dev : NS.mainDev()) : info.title;
        return { kind: type === 'heard' ? 'recording' : 'item', key: key, label: label || info.title };
      }
    }
    return null;
  }
  function pointerForRecord(rec, depth) {
    var reqs = [].concat(rec && rec.req || []);
    for (var i = 0; i < reqs.length; i++) { var hit = pointerFor(reqs[i], depth || 0); if (hit) return hit; }
    return null;
  }
  // Leads the story cannot finish without: those that advance the case (phase, flag, phone),
  // plus every lead another required gate names. Side leads never block the ending.
  function requiredLeadIds() {
    var ids = {}, queue = [];
    NS.list('requests').forEach(function (q) {
      if (!q.optional && (q.success || []).some(function (a) { return a.phase || a.flag || a.device; })) { ids[q.id] = 1; queue.push(q); }
    });
    var d = NS.rec('deduction', 'main'); if (d) queue.push(d);
    NS.list('interviews', function (iv) { return !iv.optional; }).forEach(function (iv) { queue.push(iv); });
    while (queue.length) {
      [].concat(queue.shift().req || []).join('|').split('|').forEach(function (term) {
        var id = term.trim().indexOf('req:') === 0 ? term.trim().slice(4) : null, q = id && NS.rec('requests', id);
        if (q && !ids[id]) { ids[id] = 1; queue.push(q); }
      });
    }
    return ids;
  }
  NS.stuckPointer = function () {
    var need = requiredLeadIds();
    var leads = NS.list('requests', function (q) { return need[q.id] && !NS.S.reqDone[q.id] && !NS.has('req:' + q.id); }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    for (var i = 0; i < leads.length; i++) {
      var hit = NS.okReal(leads[i].req) ? { kind: 'lead', id: leads[i].id, label: leads[i].title } : pointerForRecord(leads[i], 0);
      if (hit) return hit;
    }
    var ivs = NS.list('interviews', function (iv) { return !iv.optional && !NS.has('iv:' + iv.id); });
    for (var j = 0; j < ivs.length; j++) { var p = NS.okReal(ivs[j].req) ? { kind: 'interview', id: ivs[j].id, label: ivs[j].title } : pointerForRecord(ivs[j], 0); if (p) return p; }
    var d = NS.rec('deduction', 'main');
    if (d && !NS.has('deduced')) return NS.okReal(d.req) ? { kind: 'deduce', label: 'Reconstruct the case' } : pointerForRecord(d, 0);
    return null;
  };
  function outstandingReview() {
    var p = NS.stuckPointer(); if (!p) return '';
    var why = {
      lead: 'There is still an open question in this file.',
      interview: 'There is still an open question in this file.',
      deduce: 'There is still an open question in this file.',
      recording: 'One recording still needs review. Play it to the end, or open the transcript and read every line.',
      item: 'Something already on file still needs a proper look. Open it and read it carefully.',
      phone: 'A phone in the case still needs to be opened and looked through.'
    }[p.kind];
    var action = p.kind === 'lead' ? ' data-a="hintFile" data-v="request" data-id="' + esc(p.id) + '"'
      : p.kind === 'interview' ? ' data-a="hintFile" data-v="interview" data-id="' + esc(p.id) + '"'
      : p.kind === 'deduce' ? ' data-a="hintFile" data-v="deduce" data-id=""'
      : p.kind === 'phone' ? ' data-a="hintPhone" data-id="' + esc(p.id) + '"'
      : ' data-a="hintItem" data-k="' + esc(p.key) + '"';
    return '<p class="hintp">' + esc(NS.tr(why)) + '</p><button class="bigbtn sec"' + action + '>' + esc(NS.tr(p.label)) + '</button>';
  }
  ui.actions.hintPhone = function (el) { ui.closeLayer(); ui.switchDevice(el.dataset.id); };
  ui.actions.hintItem = function (el) { ui.closeLayer(); NS.openItem(el.dataset.k); };
  ui.actions.hintFile = function (el) { ui.closeLayer(); ui.openEvidence({v:el.dataset.v, id:el.dataset.id}); };
  ui.actions.hintRecording = function (el) { ui.closeLayer(); NS.openItem('audio:' + el.dataset.id); };
  /* ---------- the full guide (12 Dec): "Have you checked…?" then "Show me exactly" ----------
     Built from the game data for whatever the player needs right now, so it covers every lead,
     interview and blocker, including ones added later. Level 1 names the phone and the app;
     level 2 names the item, opens it and says how to save and attach it. */
  var APPS = { messages: ['Messages', 'Messages'], notes: ['Notes', 'Notes'], mail: ['Mail', 'Mail'], safari: ['Safari', 'Safari'],
    calendar: ['Calendar', 'Calendrier'], voicememos: ['Voice Memos', 'Dictaphone'], phone: ['Phone', 'Téléphone'], photos: ['Photos', 'Photos'],
    glimpse: ['Instagram', 'Instagram'], chirp: ['X', 'X'], reddit: ['Reddit', 'Reddit'], spotify: ['Spotify', 'Spotify'],
    files: ['Evidence → Case Files', 'Preuves → Dossiers d’enquête'], evidence: ['Evidence', 'Preuves'] };
  function appName(a) { var n = APPS[a] || [a, a]; return copy(n[0], n[1], NS.tr(n[0])); }
  function devName(id) { return id === NS.mainDev() ? (copy('Seokjin’s work phone', 'le téléphone de travail de Seokjin')) : NS.tr(NS.dev(id).label || id).replace(/^L(['’])/, 'l$1'); }
  function q(s) { return copy('“' + s + '”', '« ' + s + ' »', '«' + s + '»'); }
  function haveKey(k) { return NS.S.savedOrder.indexOf(k) >= 0 && (k.indexOf('audio:') !== 0 || NS.has('heard:' + k.slice(6))); }
  // Where an item lives: phone, app, the place inside the app, and its name as the player sees it.
  function placeOf(key) {
    var dev = reachableKey(key); if (!dev) return null;
    var p = String(key).split(':'), t = p[0], id = p.slice(1).join(':'), info = NS.itemInfo(key) || {}, r = info.rec || {};
    var d = typeof dev === 'string' ? dev : NS.mainDev(), app = info.app || 'evidence', where = [], name = info.title || '';
    if (t === 't') { d = NS.mainDev(); app = 'messages'; name = copy('your chat with Namjoon', 'ta conversation avec Namjoon'); }
    else if (t === 'm') {
      var c = NS.rec('convs', p[1]); app = c.app || 'messages'; name = NS.convTitle(c, d);
      if (c.folder && c.folder[d] === 'archived') where.push(copy('Archived', 'Archivé'));
      if ((info.msg || {}).del) where.push(copy('recovered messages', 'messages récupérés'));
      if (app !== 'messages') where.push(copy('direct messages', 'messages privés'));
    } else if (t === 'docs' && (!r.device || r.device === 'evidence')) { app = 'files'; d = NS.mainDev(); }
    else if (t === 'docs') { app = 'mail'; where.push(copy('attachment', 'pièce jointe')); }
    else if (t === 'audio') { app = r.kind === 'voicemail' ? 'phone' : 'voicememos'; if (r.kind === 'voicemail') where.push(copy('Voicemail', 'Messagerie')); if (!r.device || r.device === 'evidence') { app = 'voicememos'; d = NS.mainDev(); } }
    else if (t === 'calls') { where.push(copy('Recents', 'Appels récents')); }
    else if (t === 'contacts') { where.push(NS.tr('Contacts')); }
    else if (t === 'photos') { if (r.hidden) where.push(copy('Albums → Hidden', 'Albums → Caché')); else if (r.deleted) where.push(copy('Albums → Recently Deleted', 'Albums → Supprimé récemment')); else if (r.shot) where.push(copy('Screenshots', 'Captures d’écran')); }
    else if (t === 'web') { var kw = (r.kw || [])[0]; if (kw) where.push((copy('search ', 'cherche ', 'busca ')) + q(NS.tr(kw))); }
    else if (t === 'cal') { name = name + ' · ' + NS.fullDate(r.start || r.t); }
    else if (t === 'posts') { d = NS.devList().map(function (x) { return x.id; }).find(function (x) { return (NS.dev(x).apps || []).indexOf(r.app || 'glimpse') >= 0 && deviceOpen(x) && NS.visible(r, x); }) || d; app = r.app || 'glimpse'; }
    if (t === 'notes' && r.lock && !NS.has('solved:' + id)) where.push(copy('locked', 'verrouillée'));
    return { key: key, dev: d, app: app, where: where, name: NS.tr(name), recording: t === 'audio', lock: t === 'notes' && r.lock && !NS.has('solved:' + id) ? r.lock : null };
  }
  function leadOfHint(h) { var m = String(h && h.until || '').match(/req:(r_\w+)/); return m && NS.rec('requests', m[1]); }
  function leadChecks(r) {
    var keys = [];
    if (r.proofPairs) {
      if (!r.proofPairs.some(function (pair) { return pair.every(haveKey); })) {
        var pair = r.proofPairs.find(function (pr) { return pr.every(function (k) { return haveKey(k) || reachableKey(k); }); }) || r.proofPairs[0];
        pair.forEach(function (k) { if (!haveKey(k)) keys.push({ key: k, label: '' }); });
      }
    } else (r.groups || []).forEach(function (g) {
      if (g.any.some(haveKey)) return;
      var k = g.any.find(function (x) { return reachableKey(x); });
      keys.push({ key: k || null, label: g.label });
    });
    return keys;
  }
  function interviewChecks(iv) {
    var st = NS.S.iv && NS.S.iv[iv.id] || {}, out = [];
    (iv.steps || []).forEach(function (s, i) {
      if (s.type !== 'press' || i < (st.s || 0) || (st.broke || {})[s.id]) return;
      if ((s.accept || []).some(haveKey)) return;
      out.push({ key: (s.accept || []).find(function (k) { return reachableKey(k); }) || null, label: '' });
    });
    return out;
  }
  // What the player needs now: the open lead the current hint is about, otherwise the required blocker.
  function objective() {
    var h = NS.currentHint(), lead = leadOfHint(h), need = requiredLeadIds(), p = NS.stuckPointer();
    if (h && !lead) return null;                       // passcodes, reconstruction, reports: the written hints already end with the answer
    if (lead && (need[lead.id] || !p)) return NS.okReal(lead.req) ? { kind: 'lead', rec: lead } : (pointerForRecord(lead, 0) ? { kind: 'item', ptr: pointerForRecord(lead, 0) } : null);
    if (!p) return null;
    if (p.kind === 'lead') return { kind: 'lead', rec: NS.rec('requests', p.id) };
    if (p.kind === 'interview') return { kind: 'interview', rec: NS.rec('interviews', p.id) };
    if (p.kind === 'deduce') return null;
    return { kind: 'item', ptr: p };
  }
  function guideChecks(o) {
    if (o.kind === 'lead') return leadChecks(o.rec);
    if (o.kind === 'interview') return interviewChecks(o.rec);
    if (o.ptr.kind === 'phone') return [{ phone: o.ptr.id, label: '' }];
    return [{ key: o.ptr.key, label: '', read: true }];
  }
  function guideTitle(o) { return o.kind === 'item' ? '' : q(NS.tr(o.rec.title)); }
  function openLeadButton(o) {
    if (o.kind === 'lead') return '<button class="bigbtn sec" data-a="hintFile" data-v="request" data-id="' + esc(o.rec.id) + '" data-verbatim>' + esc(copy('Open the lead ' + guideTitle(o), 'Ouvrir la piste ' + guideTitle(o), 'Abrir la pista ' + guideTitle(o))) + '</button>';
    if (o.kind === 'interview') return '<button class="bigbtn sec" data-a="hintFile" data-v="interview" data-id="' + esc(o.rec.id) + '" data-verbatim>' + esc(copy('Open the interview ' + guideTitle(o), 'Ouvrir l’audition ' + guideTitle(o), 'Abrir la entrevista ' + guideTitle(o))) + '</button>';
    return '';
  }
  /* Floating Evidence tab bar on every section root (design pass, 12 Dec). */
  var EV_TABS = [
    ['root', 'Case', '<svg viewBox="0 0 24 24"><path d="M3 7.2c0-1 .8-1.7 1.7-1.7h4.5l2 2h8.1c1 0 1.7.8 1.7 1.7v8.6c0 1-.8 1.7-1.7 1.7H4.7c-1 0-1.7-.8-1.7-1.7z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'],
    ['requests', 'Leads', '<svg viewBox="0 0 24 24"><path d="M5 21V4m0 0h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>'],
    ['interviews', 'Interviews', '<svg viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'],
    ['board', 'Board', '<svg viewBox="0 0 24 24"><circle cx="6" cy="7" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="18" cy="6" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="17.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m8.2 7.6 7.6-1.2M7.2 9.1l3.6 6.3m6-7.3-3.4 7.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'],
    ['timeline', 'Timeline', '<svg viewBox="0 0 24 24"><path d="M6 4v16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="6" cy="7" r="2" fill="currentColor"/><circle cx="6" cy="17" r="2" fill="currentColor"/><path d="M11 7h8M11 12h6M11 17h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>']
  ];
  NS.evTabsHtml = function (r) {
    var st = ui.navOf('evidence'), here = r && r.v || 'root';
    // The board is a full canvas with its own tray, so it keeps its back button instead of the tab bar.
    if (st.length > 2 || here === 'board' || !EV_TABS.some(function (t) { return t[0] === here; })) return '';
    return '<nav class="evtabs glass" aria-label="Evidence">' + EV_TABS.filter(t=>t[0]!=='board'||NS.okReal('phase:1')).map(function (t) {
      return '<button data-a="evTab" data-v="' + t[0] + '"' + (t[0] === here ? ' class="on" aria-current="page"' : '') + '>' + t[2] + '<span>' + t[1] + '</span></button>';
    }).join('') + '</nav>';
  };
  ui.actions.evTab = function (el) {
    var st = ui.navOf('evidence'), v = el.dataset.v; if ((ui.route() || {}).v === v) return;
    if(v==='board' && !NS.okReal('phase:1'))return;
    ui.saveScroll(); st.length = 1; if (v !== 'root') st.push({ v: v }); NS.save(); ui.renderView();
  };
  NS.stuckGuide = function () { var o = objective(); return o && { kind: o.kind, id: o.rec && o.rec.id, checks: guideChecks(o).map(function (c) { return c.phone ? { phone: c.phone } : { key: c.key, label: c.label, place: c.key && placeOf(c.key) }; }) }; };
  function guideButton() { return objective() ? '<button class="bigbtn sec" data-a="guideWhere" style="margin:14px 0 4px" data-verbatim>' + esc(copy('Still stuck? Show me where to look', 'Toujours bloqué ? Où regarder')) + '</button>' : ''; }
  function showGuide(exact) {
    var o = objective(); if (!o) { showHint(false); return; }
    var checks = guideChecks(o), html = '';
    if (!checks.length) {
      html = '<p class="hintp" data-verbatim>' + esc(copy(o.kind === 'interview' ? 'You already have what this interview needs. Open it and present your evidence when he denies something.' : 'You’ve already saved everything ' + guideTitle(o) + ' needs. Open the lead, tap Attach evidence, pick the green items and send.', o.kind === 'interview' ? 'Tu as déjà ce qu’il faut pour cette audition. Ouvre-la et présente tes preuves quand il nie.' : 'Tu as déjà enregistré tout ce qu’il faut pour ' + guideTitle(o) + '. Ouvre la piste, touche « Joindre des preuves », choisis les éléments en vert et envoie.', o.kind === 'interview' ? NS.tr('You already have what this interview needs. Open it and present your evidence when he denies something.') : 'Ya tienes todo lo necesario para ' + guideTitle(o) + '. Abre la pista, toca «Adjuntar pruebas», elige las verdes y envíalas.')) + '</p>' + openLeadButton(o);
      ui.sheet({ title: copy('Where to look', 'Où regarder'), html: html }); return;
    }
    if (o.kind !== 'item') html += '<p class="hintp" data-verbatim>' + esc(copy('For ' + (o.kind === 'lead' ? 'the lead ' : 'the interview ') + guideTitle(o) + ':', (o.kind === 'lead' ? 'Pour la piste ' : 'Pour l’audition ') + guideTitle(o) + ' :', (o.kind === 'lead' ? 'Pista ' : 'Entrevista ') + guideTitle(o))) + '</p>';
    checks.forEach(function (c, i) {
      var pl = c.key && placeOf(c.key), line, extra = '', btn = '';
      if (c.phone) {
        line = exact ? (copy('Open ' + devName(c.phone) + ': Evidence → Forensic images, then look through its apps.', 'Ouvre ' + devName(c.phone) + ' : Preuves → Copies des téléphones, puis parcours ses applis.', 'Abre ' + devName(c.phone) + ' desde Pruebas → Copias forenses y revisa sus apps.'))
          : (copy('Have you opened ' + devName(c.phone) + '? (Evidence → Forensic images)', 'As-tu ouvert ' + devName(c.phone) + ' ? (Preuves → Copies des téléphones)', '¿Has abierto ' + devName(c.phone) + '? (Pruebas → Copias forenses)'));
        btn = exact ? '<button class="bigbtn sec" data-a="hintPhone" data-id="' + esc(c.phone) + '" data-verbatim>' + esc(copy('Open this phone', 'Ouvrir ce téléphone')) + '</button>' : '';
      } else if (!pl) {
        line = copy('What you need isn’t reachable yet. Work on the other leads or reread Namjoon’s latest messages.', 'Ce qu’il te manque n’est pas encore accessible. Avance sur les autres pistes ou relis les nouveaux messages de Namjoon.');
      } else if (!exact) {
        line = pl.recording
          ? (copy('Have you played a recording all the way through in ' + appName(pl.app) + ' on ' + devName(pl.dev) + '?', 'As-tu écouté jusqu’au bout un enregistrement dans ' + appName(pl.app) + ' sur ' + devName(pl.dev) + ' ?', '¿Has reproducido hasta el final alguna grabación en ' + appName(pl.app) + ' en ' + devName(pl.dev) + '?'))
          : (copy('Have you checked ' + appName(pl.app) + ' on ' + devName(pl.dev) + '?', 'As-tu regardé dans ' + appName(pl.app) + ' sur ' + devName(pl.dev) + ' ?', '¿Has mirado en ' + appName(pl.app) + ' en ' + devName(pl.dev) + '?'));
        if (pl.where.length && pl.where.some(function (w) { return /Archiv|Hidden|Caché|Deleted|Supprimé|Voicemail|Messagerie|Recents|récents|récupérés|recovered|Oculto|Eliminadas|Buzón|Recientes|recuperados|busca|search|cherche/.test(w); }))
          extra = (copy('Don’t forget: ', 'Pense à regarder : ', 'No olvides revisar ')) + pl.where.map(function (w) { return /^(search|cherche|busca) /.test(w) ? (copy('a search', 'une recherche')) : w; }).join(' · ');
      } else {
        line = (copy('Open ', 'Ouvre ', 'Abre ')) + q(pl.name) + (copy(' in ', ' dans ', ' en ')) + appName(pl.app) + (pl.where.length ? ' → ' + pl.where.join(' → ') : '') + (copy(' on ', ' sur ', ' en ')) + devName(pl.dev) + '.';
        extra = pl.recording ? (copy('Play it to the end, or open the transcript and read every line.', 'Lance-le jusqu’au bout, ou ouvre la transcription et lis chaque ligne.'))
          : pl.lock ? (copy('The note is locked. Clue: ', 'La note est verrouillée. Indice : ', 'La nota está bloqueada. Esta es la pista ')) + q(NS.tr(pl.lock.hint || '')) + ((pl.lock.help || []).length ? ' · ' + NS.tr(pl.lock.help[pl.lock.help.length - 1]) : '')
          : c.read ? (copy('Open it and read it all the way through.', 'Ouvre-le et lis-le jusqu’au bout.'))
          : (copy('Press and hold it (right-click on a computer), then Save to Evidence.', 'Appuie longuement dessus (clic droit sur ordinateur), puis « Ajouter aux preuves ».'));
        btn = '<button class="bigbtn sec" data-a="hintItem" data-k="' + esc(pl.key) + '" data-verbatim>' + esc(copy('Open it', 'L’ouvrir')) + '</button>';
      }
      html += '<div class="hintstep"><span>' + (i + 1) + '</span><p data-verbatim>' + (c.label ? '<b>' + esc(NS.tr(c.label)) + '</b><br>' : '') + esc(line) + (extra ? '<br><small>' + esc(extra) + '</small>' : '') + '</p></div>' + btn;
    });
    if (exact && o.kind !== 'item') html += '<p class="hintp" data-verbatim>' + esc(copy(o.kind === 'lead' ? 'Then open the lead, tap Attach evidence and pick these items.' : 'Then open the interview and present these items when he denies something.', o.kind === 'lead' ? 'Ensuite, ouvre la piste, touche « Joindre des preuves » et choisis ces éléments.' : 'Ensuite, ouvre l’audition et présente ces éléments quand il nie.', NS.tr(o.kind === 'lead' ? 'Then open the lead, tap Attach evidence and pick these items.' : 'Then open the interview and present these items when he denies something.'))) + '</p>' + openLeadButton(o);
    if (!exact) html += '<button class="bigbtn sec" data-a="guideExact" style="margin:14px 0 4px" data-verbatim>' + esc(copy('Show the solution', 'Voir la solution')) + '</button>';
    NS.flag('guide:' + (exact ? 'exact' : 'where'));
    ui.sheet({ title: exact ? 'Solution' : (copy('Where to look', 'Où regarder')), html: html });
  }
  NS.showGuide = showGuide;
  ui.actions.guideWhere = function () { ui.closeLayer(); setTimeout(function () { showGuide(false); }, 280); };
  ui.actions.guideExact = function () { ui.closeLayer(); setTimeout(function () { showGuide(true); }, 280); };
  function showHint(more) {
    // A required blocker comes before an optional lead's hint (an open side lead must not hide the stall).
    var h = NS.currentHint(), hl = leadOfHint(h);
    if (h && hl && !requiredLeadIds()[hl.id] && NS.stuckPointer()) {
      ui.sheet({ title: 'Stuck?', html: outstandingReview() + guideButton() }); return;
    }
    var res = NS.askHint(more);
    if (res.none) {
      ui.sheet({ title: 'Stuck?', html: (outstandingReview() || (awaitingInterviewReview() ? interviewReviewPrompt()
        : '<p class="hintp">Nothing is blocking you right now. Read what’s new on his phone, then go back over the older phones with what you know now.</p>')) + guideButton() });
      return;
    }
    var html = res.shown.map(function (x, i) { return '<div class="hintstep"><span>' + (i + 1) + '</span><p>' + esc(x) + '</p></div>'; }).join('') +
      (res.shown.length < res.total ? '<button class="bigbtn sec" data-a="hintMore" style="margin:14px 0 4px">Show a bigger nudge</button>' : '<p class="hintp" style="opacity:.7">That’s the whole answer.</p>' + guideButton());
    ui.sheet({ title: 'Stuck?', html: html });
  }
  NS.showHint = showHint;

  /* ---------- offer help after a long stall (12 Dec) ----------
     Counts only active play (page visible, input in the last 90 s). Progress is measured on what
     the player needs, not on browsing: leads, interviews, phase, and how many items the guide
     still lists. After "Not now" the next offer waits twice as long. Off in Settings → Investigation. */
  var STALL = function () { return Number(window.NS_STUCK_OFFER_SECS) || 600; };
  var TICK = function () { return Number(window.NS_STUCK_TICK_SECS) || 15; };
  var lastInput = Date.now();
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (e) { window.addEventListener(e, function () { lastInput = Date.now(); }, { passive: true, capture: true }); });
  function offerTarget() {
    if (NS.S.pending && NS.S.pending.length) return null;          // something is already on its way
    var o = objective(); if (o) return { guide: true, sig: o.kind + ':' + (o.rec ? o.rec.id : o.ptr.key || o.ptr.id) + ':' + guideChecks(o).length };
    var h = NS.currentHint(); return h ? { hint: h, sig: 'hint:' + h.id } : null;
  }
  function stallSignature(t) {
    return [Object.keys(NS.S.reqDone || {}).length, Object.keys(NS.S.ivFiledAt || {}).length, NS.S.savedOrder.length > 0 ? 1 : 0,
      Object.keys(NS.S.flags).filter(function (f) { return f.indexOf('phase:') === 0; }).length, t ? t.sig : 'none'].join('|');
  }
  function offerHelp(t) {
    var st = NS.S.stall;
    ui.dialog({ title: copy('Need a hand?', 'Un coup de main ?'),
      text: copy('The case hasn’t moved for a while. Want a clue, or the solution? (You can turn these offers off in Settings → Investigation.)', 'L’enquête n’avance plus depuis un moment. Tu veux un indice, ou directement la solution ? (Tu peux désactiver ces propositions dans Réglages → Enquête.)'),
      buttons: [
        { label: copy('Where should I look?', 'Où regarder ?'), pri: true, fn: function () { setTimeout(function () { if (t.guide) showGuide(false); else showHint(false); }, 280); } },
        { label: copy('Show the solution', 'Voir la solution'), fn: function () { if (t.hint) NS.S.hintStep[t.hint.id] = (t.hint.steps || []).length; NS.flag('guide:answer'); setTimeout(function () { if (t.guide) showGuide(true); else showHint(false); }, 280); } },
        { label: copy('Not now', 'Pas maintenant'), fn: function () { st.snoozes = (st.snoozes || 0) + 1; NS.save(); } }
      ] });
  }
  function stallTick() {
    var S = NS.S; if (!S || !S.introDone || S.ending || NS.preview.all || NS.preview.studio || !NS.D) return;
    if (S.settings.noStuckOffer || document.hidden || Date.now() - lastInput > 90000) return;
    var t = offerTarget(), sig = stallSignature(t), st = S.stall || (S.stall = { sig: sig, secs: 0, snoozes: 0 });
    if (st.sig !== sig) { st.sig = sig; st.secs = 0; st.snoozes = 0; NS.save(); return; }
    st.secs += TICK();
    if (!t || st.secs < STALL() * (1 + (st.snoozes || 0))) return;
    var layer = document.getElementById('layer');
    if (layer && layer.querySelector('.on')) return;                // never on top of another sheet or dialog
    st.secs = 0; NS.save(); offerHelp(t);
  }
  NS.stallTick = stallTick;
  setTimeout(function loop() { try { stallTick(); } catch (e) { } setTimeout(loop, TICK() * 1000); }, TICK() * 1000);
  ui.actions.hintMore = function () { ui.closeLayer(); setTimeout(function () { showHint(true); }, 280); };
})();

