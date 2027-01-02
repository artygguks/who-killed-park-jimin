/* interact.js — follow-up interviews and the evidence board, inside the Evidence app.
   Both read their content from the "interviews" and "board" tables, so they can be edited in the studio. */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, h = NS.h, ui = NS.ui, $$ = NS.$$;
  var view = NS.view, big = NS.big;
  var E = NS.apps.evidence;
  function st() {
    NS.S.iv = NS.S.iv || {};
    NS.S.board = NS.S.board || {}; NS.S.board.links = NS.S.board.links || {}; NS.S.board.slots = NS.S.board.slots || {}; NS.S.board.people = NS.S.board.people || {}; NS.S.board.hypotheses = NS.S.board.hypotheses || {};
    return NS.S;
  }
  function thumb(info) { return NS.evidenceThumb(info); }
  function savedKeys() { return NS.S.savedOrder.slice().reverse().filter(function (k) { return NS.evidenceInfo(k); }); }
  function pickRows(act, extra, interviewId) {
    var keys = savedKeys();
    if(interviewId)keys=keys.filter(k=>NS.evidenceStatus(k,undefined,interviewId)!=='used').sort((a,b)=>['green','orange','red','used'].indexOf(NS.evidenceStatus(a,undefined,interviewId))-['green','orange','red','used'].indexOf(NS.evidenceStatus(b,undefined,interviewId)));
    if (!keys.length) return NS.h.empty('Nothing saved yet', 'Long-press anything on any phone to save it, then come back.');
    return '<div class="searchf">' + NS.ic.search + '<input placeholder="Search saved evidence" data-ifilter="1"></div><div class="grp evi ipick">' + keys.map(function (k) {
      var info = NS.itemInfo(k), dv = info.dev && NS.dev(info.dev);
      var src = [dv && dv.label, ui.appName(info.app), info.t ? NS.fullDate(info.t) : ''].filter(Boolean).join(' · ');
      return '<button class="item" data-a="' + act + '" data-k="' + esc(k) + '"' + (extra || '') + '>' + thumb(info) + '<span class="ib"><b>' + esc(info.title || '') + '</b><p>' + esc(info.text || '') + '</p><small>' + esc(src) + '</small>' + (interviewId?NS.evidenceBadge(k,undefined,interviewId):'') + '</span></button>';
    }).join('') + '</div>';
  }
  function bindFilter(sheet) {
    var f = sheet && sheet.querySelector('[data-ifilter]'); if (!f) return;
    f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.ipick .item', sheet).forEach(function (row) { row.style.display = !q || NS.norm(row.textContent).indexOf(q) >= 0 ? '' : 'none'; }); });
  }

  /* =================== follow-up interviews =================== */
  function available(iv) { return !!iv && ((NS.canEdit && NS.preview && NS.preview.all) || NS.has('iv:'+iv.id) || NS.okReal(iv.req)); }
  function ivList() { return NS.list('interviews', available).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function ivState(id) {
    st();
    var s = NS.S.iv[id];
    if (!s) s = NS.S.iv[id] = { s: -1, asked: {}, log: [], tries: 0, help: 0, pressed: {}, broke: {}, skipped: {}, done: false };
    if (!s.stance) s.stance = { trust: 0, strain: s.confrontation && s.confrontation.friction ? 2 : 0 };
    if (!s.addenda) s.addenda = {};
    return s;
  }
  function changeStance(s, effect) {
    ['trust', 'strain'].forEach(function (key) {
      s.stance[key] = Math.max(-3, Math.min(3, s.stance[key] + Number(effect && effect[key] || 0)));
    });
  }
  function advance(iv, s) {
    s.s++;
    while (iv.steps[s.s] && iv.steps[s.s].type === 'press' && (s.broke[iv.steps[s.s].id] || !topicOpen(s, iv.steps[s.s]))) s.s++;
    enter(iv, s);
  }
  function availableAddenda(iv, s) {
    return (iv.addenda || []).filter(function (a) { return !s.addenda[a.id] && NS.addendumReady(iv, a); });
  }
  function control(action, iv, text, value, primary) {
    return '<button class="chip ' + (primary ? 'primary' : 'glass') + '" data-a="' + action + '" data-id="' + esc(iv.id) +
      '"' + (value == null ? '' : ' data-i="' + esc(String(value)) + '"') + '>' + esc(text) + '</button>';
  }
  // A topic can depend on another (`needs`): nobody is asked about the wording of a post he still denies publishing.
  function topicOpen(s, step) { return !step.needs || !!s.broke[step.needs]; }
  /* Conditional lines and replies, so that what is said fits how the reader got here:
     ev / noEv: the exhibit on the table is (not) one of these keys; unpressed: the follow-up question was not already asked;
     after / before: that supplement has (not) been discussed. No condition means always. */
  function fits(s, row, step) {
    var ev = s.confrontation && s.confrontation.evidence;
    return !(row.ev && row.ev.indexOf(ev) < 0) && !(row.noEv && row.noEv.indexOf(ev) >= 0) &&
      !(row.unpressed && step && s.pressed[step.id]) &&
      !(row.after && !s.addenda[row.after]) && !(row.before && s.addenda[row.before]);
  }
  function fitting(s, lines, step) { return (lines || []).filter(function (l) { return fits(s, l, step); }); }
  function presses(iv) { return (iv.steps || []).filter(function (x) { return x.type === 'press'; }); }
  // Carry the stable reference, not the displayed translation, through the queue and saves.
  function localizedLine(row,key) {
    var ref=NS.catalog?.key(row,key);
    return ref?{x:row[key],localeKey:ref}:{x:row[key]};
  }
  function push(s, lines) {
    if(NS.catalog&&lines)lines=lines.map(l=>NS.catalog.key(l,'x')?Object.assign({},l,localizedLine(l,'x')):l);
    if (NS.ivQueue) NS.ivQueue(s, lines);
    else (lines || []).forEach(function (l) { s.log.push(Object.assign({}, l)); });
  }
  function enter(iv, s, reopened) {
    var step = (iv.steps || [])[s.s];
    s.tries = 0; s.help = 0; s.confrontation = null;
    if (!step) { finish(iv, s); return; }
    if (step.type === 'press') {
      // Reopening a topic continues it. The first exchange stays in the transcript and is not replayed.
      if (reopened && step.revisit && step.again) push(s, [{ w: 'me', ...localizedLine(step,'revisit') }].concat(step.again));
      else push(s, step.claim);
    }
  }
  function finish(iv, s) {
    if (s.done) return;
    s.done = true;
    var all = presses(iv).every(function (p) { return s.broke[p.id]; });
    if (all) {
      push(s, iv.outro);
      if (NS.ivFlag) NS.ivFlag(s, 'iv:' + iv.id); else NS.flag('iv:' + iv.id);
      if (iv.doc) push(s, [{ w: 'sys', x: 'Statement added to Case Files.' }]);
      ui.sound && ui.sound('unlock');
    } else push(s, [{ w: 'sys', x: 'Session closed. You can reopen an outstanding question from this transcript.' }]);
  }
  function start(iv) {
    var s = ivState(iv.id);
    if (s.s < 0) { push(s, iv.intro); s.s = 0; enter(iv, s); NS.save(); }
    return s;
  }
  function interviewsView() {
    var list = ivList();
    var html = h.nav({ back: 'Evidence', title: 'Interviews' }) + '<div class="scroll evi">' + big('Follow-up interviews', 'Return to a statement, ask about a detail or bring in a saved exhibit.') +
      '<div class="grp">' + (list.length ? list.map(function (iv) {
        var s = NS.S.iv && NS.S.iv[iv.id], won = NS.has('iv:' + iv.id);
        var stat = won ? 'Statement in Case Files' : s && (s.paused || s.done) ? 'Open questions' : s && s.s >= 0 ? 'In progress' : 'New';
        return '<button class="row ivrow" data-a="ivOpen" data-id="' + esc(iv.id) + '">' + '<span class="iv-file-icon">' + NS.ic.doc + '</span><span class="rb"><span class="rt">' + esc(iv.title) + '</span><span class="rs">' + esc(iv.sub || '') + '</span></span><span class="ivst' + (won ? ' won' : stat === 'New' ? ' new' : '') + '">' + (won ? NS.ic.check : '') + esc(stat) + '</span></button>';
      }).join('') : NS.h.empty('No follow-ups yet', 'Review the recordings on Seokjin’s work phone, collect evidence and complete the available leads. Follow-up interviews will appear here when you have enough information.')) + '</div>' +
      '<button class="bigbtn sec" data-a="reviewCaseRecordings">' + NS.ic.wave + ' Open Voice Memos</button></div>';
    return view(html, { grouped: true, cls: 'evi' });
  }
  function transcriptSpeaker(w) {
    return w === 'me' ? 'KIM SEOKJIN' : (NS.char(w).name || w).toUpperCase();
  }
  function transcriptLine(l) {
    if(l.pointerSource)l={...l,x:'💡 '+NS.tr('Pointer')+': '+NS.tr(l.pointerSource)};
    if (l.w === 'sys') return '<div class="iv-note"><small>' + esc(NS.tr('Case note')) + '</small><p>' + esc(l.localeKey&&NS.catalog?NS.catalog.read(l.localeKey,l.x):NS.tr(l.x)) + '</p></div>';
    if (l.w === 'ev') {
      var info = NS.itemInfo(l.k) || { title: l.x || 'Evidence' };
      return '<button class="iv-exhibit" data-a="evOpen" data-k="' + esc(l.k) + '">' + NS.ic.doc + '<span><small>Evidence presented</small><b>' + esc(info.title || '') + '</b></span></button>';
    }
    return '<div class="iv-line ' + (officer(l.w) ? 'iv-officer' : 'iv-witness') + '"><span class="iv-speaker" data-verbatim>' + esc(transcriptSpeaker(l.w)) + '</span><p class="iv-text">' + esc(l.localeKey&&NS.catalog?NS.catalog.read(l.localeKey,l.x):NS.tr(l.x)) + '</p></div>';
  }
  function officer(w) { return w === 'me' || w === 'namjoon'; }
  NS.ivOfficer = officer;
  NS.ivTranscriptSpeaker = transcriptSpeaker;
  function interviewView(r) {
    var iv = NS.rec('interviews', r.id);
    if (!available(iv)) return view(h.nav({ back: '' }) + NS.h.empty('Interview unavailable'));
    var s = start(iv), step = (iv.steps || [])[s.s];
    var chips = '';
    if (s.paused) {
      chips = control('ivResume', iv, iv.resumeLabel || 'Ready to talk again?', null, true);
    } else if (s.done) {
      if (NS.has('iv:' + iv.id) && iv.doc) chips += '<button class="chip primary" data-a="ivDoc" data-id="' + esc(iv.doc) + '">Read the statement</button>';
      iv.steps.forEach(function (topic, i) {
        if (topic.type === 'press' && !s.broke[topic.id] && topicOpen(s, topic)) chips += control('ivRevisit', iv, topic.revisit || topic.claim[0].x, i, true);
      });
      availableAddenda(iv, s).forEach(function (a) { chips += control('ivAddendum', iv, NS.catalog?NS.field(a,'q'):a.q, a.id); });
      chips += control('ivReset', iv, 'Start over');
    } else if (step && step.type === 'ask') {
      var asked = 0;
      (step.qs || []).forEach(function (q, i) {
        if (s.asked[s.s + ':' + i]) asked++;
        // Seokjin only asks about what he has actually come across.
        else if (!q.req || NS.okReal(q.req)) chips += control('ivAsk', iv, NS.catalog?NS.field(q,'q'):q.q, i);
      });
      if (asked >= (step.min || 1)) chips += control('ivNext', iv, 'Move on ›', null, true);
    } else if (step && step.type === 'press') {
      var phase = s.confrontation, challenge = step.challenge;
      if (phase && phase.id === step.id && challenge) {
        chips = '<div class="chiphead">' + esc(NS.tr('Choose your response')) + '</div>';
        (challenge.rounds[phase.round] || []).forEach(function (opt, i) {
          if (phase.used.indexOf(i) < 0 && fits(s, opt, step)) chips += control('ivApproach', iv, NS.catalog?NS.field(opt,'label'):opt.label, i);
        });
      } else {
        chips = control('ivPresent', iv, 'Present evidence', null, true);
        if (!s.pressed[step.id] && step.press && step.press.length) chips += control('ivPress', iv, step.press[0].x);
      }
      chips += control('ivSkip', iv, step.defer || 'We can leave that open.');
    }
    if (!s.done && !s.paused) chips += control('ivPause', iv, 'Let’s take a break.');
    var busy = !!(NS.ivBusy && NS.ivBusy(s));
    if (busy) chips = control('ivReadNow', iv, 'Show this passage');
    var subject = NS.char(iv.who).name || iv.title;
    var status = busy ? 'Transcribing…' : s.paused ? 'Recording paused' : s.done ? 'Interview ended' : 'Awaiting your next question';
    var html = h.nav({ back: 'Interviews', title: 'Transcript', always: true, right: '' }) +
      '<div class="iv-meta"><div class="iv-kicker"><span>METROPOLITAN POLICE</span><span data-verbatim>' + esc((NS.field?NS.field(NS.M,'caseNo'):NS.tr(NS.M.caseNo || '')) || '') + '</span></div>' +
      '<div class="iv-subject">' + h.portrait(iv.who, 58) + '<div><h2 data-verbatim>' + esc(subject) + '</h2><p>' + esc(iv.sub || '') + '</p></div></div><div class="iv-metadata"><span>Follow-up interview</span><span>Interviewers: Det. Kim Seokjin, Det. Kim Namjoon</span></div></div>' +
      '<div class="scroll iv-scroll"><div class="ivtranscript"><div class="iv-paper-head"><span>INTERVIEW TRANSCRIPT</span><span>Q / A</span></div>' +
      s.log.map(transcriptLine).join('') + (NS.ivPacingMarkup ? NS.ivPacingMarkup(s, iv) : '') + '</div></div>' +
      '<div class="iv-actions"><div class="iv-status"><span class="iv-status-dot' + ((!s.done && !s.paused) || busy ? ' live' : '') + '"></span>' + ((!s.done && !s.paused) || busy ? '<b class="iv-rec" data-verbatim>REC</b>' : '') + '<span>' + esc(status) + '</span></div>' +
      (chips ? '<div class="iv-choices">' + chips + '</div>' : '') + '</div>';
    return view(html, { bottom: true, cls: 'ivv' });
  }
  function rerenderBottom() { NS.save(); ui.rerender(); setTimeout(function () { var sc = document.querySelector('#os .appwin.on .view .scroll'); if (sc) sc.scrollTop = sc.scrollHeight; }, 30); }
  function ivAct(fn) { return function (el) { var iv = NS.rec('interviews', el.dataset.id); if (!available(iv)) return; var s = ivState(iv.id); if ((NS.ivBusy && NS.ivBusy(s)) || (s.paused && fn !== resumeSession)) return; fn(iv, s, el); rerenderBottom(); }; }
  E.act.ivOpen = function (el) { ui.push({ v: 'interview', id: el.dataset.id }); };
  E.act.ivDoc = function (el) { ui.push({ v: 'doc', id: el.dataset.id }); };
  E.act.ivAsk = ivAct(function (iv, s, el) {
    var step = iv.steps[s.s], q = step && (step.qs || [])[+el.dataset.i]; if (s.done || !q || step.type!=='ask' || s.asked[s.s + ':' + el.dataset.i] || (q.req && !NS.okReal(q.req))) return;
    s.asked[s.s + ':' + el.dataset.i] = 1;
    push(s, [{ w: 'me', ...localizedLine(q,'q') }]); push(s, q.a);
  });
  E.act.ivNext = ivAct(function (iv, s) { var step=iv.steps[s.s]; if(s.done || !step || step.type!=='ask' || (step.qs||[]).filter(function(q,i){return s.asked[s.s+':'+i];}).length<(step.min||1))return; s.s++; enter(iv, s); });
  E.act.ivPress = ivAct(function (iv, s) { var step = iv.steps[s.s]; if (!step || step.type !== 'press' || s.done || s.confrontation || s.pressed[step.id]) return; s.pressed[step.id] = 1; push(s, step.press); });
  function resolveChallenge(iv, s, step) {
    s.broke[step.id] = 1; push(s, step.ok);
    ui.sound && ui.sound('unlock');
    delete s.skipped[step.id];
    advance(iv, s);
  }
  E.act.ivApproach = ivAct(function (iv, s, el) {
    var step = iv.steps[s.s], phase = s.confrontation;
    if (s.done || !step || step.type !== 'press' || !phase || phase.id !== step.id || !step.challenge) return;
    var i = Number(el.dataset.i), opt = (step.challenge.rounds[phase.round] || [])[i];
    if (!opt || phase.used.indexOf(i) >= 0 || !fits(s, opt, step)) return;
    var refusal = (opt.minTrust != null && s.stance.trust < opt.minTrust) ||
      (opt.maxStrain != null && s.stance.strain > opt.maxStrain);
    var spoken = opt.silent ? { w: 'sys', ...localizedLine(opt,'label'), beat: 'silence' } : { w: 'me', ...localizedLine(opt,'label') };
    push(s, [spoken]);
    if (refusal) {
      phase.used.push(i);
      push(s, opt.refusal || step.challenge.repair);
      if (opt.breakOnRefusal) pauseSession(iv, s, false);
      return;
    }
    changeStance(s, opt.effect);
    push(s, opt.lines);
    if (phase.round === 0) { phase.round = 1; phase.used = []; return; }
    phase.used.push(i);
    if (opt.pause) { pauseSession(iv, s, false); return; }
    if (opt.resolve) resolveChallenge(iv, s, step);
  });
  function pauseSession(iv, s, chosen) {
    if (s.paused || s.done) return;
    s.paused = true;
    if (chosen) push(s, [{ w: 'me', x: 'Let’s take a break.' }]);
    push(s, [{ w: 'sys', x: iv.pauseNote || 'Recording paused.', beat: 'silence' }]);
  }
  function resumeSession(iv, s) {
    if (!s.paused) return;
    s.paused = false;
    s.stance.strain = 0;
    // A break calms things down, so a refused question may be tried again. What was already said stays said.
    var open = iv.steps[s.s], phase = s.confrontation;
    if (phase && open && open.challenge) phase.used = phase.used.filter(function (i) { var o = (open.challenge.rounds[phase.round] || [])[i]; return o && !o.resolve; });
    push(s, [{ w: 'me', x: iv.resumeLabel || 'Ready to talk again?' }]);
    push(s, !s.resumed && iv.resume || [{ w: 'sys', x: 'Recording resumed.' }]);
    s.resumed = true;
  }
  E.act.ivPause = ivAct(function (iv, s) { pauseSession(iv, s, true); });
  E.act.ivResume = ivAct(resumeSession);
  E.act.ivReadNow = function (el) {
    var iv = NS.rec('interviews', el.dataset.id);
    if (!available(iv) || !NS.ivReadNow) return;
    NS.ivReadNow(ivState(iv.id)); rerenderBottom();
  };
  E.act.ivRevisit = ivAct(function (iv, s, el) {
    var index = Number(el.dataset.i), topic = iv.steps[index];
    if (!s.done || !topic || topic.type !== 'press' || s.broke[topic.id] || !topicOpen(s, topic)) return;
    s.done = false; s.s = index; s.stance.strain = 0;
    push(s, [{ w: 'sys', x: 'Supplementary session opened.' }]); enter(iv, s, true);
  });
  E.act.ivAddendum = ivAct(function (iv, s, el) {
    var a = availableAddenda(iv, s).find(function (x) { return x.id === el.dataset.i; });
    if (!s.done || !a) return;
    s.addenda[a.id] = true;
    push(s, [{ w: 'sys', x: 'Supplementary session opened.' }]);
    a.sources.forEach(function (group) { var k = group.find(function (key) { return NS.S.savedOrder.indexOf(key) >= 0; }); NS.markEvidenceUsed(k, 'iv:' + iv.id + ':' + a.id); push(s, [{ w: 'ev', k: k }]); });
    push(s, [{ w: 'me', ...localizedLine(a,'q') }]); push(s, fitting(s, a.lines));
    push(s, [{ w: 'sys', x: 'End of supplement.' }]);
  });
  E.act.ivSkip = ivAct(function (iv, s) {
    var step = iv.steps[s.s];
    if (s.done || !step || step.type !== 'press') return;
    s.skipped[step.id] = 1;
    push(s, [{ w: 'me', x: step.defer || 'We can leave that open.' }]);
    push(s, step.skip);
    advance(iv, s);
  });
  E.act.ivReset = function (el) {
    var iv = NS.rec('interviews', el.dataset.id); if (!iv) return;
    ui.dialog({ title: 'Start over', text: iv.title, buttons: [{ label: 'Cancel' }, { label: 'Start over', pri: true, fn: function () { delete NS.S.iv[iv.id]; rerenderBottom(); } }] });
  };
  E.act.ivPresent = function (el) {
    var id = el.dataset.id;
    var sh = ui.sheet({ title: 'Pick what to show him', html: pickRows('ivShow', ' data-id="' + esc(id) + '"',id) });
    bindFilter(sh);
  };
  ui.actions.ivShow = function (el) {
    var iv = NS.rec('interviews', el.dataset.id); if (!available(iv)) return;
    var s = ivState(iv.id), step = iv.steps[s.s], k = el.dataset.k;
    ui.closeLayer();
    if (s.paused || s.done || (NS.ivBusy && NS.ivBusy(s)) || !step || step.type !== 'press' || s.confrontation) return;
    var info = NS.itemInfo(k);
    if (!info || NS.S.savedOrder.indexOf(k) < 0) return;
    if (info?.optional) { ui.toast(NS.optionalEvidenceResponse(info)); return; }
    push(s, [{ w: 'ev', k: k }]);
    if ((step.accept || []).indexOf(k) >= 0) {
      NS.markEvidenceUsed(k,'iv:'+iv.id+':'+step.id);
      if (step.challenge && step.challenge.rounds && step.challenge.rounds.length === 2) {
        s.confrontation = {id:step.id, round:0, used:[], evidence:k};
        push(s, fitting(s, step.challenge.denial, step));
      } else resolveChallenge(iv, s, step);
    } else {
      s.tries++;
      if (step.challenge && step.challenge.wrong && (s.tries % 2 || !step.bad)) push(s, step.challenge.wrong);
      else push(s, [{ w: 'sys', x: step.bad || 'That doesn\'t prove anything.' }]);
      var helps = step.help || [];
      if (s.tries >= 2 && s.help < helps.length && s.help < s.tries - 1) { push(s, [{ w: 'sys', x: '💡 ' + NS.tr('Pointer') + ': ' + NS.tr(helps[s.help]), ...(NS.catalog?{pointerSource:helps[s.help]}:{}) }]); s.help++; }
      ui.sound && ui.sound('err');
    }
    rerenderBottom();
  };

  /* =================== evidence board =================== */
  function bt(en, fr, es) { return NS.copy?NS.copy(en,fr,es):NS.language() === 'fr' ? fr : en; }
  function automaticPins() { return NS.list('board', function (b) { return b.type === 'pin' && NS.okReal(b.req); }); }
  function knownPeople() {
    var seen = new Set(automaticPins().map(p=>p.char));
    NS.list('characters', c=>c.known && NS.okReal(c.known)).forEach(c=>seen.add(c.id));
    savedKeys().forEach(k=>{
      var i=NS.itemInfo(k), c=i && i.msg && i.msg.f;
      if(c && c!=='sys' && NS.rec('characters',c)) seen.add(c);
      if(i && i.dev && NS.dev(i.dev).owner && NS.rec('characters',NS.dev(i.dev).owner)) seen.add(NS.dev(i.dev).owner);
    });
    return NS.list('characters',c=>seen.has(c.id));
  }
  // #138 briefly kept a second set of pins. Share discoverable people with
  // the People directory, leaving board-only witnesses on the board.
  NS.syncBoardPeople=function(){
    const S=NS.S;
    if(!S?.board?.people)return;
    for(const id of Object.keys(S.board.people)){
      const person=NS.rec('characters',id);
      if(id==='jimin'||!person?.known||!NS.okReal(person.known))continue;
      S.poiAdded[id]=S.poiAdded[id]||Date.now();
      delete S.board.people[id];
    }
  };
  function pins() {
    st();
    if(NS.ensureManualPins) NS.ensureManualPins();
    else NS.syncBoardPeople();
    var auto=automaticPins(), all=auto.filter(p=>p.char==='jimin'), known=new Set(knownPeople().map(c=>c.id));
    var chosen=new Set(Object.keys(NS.S.board.people).concat(Object.keys(NS.S.poiAdded||{})));
    // Old Writer saves did not have manual pin state. Preserve participants of established links.
    if(!NS.S.board.manualV2){
      Object.keys(NS.S.board.links).forEach(id=>{var l=NS.rec('board',id);if(l)[l.a,l.b].forEach(c=>{if(c&&known.has(c)&&c!=='jimin')NS.S.board.people[c]=true;});});
      Object.keys(NS.S.board.people).forEach(c=>chosen.add(c));
      NS.S.board.manualV2=true; NS.syncBoardPeople(); NS.save();
    }
    chosen.forEach(c=>{
      if(known.has(c) && !all.some(p=>p.char===c)) all.push({char:c,manual:true});
    });
    if(all.length>1){
      var rows=Math.ceil(all.length/3);
      all=all.map((p,i)=>Object.assign({},p,{x:all.length===2?[32,68][i]:[18,50,82][i%3],y:(Math.floor(i/3)+.5)*100/rows}));
    }
    return all;
  }
  function pinOf(ch) { return pins().find(p=>p.char===ch); }
  function links() {
    var auto=new Set(automaticPins().map(p=>p.char)), placed=new Set(pins().map(p=>p.char));
    return NS.list('board', b=>b.type==='link' && NS.okReal(b.req) && auto.has(b.a) && auto.has(b.b) && placed.has(b.a) && placed.has(b.b));
  }
  function pairKey(a,b){return [a,b].sort().join('|');}
  function pairLinks(a,b){return links().filter(l=>pairKey(l.a,l.b)===pairKey(a,b));}
  function evidenceSource(i) {
    const dv=i.dev && NS.dev(i.dev);
    return NS.tr([ui.appName(i.app),dv&&dv.label,i.t && NS.fullDate(i.t),i.t && NS.hm(i.t,true)].filter(Boolean).join(' · '));
  }
  function evidenceExcerpt(i){return NS.tr(i.text || i.sub || bt('Open exhibit to inspect','Ouvrir la pièce pour la consulter'));}
  var boardMode='people';
  var boardJustDragged=false;
  function slots() { return NS.list('board', function (b) { return b.type === 'slot' && NS.okReal(b.req); }).sort(function (a, b) { return String(a.t).replace(/[^\d:]/g, '').localeCompare(String(b.t).replace(/[^\d:]/g, '')) || a.id.localeCompare(b.id); }); }
  var boardSel = null;
  /* Pinch, ctrl+wheel or the floating buttons zoom the people canvas; one finger pans once zoomed.
     A short tap still selects a person. The zoom survives re-renders within the session. */
  var boardZoom = { s: 1, x: 0, y: 0 };
  function bindBoardZoom(v) {
    var cork = v.querySelector('.cork'), pan = cork && cork.querySelector('.cork-pan'); if (!pan) return;
    const z=boardZoom, pts=new Map(), scroller=cork.closest('.scroll');
    let start, moved=false;
    const limit=scale=>Math.max(1,Math.min(3,scale));
    function local(x,y) {
      const r=cork.getBoundingClientRect();
      return {x:(x-r.left)*cork.clientWidth/r.width,y:(y-r.top)*cork.clientHeight/r.height};
    }
    function apply(anim) {
      z.x=Math.min(0, Math.max(pan.clientWidth*(1-z.s),z.x));
      z.y=Math.min(0, Math.max(pan.clientHeight*(1-z.s),z.y));
      pan.style.transition=anim?'transform .26s var(--spring)':'none';
      pan.style.transform='translate('+z.x+'px,'+z.y+'px) scale('+z.s+')';
      cork.classList.toggle('zoomed',z.s>1.01);
      cork.parentElement.querySelector('[data-zoom=out]').disabled=z.s<=1;
      cork.parentElement.querySelector('[data-zoom=in]').disabled=z.s>=3;
    }
    function zoomAt(scale,cx,cy,anim) {
      const p=local(cx,cy), k=limit(scale)/z.s;
      z.x=p.x-(p.x-z.x)*k; z.y=p.y-(p.y-z.y)*k; z.s=limit(scale); apply(anim);
    }
    function resetPointers(){
      start={...z,points:[...pts.values()]};
    }
    cork.addEventListener('pointerdown',function(e){
      if(e.button!==0)return;
      if(!pts.size)moved=false;
      if(e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId);
      pts.set(e.pointerId,local(e.clientX,e.clientY));resetPointers();
    });
    function distance(a){return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
    function mid(a,axis){return (a[0][axis]+a[1][axis])/2;}
    cork.addEventListener('pointermove',function(e){
      if(!pts.has(e.pointerId))return;
      const p=local(e.clientX,e.clientY);
      pts.set(e.pointerId,p);
      const a=[...pts.values()],b=start.points;
      if(a.length>=2){
        z.s=limit(start.s*distance(a)/(distance(b)||1));
        z.x=mid(a,'x')-(mid(b,'x')-start.x)*z.s/start.s;
        z.y=mid(a,'y')-(mid(b,'y')-start.y)*z.s/start.s;
        apply();
      }else{
        const dx=p.x-b[0].x,dy=p.y-b[0].y;
        if(!moved && Math.abs(dx)+Math.abs(dy)<6)return;
        if(z.s>1.01){z.x=start.x+dx;z.y=start.y+dy;apply();}
        else scroller.scrollTop-=dy; // cork moves with the page
      }
      moved=true;e.preventDefault();
    },{passive:false});
    function end(e){if(pts.delete(e.pointerId))resetPointers();}
    cork.addEventListener('pointerup',end);cork.addEventListener('pointercancel',end);
    cork.addEventListener('lostpointercapture',end);
    cork.addEventListener('click',function(e){
      if(moved && e.detail && e.target.closest('.pin')){e.stopPropagation();e.preventDefault();moved=false;}
    },true);
    cork.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); zoomAt(z.s * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); }, { passive: false });
    cork.parentElement.querySelector('.cork-zoom').addEventListener('click', function (e) {
      var b = e.target.closest('[data-zoom]'); if (!b) return; e.stopPropagation();
      var r = cork.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (b.dataset.zoom === 'fit') { z.s = 1; z.x = 0; z.y = 0; apply(true); } else zoomAt(z.s * (b.dataset.zoom === 'in' ? 1.4 : 1 / 1.4), cx, cy, true);
    });
    cork.addEventListener('dblclick', function (e) { if (e.target.closest('.pin,.cork-zoom')) return; if (z.s > 1.01) { z.s = 1; z.x = 0; z.y = 0; apply(true); } else zoomAt(2, e.clientX, e.clientY, true); });
    apply();
    if(window.ResizeObserver){
      const size=new ResizeObserver(()=>apply());
      size.observe(cork);
      const cleanup=v._cleanup;
      v._cleanup=()=>{size.disconnect();if(cleanup)cleanup();};
    }
  }
  function boardView() {
    st();
    var P = pins(), Ls = links(), Ss = slots(), made = NS.S.board.links, put = NS.S.board.slots;
    var nL = Ls.filter(function (l) { return made[l.id]; }).length, nS = Ss.filter(function (x) { return put[x.id]; }).length;
    var hypotheses=Object.entries(NS.S.board.hypotheses).filter(([id,t])=>pinOf(t.a)&&pinOf(t.b));
    if(boardSel && !pinOf(boardSel))boardSel=null;
    var strings = Ls.filter(function (l) { return made[l.id]; }).map(function (l) { var a = pinOf(l.a), b = pinOf(l.b); return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>'; }).join('');
    strings += hypotheses.map(([id,t])=>{var a=pinOf(t.a),b=pinOf(t.b);return '<line class="bd-hyp-line" x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'"/>';}).join('');
    var height=P.some(p=>p.manual)?' style="aspect-ratio:auto;height:'+Math.max(260,Math.ceil(P.length/3)*104)+'px"':'';
    var cork = '<div class="bd-canvas"><div class="cork"'+height+'><div class="cork-pan"><svg class="strings" viewBox="0 0 100 100" preserveAspectRatio="none">' + strings + '</svg>' + P.map(function (p, i) {
      return '<button class="pin' + (boardSel === p.char ? ' sel' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%;--tilt:' + ((i % 3) - 1) * 3 + 'deg" data-a="bdPin" data-c="' + esc(p.char) + '"><i class="tack"></i>' + h.portrait(p.char, 44) + '<span>' + esc(charShort(p.char)) + '</span></button>';
    }).join('') + '</div></div><div class="bd-tools">'+
      (boardSel ? '<button class="bd-person" data-a="go" data-v="person" data-id="'+esc(boardSel)+'">'+esc(charShort(boardSel))+NS.ic.chev+'</button>':'')+
      '<div class="cork-zoom glass"><button data-zoom="in" aria-label="Zoom in">+</button><button data-zoom="out" aria-label="Zoom out">−</button><button data-zoom="fit" aria-label="Fit">' + bt('Fit','Ajuster') + '</button></div></div></div>';
    var made2 = Ls.filter(function (l) { return made[l.id]; }).map(function (l) {
      var info = NS.itemInfo(made[l.id]);
      return '<div class="bdlink"><span class="bdpair">' + h.portrait(l.a, 24) + h.portrait(l.b, 24) + '</span><span class="rb"><b>' + esc(NS.char(l.a).name.split(' ').slice(1).join(' ') || NS.char(l.a).name) + ' — ' + esc(NS.char(l.b).name.split(' ').slice(1).join(' ') || NS.char(l.b).name) + '</b><span>' + esc(l.label) + '</span>' + (info ? '<small>' + esc(info.title) + '</small>' : '') + '</span></div>';
    }).join('');
    var line = Ss.map(function (x) {
      var k = put[x.id], info = k && NS.itemInfo(k);
      return '<button class="slot' + (k ? ' on' : '') + '" data-a="bdSlot" data-id="' + esc(x.id) + '" data-slot="' + esc(x.id) + '"><span class="st">' + esc(x.t) + '</span><span class="rb"><b>' + esc(k?x.label:bt('What happened at','Que s’est-il passé à')+' '+x.t+(NS.language()==='fr'?' ?':'?')) + '</b>' + (info ? '<small>' + NS.ic.check + ' ' + esc(info.title) + '</small>' : '<small class="drop">' + esc('Drag a saved item onto a time, or tap a time to choose.') + '</small>') + '</span></button>';
    }).join('');
    var theories=hypotheses.map(([id,t])=>{
      var i=t.k&&NS.evidenceInfo(t.k);
      return '<div class="bdlink bd-hyp"><span class="bdpair">'+h.portrait(t.a,24)+h.portrait(t.b,24)+'</span><span class="rb"><b>'+esc(charShort(t.a)+' — '+charShort(t.b))+'</b><span>'+esc(bt('Unverified hypothesis','Hypothèse non vérifiée'))+'</span>'+(i?'<small>'+esc(evidenceExcerpt(i))+'</small>':'')+'</span><button class="bd-remove" data-a="bdForget" data-id="'+esc(id)+'" aria-label="'+esc(bt('Remove hypothesis','Retirer l’hypothèse'))+'">×</button></div>';
    }).join('');
    var keys=savedKeys();
    var tray = keys.slice(0,24).map(function(k){
      const i=NS.evidenceInfo(k), time=i.t ? NS.hm(i.t,true) : '';
      const dv=i.dev && NS.dev(i.dev);
      return '<button class="tcard" data-a="bdPreview" data-k="'+esc(k)+'">'+
        '<small class="bd-source">'+(i.img ? thumb(i) : NS.appIconSvg(i.app))+
        '<span>'+esc(NS.tr(ui.appName(i.app)))+'</span><time>'+esc(time)+'</time></small>'+
        '<b>'+esc(NS.tr(i.title || ''))+'</b><span>'+esc(NS.excerpt(evidenceExcerpt(i),82))+'</span>'+
        '<small>'+esc(NS.tr([dv&&dv.label,i.t && NS.fullDate(i.t)].filter(Boolean).join(' · ')))+'</small></button>';
    }).join('');
    var library='<div class="bdhead"><b>'+esc(bt('Saved evidence','Preuves enregistrées'))+'</b><button class="bd-action" data-a="bdLibrary">'+esc(bt('Browse all','Tout afficher'))+' · '+keys.length+'</button></div><p class="bdtip">'+esc(bt('Tap a card to inspect it. Browse all to search every exhibit.','Touche une carte pour l’examiner. « Tout afficher » permet de chercher parmi toutes les pièces.'))+'</p>'+(tray?'<div class="tray">'+tray+'</div>':'<p class="bdtip">'+esc(bt('Save evidence from the phones to add it here.','Enregistre des preuves depuis les téléphones pour les ajouter ici.'))+'</p>');
    var tabs='<div class="bd-tabs" role="group" aria-label="'+esc(bt('Board sections','Sections du tableau'))+'">'+['people','timeline'].map(m=>'<button data-a="bdTab" data-mode="'+m+'" aria-pressed="'+(boardMode===m)+'" class="'+(boardMode===m?'active':'')+'">'+esc(m==='people'?bt('Connections','Connexions'):bt('Timeline','Chronologie'))+'</button>').join('')+'</div>';
    var people='<div class="bdhead"><b>'+esc(bt('People','Personnes'))+'</b><span>'+nL+' '+esc(bt('verified',nL===1?'lien vérifié':'liens vérifiés',nL===1?'vínculo verificado':'vínculos verificados'))+'</span></div><p class="bdtip">'+esc(boardSel?NS.char(boardSel).name+' · '+bt('Select a second person.','Choisis une deuxième personne.'):bt('Tap two portraits to connect them. Add anyone you have encountered.','Touche deux portraits pour les relier. Ajoute toute personne que tu as croisée.'))+'</p>'+cork+'<button class="bd-add" data-a="bdAdd">'+esc(bt('+ Add / manage people','+ Ajouter / gérer les personnes'))+'</button>'+(made2?'<div class="bdlinks">'+made2+'</div>':'')+(theories?'<div class="bdlinks">'+theories+'</div>':'')+library;
    var timeline=library+'<div class="bdhead"><b>'+esc(bt('The night of 10 February','La nuit du 10 février'))+'</b><span>'+nS+' / '+Ss.length+' '+esc(NS.tr('pinned'))+'</span></div><p class="bdtip">'+esc(bt('Tap a time to choose evidence, or tap a saved card and choose a time.','Touche une heure pour choisir une preuve, ou une carte pour choisir une heure.'))+'</p><div class="tline">'+line+'</div>';
    var html=h.nav({back:'Evidence',title:'Board'})+'<div class="scroll evi board bd-workspace">'+big('Evidence board',bt('Build your own theories and reconstruct the night.','Élabore tes hypothèses et reconstitue la nuit.'))+tabs+(boardMode==='people'?people:timeline)+'</div>';
    return view(html, { grouped: true, cls: 'evi bdv' });
  }
  function charShort(c) { var n = NS.char(c).name || c; return n.split(' ').slice(1).join(' ') || n; }
  function tryLink(a, b, k) {
    var l = pairLinks(a,b).find(x=>(x.accept||[]).includes(k));
    if (!pinOf(a)||!pinOf(b)||a===b||(k&&!savedKeys().includes(k))) return false;
    if (!l) {
      st().board.hypotheses[pairKey(a,b)]={a:a,b:b,k:k||null}; NS.save();
      ui.toast(bt('Hypothesis saved · unverified','Hypothèse enregistrée · non vérifiée')); return true;
    }
    delete st().board.hypotheses[pairKey(a,b)];
    st().board.links[l.id] = k; NS.flag('board:' + l.id); NS.save();
    ui.sound && ui.sound('unlock'); ui.toast(NS.tr('Connected') + ' · ' + NS.tr(l.label), NS.ic.check);
    return true;
  }
  function trySlot(id, k) {
    const options=slots(), selected=options.find(s=>s.id===id);
    if (!selected || !savedKeys().includes(k)) return false;
    // Two unlocked events can share a minute. Check the same evidence rules
    // for both, without disclosing either label or guessing between rows.
    const x=options.find(s=>s.t===selected.t && (s.accept || []).includes(k)) || selected;
    id=x.id;
    if ((x.accept || []).indexOf(k) < 0) { ui.sound && ui.sound('err'); ui.toast(bt('This exhibit does not establish that event. Check its time and context.','Cette pièce ne confirme pas cet événement. Vérifie l’heure et le contexte.')); return false; }
    st().board.slots[id] = k; NS.flag('board:' + id); NS.save();
    ui.sound && ui.sound('save'); ui.toast(NS.tr('Pinned') + ' · ' + x.t, NS.ic.check);
    return id;
  }
  E.act.bdPin = function (el) {
    var c = el.dataset.c;
    if (!boardSel || boardSel === c) { boardSel = boardSel === c ? null : c; ui.rerender(); return; }
    var a = boardSel; boardSel = null;
    ui.rerender();
    var attrs=' data-a2="'+esc(a)+'" data-b2="'+esc(c)+'"';
    var sh = ui.sheet({ title: charShort(a)+' — '+charShort(c), html:'<p class="bdtip">'+esc(bt('Choose supporting evidence, or record an unverified hypothesis.','Choisis une preuve à l’appui, ou note une hypothèse non vérifiée.'))+'</p><button class="bigbtn sec" data-a="bdLinkPick"'+attrs+'>'+esc(bt('Save as hypothesis without evidence','Enregistrer une hypothèse sans pièce'))+'</button>'+pickRows('bdLinkPick',attrs) });
    bindFilter(sh);
  };
  ui.actions.bdLinkPick = function (el) { ui.closeLayer(); tryLink(el.dataset.a2, el.dataset.b2, el.dataset.k); ui.rerender(); };
  E.act.bdTab=function(el){boardMode=el.dataset.mode==='timeline'?'timeline':'people';boardSel=null;ui.rerender();var sc=document.querySelector('.bd-workspace');if(sc)sc.scrollTop=0;};
  E.act.bdAdd=function(){
    var auto=new Set(['jimin']), present=new Set(pins().map(p=>p.char));
    var html='<p class="bdtip">'+esc(bt('People already encountered are available here. The victim stays on the board.','Les personnes déjà rencontrées sont disponibles ici. La victime reste sur le tableau.'))+'</p><div class="grp">'+knownPeople().map(c=>'<button class="row" data-a="bdPersonToggle" data-id="'+esc(c.id)+'"'+(auto.has(c.id)?' disabled':'')+'>'+h.portrait(c.id,36)+'<span class="rb"><span class="rt">'+esc(c.full||c.name)+'</span></span><span class="rv">'+esc(auto.has(c.id)?bt('Case pin','Fiche du dossier'):present.has(c.id)?bt('Remove','Retirer'):bt('Add','Ajouter'))+'</span></button>').join('')+'</div>';
    ui.sheet({title:bt('Manage people','Gérer les personnes'),html:html});
  };
  ui.actions.bdPersonToggle=function(el){
    var id=el.dataset.id;if(!knownPeople().some(c=>c.id===id)||id==='jimin')return;
    if(pinOf(id)){delete st().board.people[id];if(NS.S.poiAdded)delete NS.S.poiAdded[id];if(boardSel===id)boardSel=null;}
    else {st().board.people[id]=true;NS.syncBoardPeople();}
    NS.save();ui.closeLayer();ui.rerender();
  };
  E.act.bdForget=function(el){delete st().board.hypotheses[el.dataset.id];NS.save();ui.rerender();};
  function showEvidence(k){
    if(!savedKeys().includes(k))return;var i=NS.itemInfo(k);if(!i)return;
    var body=evidenceExcerpt(i);
    const media=i.img ? '<img alt="" src="'+esc(h.photoUrl(i.img))+'">' : thumb(i);
    var html='<div class="bd-preview">'+media+'<small>'+esc(evidenceSource(i))+'</small><p>'+esc(body)+'</p></div><button class="bigbtn sec" data-a="bdOpenOriginal" data-k="'+esc(k)+'">'+esc(bt('Open original exhibit','Ouvrir la pièce originale'))+'</button><button class="bigbtn sec" data-a="bdChooseTime" data-k="'+esc(k)+'">'+esc(bt('Place on timeline','Placer sur la chronologie'))+'</button>';
    html+='<button class="bigbtn sec" data-a="bdChooseFirst" data-k="'+esc(k)+'">'+esc(bt('Use for a connection','Utiliser pour une connexion'))+'</button>';
    ui.sheet({title:i.title||bt('Saved evidence','Pièce enregistrée'),html:html});
  }
  E.act.bdPreview=function(el){if(boardJustDragged)return;showEvidence(el.dataset.k);};
  E.act.bdLibrary=function(){var sh=ui.sheet({title:bt('Saved evidence','Preuves enregistrées'),html:pickRows('bdPreviewPick','')});bindFilter(sh);};
  ui.actions.bdPreviewPick=function(el){ui.closeLayer();showEvidence(el.dataset.k);};
  ui.actions.bdOpenOriginal=function(el){ui.closeLayer();NS.openItem(el.dataset.k);};
  function choosePerson(k,first){
    var available=pins().filter(p=>p.char!==first);
    var html='<div class="grp">'+available.map(p=>'<button class="row" data-a="'+(first?'bdConnectExhibit':'bdChooseSecond')+'" data-k="'+esc(k)+'" data-id="'+esc(p.char)+'" data-first="'+esc(first||'')+'">'+h.portrait(p.char,36)+'<span class="rb"><span class="rt">'+esc(NS.char(p.char).name)+'</span></span></button>').join('')+'</div>';
    if(!available.length || (!first&&available.length<2))html='<p class="bdtip">'+esc(bt('Add at least two people to the board first.','Ajoute d’abord au moins deux personnes au tableau.'))+'</p>';
    ui.sheet({title:first?bt('Choose the second person','Choisir la deuxième personne'):bt('Choose the first person','Choisir la première personne'),html:html});
  }
  ui.actions.bdChooseFirst=function(el){if(!NS.isSaved(el.dataset.k))return;ui.closeLayer();choosePerson(el.dataset.k,null);};
  ui.actions.bdChooseSecond=function(el){if(!NS.isSaved(el.dataset.k)||!pinOf(el.dataset.id))return;ui.closeLayer();choosePerson(el.dataset.k,el.dataset.id);};
  ui.actions.bdConnectExhibit=function(el){ui.closeLayer();if(tryLink(el.dataset.first,el.dataset.id,el.dataset.k)){boardMode='people';boardSel=null;}ui.rerender();};
  ui.actions.bdChooseTime=function(el){
    var k=el.dataset.k;if(!NS.isSaved(k))return;ui.closeLayer();
    const options=slots(), times=[...new Set(options.map(s=>s.t))];
    const rows=times.map(t=>{
      const group=options.filter(s=>s.t===t);
      const event=group.map(x=>NS.S.board.slots[x.id] ? NS.tr(x.label) : bt('Unverified event','Événement non vérifié'));
      return '<button class="row" data-a="bdPlaceTime" data-id="'+esc(group[0].id)+'" data-k="'+esc(k)+'">'+
        '<span class="rb"><span class="rt">'+esc(t)+'</span><span class="rs">'+esc([...new Set(event)].join(' · '))+'</span></span></button>';
    });
    ui.sheet({title:bt('Choose a time','Choisir une heure'),html:rows.length ? '<div class="grp bd-times">'+rows.join('')+'</div>' :
      '<p class="bdtip">'+esc(bt('No timeline events have been discovered yet.','Aucun événement de la chronologie n’a encore été découvert.'))+'</p>'});
  };
  function placeTime(id,k) {
    const pinned=trySlot(id,k);
    if (pinned) boardMode='timeline';
    ui.rerender();
    if (pinned) requestAnimationFrame(()=>{
      const slot=$$('.appwin.on .bdv [data-slot]').find(s=>s.dataset.slot===pinned);
      if (!slot) return;
      // Only scroll the timeline. Moving the outer frame would hide the phone header.
      const board=slot.closest('.board'), b=board.getBoundingClientRect(), r=slot.getBoundingClientRect();
      if (r.bottom>b.bottom || r.top<b.top+106) board.scrollTop+=r.top-b.top-120;
    });
  }
  ui.actions.bdPlaceTime=function(el){ui.closeLayer();placeTime(el.dataset.id,el.dataset.k);};
  E.act.bdSlot = function (el) {
    var x = NS.rec('board', el.dataset.id); if (!x) return;
    var sh = ui.sheet({ title: NS.tr('What happened at') + ' ' + x.t + '?', html: pickRows('bdSlotPick', ' data-sid="' + esc(x.id) + '"') });
    bindFilter(sh);
  };
  ui.actions.bdSlotPick = function (el) { ui.closeLayer(); placeTime(el.dataset.sid, el.dataset.k); };
  /* drag a saved item from the tray onto a time */
  function bindDrag(v) {
    var tray = v.querySelector('.tray'); if (!tray) return;
    var drag = null;
    tray.addEventListener('pointerdown', function (e) {
      var c = e.target.closest('.tcard'); if (!c) return;
      drag = { k: c.dataset.k, x: e.clientX, y: e.clientY, el: null, src: c };
    });
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    function cancel(){
      if(drag?.el)drag.el.remove();
      drag=null;
      $$('.slot.hover', v).forEach(s=>s.classList.remove('hover'));
    }
    window.addEventListener('pointercancel',cancel);
    function move(e) {
      if (!drag) return;
      if (!drag.el) {
        if (Math.abs(e.clientY - drag.y) < 12 && Math.abs(e.clientX - drag.x) < 24) return;
        if (Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y) * 1.4) { drag = null; return; } /* horizontal = scrolling the tray */
        if(boardMode!=='timeline'){drag=null;return;}
        drag.el = drag.src.cloneNode(true); drag.el.classList.add('ghost'); document.body.appendChild(drag.el);
      }
      e.preventDefault();
      drag.el.style.left = e.clientX + 'px'; drag.el.style.top = e.clientY + 'px';
      $$('.slot.hover', v).forEach(function (s) { s.classList.remove('hover'); });
      var t = document.elementFromPoint(e.clientX, e.clientY), s2 = t && t.closest('[data-slot]'); if (s2) s2.classList.add('hover');
    }
    function up(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.el) return;
      d.el.remove(); boardJustDragged=true; setTimeout(()=>{boardJustDragged=false;},350);
      var t = document.elementFromPoint(e.clientX, e.clientY), s2 = t && t.closest('[data-slot]');
      if (s2) { placeTime(s2.dataset.slot, d.k); }
      else $$('.slot.hover', v).forEach(function (s) { s.classList.remove('hover'); });
    }
    v._cleanup = function () { cancel(); window.removeEventListener('pointercancel',cancel); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }

  /* =================== wire into the Evidence app =================== */
  var baseRender = E.render, baseAfter = E.after;
  E.render = function (r, c) {
    if (r.v === 'interviews') return interviewsView();
    if (r.v === 'interview') return interviewView(r);
    if (r.v === 'board') return NS.okReal('phase:1') || (NS.canEdit && NS.preview.all) ? boardView() : baseRender({v:'root'},c);
    return baseRender(r, c);
  };
  E.after = function (v, r, c) {
    if (r.v === 'interview') { var sc = v.querySelector('.scroll'); if (sc) sc.scrollTop = sc.scrollHeight; return; }
    if (r.v === 'board') { bindDrag(v); if(boardMode==='people')bindBoardZoom(v); return; }
    if (r.v === 'interviews') return;
    return baseAfter(v, r, c);
  };
  /* extra notebook tiles, shown once they are available */
  NS.interactTiles = function () {
    var out = [];
    var ivs = ivList();
    var fresh = ivs.filter(function (iv) { return !(NS.S.iv && NS.S.iv[iv.id]); }).length;
    out.push(['interviews', 'Interviews', !ivs.length ? 'Not yet available' : fresh ? fresh + ' ' + NS.tr('New').toLowerCase() : 'Follow-up questions', NS.ic.comment, '#ff9f0a', fresh]);
    if (NS.okReal('phase:1')) out.push(['board', 'Board', 'Pins and strings', NS.ic.people, '#d4a373', 0]);
    return out;
  };
})();
