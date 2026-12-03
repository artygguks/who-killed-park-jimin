/* interact.js — follow-up interviews and the evidence board, inside the Evidence app.
   Both read their content from the "interviews" and "board" tables, so they can be edited in the studio. */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, h = NS.h, ui = NS.ui, $$ = NS.$$;
  var view = NS.view, big = NS.big;
  var E = NS.apps.evidence;
  function st() {
    NS.S.iv = NS.S.iv || {};
    NS.S.board = NS.S.board || {}; NS.S.board.links = NS.S.board.links || {}; NS.S.board.slots = NS.S.board.slots || {};
    return NS.S;
  }
  function thumb(info) {
    if (info && info.img) return '<span class="it" style="background-image:url(\'' + h.photoUrl(info.img) + '\')"></span>';
    return '<span class="it">' + NS.ic.doc + '</span>';
  }
  function savedKeys() { return NS.S.savedOrder.slice().reverse().filter(function (k) { return NS.itemInfo(k); }); }
  function pickRows(act, extra) {
    var keys = savedKeys();
    if (!keys.length) return NS.h.empty('Nothing saved yet', 'Long-press anything on any phone to save it, then come back.');
    return '<div class="searchf">' + NS.ic.search + '<input placeholder="Search saved evidence" data-ifilter="1"></div><div class="grp evi ipick">' + keys.map(function (k) {
      var info = NS.itemInfo(k), dv = info.dev && NS.dev(info.dev);
      var src = [dv && dv.label, ui.appName(info.app), info.t ? NS.fullDate(info.t) : ''].filter(Boolean).join(' · ');
      return '<button class="item" data-a="' + act + '" data-k="' + esc(k) + '"' + (extra || '') + '>' + thumb(info) + '<span class="ib"><b>' + esc(info.title || '') + '</b><p>' + esc(info.text || '') + '</p><small>' + esc(src) + '</small></span></button>';
    }).join('') + '</div>';
  }
  function bindFilter(sheet) {
    var f = sheet && sheet.querySelector('[data-ifilter]'); if (!f) return;
    f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.ipick .item', sheet).forEach(function (row) { row.style.display = !q || NS.norm(row.textContent).indexOf(q) >= 0 ? '' : 'none'; }); });
  }

  /* =================== follow-up interviews =================== */
  function ivList() { return NS.list('interviews', function (x) { return NS.okReal(x.req); }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function ivState(id) { st(); var s = NS.S.iv[id]; if (!s) s = NS.S.iv[id] = { s: -1, asked: {}, log: [], tries: 0, help: 0, pressed: {}, broke: {}, skipped: {}, done: false }; return s; }
  function presses(iv) { return (iv.steps || []).filter(function (x) { return x.type === 'press'; }); }
  function push(s, lines) { (lines || []).forEach(function (l) { s.log.push({ w: l.w, x: l.x, k: l.k }); }); }
  function enter(iv, s) {
    var step = (iv.steps || [])[s.s];
    s.tries = 0; s.help = 0; s.confrontation = null;
    if (!step) { finish(iv, s); return; }
    if (step.type === 'press') push(s, step.claim);
  }
  function finish(iv, s) {
    if (s.done) return;
    s.done = true;
    push(s, iv.outro);
    var all = presses(iv).every(function (p) { return s.broke[p.id]; });
    if (all) {
      NS.flag('iv:' + iv.id);
      if (iv.doc) s.log.push({ w: 'sys', x: 'Statement added to Case Files.' });
      ui.sound && ui.sound('unlock');
    } else s.log.push({ w: 'sys', x: 'The interview ended before you caught every lie. Start over to try again.' });
  }
  function start(iv) {
    var s = ivState(iv.id);
    if (s.s < 0) { push(s, iv.intro); s.s = 0; enter(iv, s); NS.save(); }
    return s;
  }
  function interviewsView() {
    var list = ivList();
    var html = h.nav({ back: 'Evidence', title: 'Interviews' }) + '<div class="scroll evi">' + big('Follow-up interviews', 'Question people again. Choose what Seokjin asks, and present what you\'ve saved when someone lies.') +
      '<div class="grp">' + (list.length ? list.map(function (iv) {
        var s = NS.S.iv && NS.S.iv[iv.id], won = NS.has('iv:' + iv.id);
        var stat = won ? 'Statement in Case Files' : s && s.done ? 'Done' : s && s.s >= 0 ? 'In progress' : 'New';
        return '<button class="row ivrow" data-a="ivOpen" data-id="' + esc(iv.id) + '">' + '<span class="iv-file-icon">' + NS.ic.doc + '</span><span class="rb"><span class="rt">' + esc(iv.title) + '</span><span class="rs">' + esc(iv.sub || '') + '</span></span><span class="ivst' + (won ? ' won' : stat === 'New' ? ' new' : '') + '">' + (won ? NS.ic.check : '') + esc(stat) + '</span></button>';
      }).join('') : NS.h.empty('No follow-ups yet', 'Review the recordings on Seokjin’s work phone, collect evidence and complete the available leads. Follow-up interviews will appear here when you have enough information.')) + '</div>' +
      '<button class="bigbtn sec" data-a="reviewCaseRecordings">' + NS.ic.wave + ' Open Voice Memos</button></div>';
    return view(html, { grouped: true, cls: 'evi' });
  }
  function transcriptSpeaker(w) {
    return w === 'me' ? 'KIM SEOKJIN' : (NS.char(w).name || w).toUpperCase();
  }
  function transcriptLine(l) {
    if (l.w === 'sys') return '<div class="iv-note"><small>' + esc(NS.tr('Case note')) + '</small><p>' + esc(l.x) + '</p></div>';
    if (l.w === 'ev') {
      var info = NS.itemInfo(l.k) || { title: l.x || 'Evidence' };
      return '<button class="iv-exhibit" data-a="evOpen" data-k="' + esc(l.k) + '">' + NS.ic.doc + '<span><small>Evidence presented</small><b>' + esc(info.title || '') + '</b></span></button>';
    }
    return '<div class="iv-line ' + (l.w === 'me' ? 'iv-officer' : 'iv-witness') + '"><span class="iv-speaker" data-verbatim>' + esc(transcriptSpeaker(l.w)) + '</span><p class="iv-text">' + esc(l.x) + '</p></div>';
  }
  NS.ivTranscriptSpeaker = transcriptSpeaker;
  function interviewView(r) {
    var iv = NS.rec('interviews', r.id);
    if (!iv || !NS.okReal(iv.req)) return view(h.nav({ back: '' }) + NS.h.empty('Interview unavailable'));
    var s = start(iv), step = (iv.steps || [])[s.s];
    var chips = '';
    if (s.done) {
      chips = (NS.has('iv:' + iv.id) && iv.doc ? '<button class="chip primary" data-a="ivDoc" data-id="' + esc(iv.doc) + '">' + NS.ic.doc + ' Read the statement</button>' : '') + '<button class="chip glass" data-a="ivReset" data-id="' + esc(iv.id) + '">Start over</button>';
    } else if (step && step.type === 'ask') {
      var asked = 0;
      chips = (step.qs || []).map(function (q, i) { if (s.asked[s.s + ':' + i]) { asked++; return ''; } return '<button class="chip glass" data-a="ivAsk" data-id="' + esc(iv.id) + '" data-i="' + i + '">' + esc(q.q) + '</button>'; }).join('');
      if (asked >= (step.min || 1)) chips += '<button class="chip primary" data-a="ivNext" data-id="' + esc(iv.id) + '">Move on ›</button>';
    } else if (step && step.type === 'press') {
      var phase = s.confrontation, challenge = step.challenge;
      if (phase && phase.id === step.id && challenge) {
        var choices = challenge.rounds[phase.round] || [];
        chips = '<div class="chiphead">' + esc(NS.tr('Choose your response')) + '</div>' +
          choices.map(function (opt, i) {
            if (phase.used.indexOf(i) >= 0) return '';
            return '<button class="chip glass" data-a="ivApproach" data-id="' + esc(iv.id) + '" data-i="' + i + '">' + esc(opt.label) + '</button>';
          }).join('');
      } else {
        chips = '<div class="chiphead">' + esc(NS.tr('How do you want to respond?')) + '</div><button class="chip primary" data-a="ivPresent" data-id="' + esc(iv.id) + '">' + NS.ic.bookmarkFill.replace(/20/g, '15') + ' Present evidence</button>' +
          (s.pressed[step.id] ? '' : '<button class="chip glass" data-a="ivPress" data-id="' + esc(iv.id) + '">Press him</button>');
      }
      chips += '<button class="chip glass quiet" data-a="ivSkip" data-id="' + esc(iv.id) + '">Let it go</button>';
    }
    var busy = !!(NS.ivBusy && NS.ivBusy(s));
    if (busy) chips = '';
    var subject = NS.char(iv.who).name || iv.title;
    var status = busy ? 'Transcribing…' : s.done ? 'Interview ended' : 'Awaiting your next question';
    var html = h.nav({ back: 'Interviews', title: 'Transcript', always: true, right: '' }) +
      '<div class="iv-meta"><div class="iv-kicker"><span>METROPOLITAN POLICE</span><span data-verbatim>' + esc(NS.M.caseNo || '') + '</span></div>' +
      '<h2 data-verbatim>' + esc(subject) + '</h2><p>' + esc(iv.sub || '') + '</p><div class="iv-metadata"><span>Follow-up interview</span><span>Interviewer: Det. Kim Seokjin</span></div></div>' +
      '<div class="scroll iv-scroll"><div class="ivtranscript"><div class="iv-paper-head"><span>INTERVIEW TRANSCRIPT</span><span>Q / A</span></div>' +
      s.log.map(transcriptLine).join('') + (NS.ivPacingMarkup ? NS.ivPacingMarkup(s, iv) : '') + '</div></div>' +
      '<div class="iv-actions"><div class="iv-status"><span class="iv-status-dot' + (!s.done || busy ? ' live' : '') + '"></span>' + (!s.done || busy ? '<b class="iv-rec" data-verbatim>REC</b>' : '') + '<span>' + esc(status) + '</span></div>' +
      (chips ? '<div class="iv-choices">' + chips + '</div>' : '') + '</div>';
    return view(html, { bottom: true, cls: 'ivv' });
  }
  function rerenderBottom() { NS.save(); ui.rerender(); setTimeout(function () { var sc = document.querySelector('#os .appwin.on .view .scroll'); if (sc) sc.scrollTop = sc.scrollHeight; }, 30); }
  function ivAct(fn) { return function (el) { var iv = NS.rec('interviews', el.dataset.id); if (!iv || !NS.okReal(iv.req)) return; var s = ivState(iv.id); fn(iv, s, el); rerenderBottom(); }; }
  E.act.ivOpen = function (el) { ui.push({ v: 'interview', id: el.dataset.id }); };
  E.act.ivDoc = function (el) { ui.push({ v: 'doc', id: el.dataset.id }); };
  E.act.ivAsk = ivAct(function (iv, s, el) {
    var step = iv.steps[s.s], q = step && (step.qs || [])[+el.dataset.i]; if (s.done || !q || step.type!=='ask' || s.asked[s.s + ':' + el.dataset.i]) return;
    s.asked[s.s + ':' + el.dataset.i] = 1;
    s.log.push({ w: 'me', x: q.q }); push(s, q.a);
  });
  E.act.ivNext = ivAct(function (iv, s) { var step=iv.steps[s.s]; if(s.done || !step || step.type!=='ask' || (step.qs||[]).filter(function(q,i){return s.asked[s.s+':'+i];}).length<(step.min||1))return; s.s++; enter(iv, s); });
  E.act.ivPress = ivAct(function (iv, s) { var step = iv.steps[s.s]; if (!step || step.type !== 'press' || s.done || s.confrontation || s.pressed[step.id]) return; s.pressed[step.id] = 1; push(s, step.press); });
  function resolveChallenge(iv, s, step) {
    s.broke[step.id] = 1; push(s, step.ok);
    ui.sound && ui.sound('unlock');
    s.s++; enter(iv, s);
  }
  E.act.ivApproach = ivAct(function (iv, s, el) {
    var step = iv.steps[s.s], phase = s.confrontation;
    if (s.done || !step || step.type !== 'press' || !phase || phase.id !== step.id || !step.challenge) return;
    var i = Number(el.dataset.i), opt = (step.challenge.rounds[phase.round] || [])[i];
    if (!opt || phase.used.indexOf(i) >= 0) return;
    if (phase.round === 0) {
      push(s, opt.lines);
      phase.round = 1; phase.used = []; phase.friction = i === 2;
      return;
    }
    phase.used.push(i);
    if (phase.friction && i === 1 && opt.resolve) {
      push(s, (opt.lines || []).slice(0, 1));
      push(s, step.challenge.repair || [{w:iv.who,x:"I need a minute. Stop."}]);
      return;
    }
    push(s, opt.lines);
    if (opt.resolve) { resolveChallenge(iv, s, step); return; }
    phase.friction = true;
  });
  E.act.ivSkip = ivAct(function (iv, s) { var step = iv.steps[s.s]; if(s.done || !step || step.type!=='press')return; s.skipped[step.id] = 1; push(s, step.skip); s.log.push({ w: 'sys', x: 'You let it go. He looks relieved.' }); s.s++; enter(iv, s); });
  E.act.ivReset = function (el) {
    var iv = NS.rec('interviews', el.dataset.id); if (!iv) return;
    ui.dialog({ title: 'Start over', text: iv.title, buttons: [{ label: 'Cancel' }, { label: 'Start over', pri: true, fn: function () { delete NS.S.iv[iv.id]; rerenderBottom(); } }] });
  };
  E.act.ivPresent = function (el) {
    var id = el.dataset.id;
    var sh = ui.sheet({ title: 'Pick what to show him', html: pickRows('ivShow', ' data-id="' + esc(id) + '"') });
    bindFilter(sh);
  };
  ui.actions.ivShow = function (el) {
    var iv = NS.rec('interviews', el.dataset.id); if (!iv || !NS.okReal(iv.req)) return;
    var s = ivState(iv.id), step = iv.steps[s.s], k = el.dataset.k;
    ui.closeLayer();
    if (s.done || !step || step.type !== 'press' || s.confrontation) return;
    var info = NS.itemInfo(k);
    if (!info || NS.S.savedOrder.indexOf(k) < 0) return;
    if (info?.optional) { ui.toast(NS.optionalEvidenceResponse(info)); return; }
    s.log.push({ w: 'ev', k: k });
    if ((step.accept || []).indexOf(k) >= 0) {
      if (step.challenge && step.challenge.rounds && step.challenge.rounds.length === 2) {
        s.confrontation = {id:step.id, round:0, used:[], friction:false, evidence:k};
        push(s, step.challenge.denial);
      } else resolveChallenge(iv, s, step);
    } else {
      s.tries++;
      if (step.challenge && step.challenge.wrong) push(s, step.challenge.wrong);
      else s.log.push({ w: 'sys', x: step.bad || 'That doesn\'t prove anything.' });
      var helps = step.help || [];
      if (s.tries >= 2 && s.help < helps.length && s.help < s.tries - 1) { s.log.push({ w: 'sys', x: '💡 ' + NS.tr('Pointer') + ': ' + NS.tr(helps[s.help]) }); s.help++; }
      ui.sound && ui.sound('err');
    }
    rerenderBottom();
  };

  /* =================== evidence board =================== */
  function pins() { return NS.list('board', function (b) { return b.type === 'pin' && NS.okReal(b.req); }); }
  function pinOf(ch) { return pins().filter(function (p) { return p.char === ch; })[0]; }
  function links() { return NS.list('board', function (b) { return b.type === 'link' && NS.okReal(b.req) && pinOf(b.a) && pinOf(b.b); }); }
  function slots() { return NS.list('board', function (b) { return b.type === 'slot' && NS.okReal(b.req); }).sort(function (a, b) { return String(a.t).replace(/[^\d:]/g, '').localeCompare(String(b.t).replace(/[^\d:]/g, '')) || a.id.localeCompare(b.id); }); }
  var boardSel = null;
  function boardView() {
    st();
    var P = pins(), Ls = links(), Ss = slots(), made = NS.S.board.links, put = NS.S.board.slots;
    var nL = Ls.filter(function (l) { return made[l.id]; }).length, nS = Ss.filter(function (x) { return put[x.id]; }).length;
    var strings = Ls.filter(function (l) { return made[l.id]; }).map(function (l) { var a = pinOf(l.a), b = pinOf(l.b); return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>'; }).join('');
    var cork = '<div class="cork"><svg class="strings" viewBox="0 0 100 100" preserveAspectRatio="none">' + strings + '</svg>' + P.map(function (p, i) {
      return '<button class="pin' + (boardSel === p.char ? ' sel' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%;--tilt:' + ((i % 3) - 1) * 3 + 'deg" data-a="bdPin" data-c="' + esc(p.char) + '"><i class="tack"></i>' + h.av(p.char, 44) + '<span>' + esc(charShort(p.char)) + '</span></button>';
    }).join('') + '</div>';
    var made2 = Ls.filter(function (l) { return made[l.id]; }).map(function (l) {
      var info = NS.itemInfo(made[l.id]);
      return '<div class="bdlink"><span class="bdpair">' + h.av(l.a, 24) + h.av(l.b, 24) + '</span><span class="rb"><b>' + esc(NS.char(l.a).name.split(' ').slice(1).join(' ') || NS.char(l.a).name) + ' — ' + esc(NS.char(l.b).name.split(' ').slice(1).join(' ') || NS.char(l.b).name) + '</b><span>' + esc(l.label) + '</span>' + (info ? '<small>' + esc(info.title) + '</small>' : '') + '</span></div>';
    }).join('');
    var line = Ss.map(function (x) {
      var k = put[x.id], info = k && NS.itemInfo(k);
      return '<button class="slot' + (k ? ' on' : '') + '" data-a="bdSlot" data-id="' + esc(x.id) + '" data-slot="' + esc(x.id) + '"><span class="st">' + esc(x.t) + '</span><span class="rb"><b>' + esc(x.label) + '</b>' + (info ? '<small>' + NS.ic.check + ' ' + esc(info.title) + '</small>' : '<small class="drop">' + esc('Drag a saved item onto a time, or tap a time to choose.') + '</small>') + '</span></button>';
    }).join('');
    var tray = savedKeys().slice(0, 40).map(function (k) { var info = NS.itemInfo(k); return '<span class="tcard" data-k="' + esc(k) + '">' + thumb(info) + '<b>' + esc(NS.excerpt(info.title || '', 34)) + '</b></span>'; }).join('');
    var html = h.nav({ back: 'Evidence', title: 'Board' }) + '<div class="scroll evi board">' + big('Evidence board', 'Connect two people with what links them, and pin the night of 10 February.') +
      '<div class="bdhead"><b>People</b><span>' + nL + ' / ' + Ls.length + ' ' + NS.tr('connections') + '</span></div><p class="bdtip">' + esc(boardSel ? NS.char(boardSel).name + ' · ' + NS.tr('Tap one person, then another.') : 'Tap one person, then another.') + '</p>' + cork +
      (made2 ? '<div class="bdlinks">' + made2 + '</div>' : '') +
      '<div class="bdhead"><b>The night of 10 February</b><span>' + nS + ' / ' + Ss.length + ' ' + NS.tr('pinned') + '</span></div><div class="tline">' + line + '</div></div>' +
      (tray ? '<div class="tray">' + tray + '</div>' : '');
    return view(html, { grouped: true, cls: 'evi bdv' });
  }
  function charShort(c) { var n = NS.char(c).name || c; return n.split(' ').slice(1).join(' ') || n; }
  function tryLink(a, b, k) {
    var l = links().filter(function (x) { return (x.a === a && x.b === b) || (x.a === b && x.b === a); })[0];
    if (!l || (l.accept || []).indexOf(k) < 0) { ui.sound && ui.sound('err'); ui.toast(NS.tr('That doesn\'t connect them.')); return false; }
    st().board.links[l.id] = k; NS.flag('board:' + l.id); NS.save();
    ui.sound && ui.sound('unlock'); ui.toast(NS.tr('Connected') + ' · ' + NS.tr(l.label), NS.ic.check);
    return true;
  }
  function trySlot(id, k) {
    var x = NS.rec('board', id); if (!x) return false;
    if ((x.accept || []).indexOf(k) < 0) { ui.sound && ui.sound('err'); ui.toast(NS.tr('That isn\'t what happened then.')); return false; }
    st().board.slots[id] = k; NS.flag('board:' + id); NS.save();
    ui.sound && ui.sound('save'); ui.toast(NS.tr('Pinned') + ' · ' + x.t, NS.ic.check);
    return true;
  }
  E.act.bdPin = function (el) {
    var c = el.dataset.c;
    if (!boardSel || boardSel === c) { boardSel = boardSel === c ? null : c; ui.rerender(); return; }
    var a = boardSel; boardSel = null;
    var has = links().some(function (x) { return (x.a === a && x.b === c) || (x.a === c && x.b === a); });
    if (!has) { ui.rerender(); ui.toast(NS.tr('Nothing you\'ve found connects them yet.')); return; }
    ui.rerender();
    var sh = ui.sheet({ title: NS.tr('What connects them?') + ' ' + charShort(a) + ' — ' + charShort(c), html: pickRows('bdLinkPick', ' data-a2="' + esc(a) + '" data-b2="' + esc(c) + '"') });
    bindFilter(sh);
  };
  ui.actions.bdLinkPick = function (el) { ui.closeLayer(); tryLink(el.dataset.a2, el.dataset.b2, el.dataset.k); ui.rerender(); };
  E.act.bdSlot = function (el) {
    var x = NS.rec('board', el.dataset.id); if (!x) return;
    var sh = ui.sheet({ title: NS.tr('What happened at') + ' ' + x.t + '?', html: pickRows('bdSlotPick', ' data-sid="' + esc(x.id) + '"') });
    bindFilter(sh);
  };
  ui.actions.bdSlotPick = function (el) { ui.closeLayer(); trySlot(el.dataset.sid, el.dataset.k); ui.rerender(); };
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
    function move(e) {
      if (!drag) return;
      if (!drag.el) {
        if (Math.abs(e.clientY - drag.y) < 12 && Math.abs(e.clientX - drag.x) < 24) return;
        if (Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y) * 1.4) { drag = null; return; } /* horizontal = scrolling the tray */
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
      d.el.remove();
      var t = document.elementFromPoint(e.clientX, e.clientY), s2 = t && t.closest('[data-slot]');
      if (s2) { trySlot(s2.dataset.slot, d.k); ui.rerender(); }
      else $$('.slot.hover', v).forEach(function (s) { s.classList.remove('hover'); });
    }
    v._cleanup = function () { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }

  /* =================== wire into the Evidence app =================== */
  var baseRender = E.render, baseAfter = E.after;
  var lastView = null;
  E.render = function (r, c) {
    if (lastView && lastView._cleanup) { lastView._cleanup(); lastView = null; }
    if (r.v === 'interviews') return interviewsView();
    if (r.v === 'interview') return interviewView(r);
    if (r.v === 'board') return boardView();
    return baseRender(r, c);
  };
  E.after = function (v, r, c) {
    if (r.v === 'interview') { var sc = v.querySelector('.scroll'); if (sc) sc.scrollTop = sc.scrollHeight; return; }
    if (r.v === 'board') { bindDrag(v); lastView = v; return; }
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
