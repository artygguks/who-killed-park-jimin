
/* core.js — story database, game state, conditions, events, requests, hints, solver */
'use strict';
(function () {
  var NS = window.NS;
  var TABLES = ['meta', 'characters', 'devices', 'convs', 'calls', 'audio', 'photos', 'notes', 'mails', 'docs', 'web', 'cal', 'profiles', 'posts', 'contacts', 'requests', 'events', 'dialogues', 'hints', 'poi', 'timeline', 'deduction', 'endings', 'bible', 'interviews', 'board', 'playlists', 'listening', 'reddit', 'rposts'];
  NS.TABLES = TABLES;
  NS.BASE = null;        // story shipped with the page
  NS.PUB = {};           // published overrides from the shared database  {"table/id": record|{__deleted:true}}
  NS.DRAFT = {};         // Story Studio local draft overrides (author only)
  NS.ST = null;          // merged story
  NS.preview = { all: false, studio: false };
  var listeners = {};
  NS.on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  NS.emit = function (ev, a, b) { (listeners[ev] || []).forEach(function (fn) { try { fn(a, b); } catch (e) { console.error(e); } }); };

  /* ---------- story merge ---------- */
  // Derive the roll after applying Writer layers. Never write into a saved layer.
  function syncTaeRoll(st) {
    const slots = {
      "po_t1": [
        0,
        "p_t_film1",
        "media/roll-september-yard-fe395733.webp"
      ],
      "po_t2": [
        0,
        "p_t_film3",
        "media/roll-his-books-c5d81597.webp"
      ],
      "po_ta_winter_dump": [
        1,
        "p_t_film2",
        "media/roll-winter-sky-ccc42a54.webp"
      ],
      "po_firstroll": [
        0,
        "p_real_film",
        "media/roll-last-frame-feb5d054.webp"
      ],
      "po_walkhome": [
        0,
        "p_real_stream",
        "media/roll-stream-path-b019cf3e.webp"
      ]
    };
    const feed = Object.values(st.posts).filter(p => p.by === 'pf_tae' && p.app === 'glimpse' &&
      !p.deleted && !p.archived && !p.hidden && Array.isArray(p.imgs));
    const active = new Set(feed.flatMap(p => p.imgs));
    const onPhone = p => [].concat(p.device).includes('taehyung');
    const known = new Set(Object.values(st.photos).filter(onPhone).map(p => p.src).filter(Boolean));
    const usable = p => p && p.device === 'world' && p.src && !p.hidden && !p.deleted && !p.req;
    for (const post of feed) {
      if (!slots[post.id]) continue;
      const [index, id, original] = slots[post.id];
      const shot = st.photos[post.imgs[index]], previous = st.photos[id];
      if (!usable(shot) || known.has(shot.src) || active.has(id) || !previous ||
          previous.src !== original || previous.studioReplaced || !onPhone(previous) ||
          previous.hidden || previous.deleted || NS.DRAFT?.['photos/'+id] || NS.PUB?.['photos/'+id]) continue;
      st.photos[id] = {...previous, src:shot.src, alt:shot.alt || '', cap:'', place:''};
      known.add(shot.src);
    }
    for (const post of feed) for (const id of post.imgs) {
      const shot = st.photos[id];
      if (!usable(shot) || known.has(shot.src)) continue;
      st.photos[id] = {...shot, device:['world','taehyung'], t:shot.t || post.t};
      known.add(shot.src);
    }
  }

  // Explicit account identities, never inferred from names, images or anonymous handles.
  const profileAvatarPairs = [
    ["pf_jimin","pf_jimin_ch"],
    ["pf_hoseok","pf_x_hoseok"],
    ["pf_jaehyun","pf_x_jaehyun"],
    ["pf_mingyu","pf_x_mingyu"],
    ["pf_seoyoung","pf_x_seoyoung"],
    ["pf_tae","pf_tae_ch"],
    ["pf_dahye","pf_x_dahye"],
    ["pf_i_nari","pf_x_nari"],
    ["pf_i_yuna","pf_x_yuna"],
    ["pf_i_sol","pf_x_sol"],
    ["pf_i_eunji","pf_x_eunji"],
    ["pf_i_minho","pf_x_minho"],
    ["pf_i_school","pf_x_school"],
    ["pf_courier_g","pf_courier_ch"],
    ["pf_i_council","pf_x_council"],
    ["pf_i_hoops","pf_x_hoops"],
    ["pf_i_library","pf_x_library"]
  ];
  NS.profileAvatarPairs = profileAvatarPairs;
  function validAvatarPair(profiles, a, b) {
    return profiles[a]?.app === 'glimpse' && profiles[b]?.app === 'chirp' &&
      profiles[a].char === profiles[b].char;
  }
  NS.profileAvatarPartner = function (id) {
    const pair = profileAvatarPairs.find(ids => ids.includes(id));
    return pair && validAvatarPair(NS.ST?.profiles || {}, ...pair) ? pair.find(other => other !== id) : null;
  };
  // Expand a Writer edit before recording undo history. Copy only the avatar;
  // the other account keeps its own handle, biography, banner and other drafts.
  NS.linkProfileAvatarEdits = function (records) {
    const out = {...records}, profiles = NS.ST?.profiles || {};
    for (const [a,b] of profileAvatarPairs) {
      const ak = 'profiles/'+a, bk = 'profiles/'+b;
      const next = {...profiles, [a]:out[ak] || profiles[a], [b]:out[bk] || profiles[b]};
      if (!validAvatarPair(next,a,b) || next[a].__deleted || next[b].__deleted ||
          (Object.hasOwn(out,ak) && !out[ak]) || (Object.hasOwn(out,bk) && !out[bk])) continue;
      const changedA = out[ak] && out[ak].avatar !== profiles[a]?.avatar;
      const changedB = out[bk] && out[bk].avatar !== profiles[b]?.avatar;
      if (!changedA && !changedB) continue;
      // For a batch with two conflicting explicit avatars, Instagram wins.
      const avatar = changedA ? next[a].avatar : next[b].avatar;
      for (const [id,key] of [[a,ak],[b,bk]]) {
        if (next[id].avatar === avatar) continue;
        out[key] = {...next[id]};
        if (avatar === undefined) delete out[key].avatar;
        else out[key].avatar = avatar;
      }
    }
    return out;
  };
  // Older Writer drafts/published layers may still contain only one side of an
  // avatar change. Render the changed value, preferring Instagram on a tie.
  // Never mutate persisted records, including the original account images.
  NS.syncProfileAvatars = function (st) {
    const profiles = st.profiles, base = NS.BASE?.profiles || {};
    for (const [a,b] of profileAvatarPairs) {
      if (!validAvatarPair(profiles,a,b) || profiles[a].avatar === profiles[b].avatar) continue;
      const ak = 'profiles/'+a, bk = 'profiles/'+b;
      const pubA = NS.PUB[ak], pubB = NS.PUB[bk];
      const draftA = NS.DRAFT[ak], draftB = NS.DRAFT[bk];
      let avatar = base[a]?.avatar ?? profiles[a].avatar;
      if (pubA && !pubA.__deleted && pubA.avatar !== base[a]?.avatar) avatar = pubA.avatar;
      else if (pubB && !pubB.__deleted && pubB.avatar !== base[b]?.avatar) avatar = pubB.avatar;
      if (draftA && !draftA.__deleted && draftA.avatar !== (pubA || base[a])?.avatar) avatar = draftA.avatar;
      else if (draftB && !draftB.__deleted && draftB.avatar !== (pubB || base[b])?.avatar) avatar = draftB.avatar;
      for (const id of [a,b]) {
        if (profiles[id].avatar === avatar) continue;
        profiles[id] = {...profiles[id]};
        if (avatar === undefined) delete profiles[id].avatar;
        else profiles[id].avatar = avatar;
      }
    }
  };

  // The records as written: base, published and draft layers, before anything is derived from them.
  NS.sourceStory = function () {
    var st = {};
    TABLES.forEach(function (t) { st[t] = {}; var src = NS.BASE && NS.BASE[t]; if (src) for (var k in src) st[t][k] = src[k]; });
    [NS.PUB, NS.DRAFT].forEach(function (layer) {
      for (var key in layer) {
        var i = key.indexOf('/'); if (i < 0) continue;
        var t = key.slice(0, i), id = key.slice(i + 1);
        if (!st[t]) st[t] = {};
        var rec = layer[key];
        if (rec && rec.__deleted) delete st[t][id]; else st[t][id] = rec;
      }
    });
    return st;
  };
  NS.mergeStory = function () {
    var st = NS.sourceStory();
    syncTaeRoll(st);
    NS.syncProfileAvatars(st);
    NS.ST = st;
    NS.M = st.meta.main || {};
    NS.emit('story');
    return st;
  };
  function datedStatement(record) {
    if (!record || !record.filedBy || !NS.S || !NS.S.flags['iv:' + record.filedBy]) return record;
    var at = (NS.S.ivFiledAt || {})[record.filedBy];
    if (!at) at = [record.t, NS.caseNow()].sort()[0];
    return Object.assign({}, record, { t: at });
  }
  NS.rec = function (t, id) { var record = NS.ST && NS.ST[t] ? NS.ST[t][id] : null;
    return t === 'docs' ? datedStatement(record) : record; };
  NS.list = function (t, fn) {
    var o = (NS.ST && NS.ST[t]) || {}, out = [];
    for (var k in o) { var r = t === 'docs' ? datedStatement(o[k]) : o[k]; if (!r) continue; if (!r.id) r.id = k; if (!fn || fn(r)) out.push(r); }
    return out;
  };
  NS.char = function (id) { return NS.rec('characters', id) || { id: id, name: id, color: '#8e8e93' }; };

  /* ---------- state ---------- */
  var SAVE_KEY = window.NS_LOCAL_STUDIO && !window.claude?.use ? 'nsfp_writer_save_v2' : 'nsfp_save_v2';
  NS.freshState = function () {
    var M = (NS.ST && NS.ST.meta.main) || {};
    return {
      v: 2, sequenceRevision: 5, started: false, warned: false, introDone: false,
      clock: { t: M.caseStart || '2026-02-11T14:14', at: Date.now() },
      flags: {}, fired: {}, pending: [], replyDrafts: {},
      dev: {}, active: M.startDevice || 'jimin', screen: 'lock',
      threads: {}, unread: {}, lastThread: null,
      notifs: [], saved: {}, savedOrder: [], pnotes: [], theories: {},
      poiMark: {}, poiAdded: {}, poiNotes: {},
      reqDone: {}, evidenceUsed: {}, reqTries: {}, hintStep: {}, chosen: {}, iv: {}, ivFiledAt: {}, board: { links: {}, slots: {} },
      deduction: { answers: {}, done: false, tries: 0 },
      ending: null,
      settings: { theme: 'auto', text: 1, motion: true, vol: 0.55, mute: false, haptics: true },
      stats: { startedAt: Date.now() }
    };
  };
  NS.S = null;
  var saveT = null, saveOwner = null;
  var savedSnapshot = null, staleSave = false, staleSaveNotice = false;
  function refreshSaveSnapshot() {
    savedSnapshot = NS.lsGet(SAVE_KEY);
    staleSave = false;
    staleSaveNotice = false;
    return savedSnapshot;
  }
  function cancelSave() {
    clearTimeout(saveT);
    saveT = null;
    saveOwner = null;
  }
  function isMap(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  // Preserve unknown app fields and repair damaged presentation/preferences in isolation.
  // Never silently invent core progression when a critical container is malformed.
  function defaultsInto(s, defaults, strict) {
    if (!isMap(s)) throw new Error('Invalid save state.');
    Object.keys(defaults).forEach(function (k) {
      var d = defaults[k];
      if (!Object.prototype.hasOwnProperty.call(s, k)) { s[k] = d; return; }
      if (d === null) return;
      var valid = Array.isArray(d) ? Array.isArray(s[k]) : isMap(d) ? isMap(s[k]) : typeof s[k] === typeof d;
      if (!valid) {
        if (strict && strict.includes(k)) throw new Error('Invalid save field: ' + k);
        s[k] = d;
      }
    });
    return s;
  }
  function deviceDefaults() { return { auth: false, unlocked: false, nav: {}, app: null, scroll: {}, seen: {}, lockSeen: false, tries: 0 }; }
  function validStack(stack) {
    return Array.isArray(stack) && stack.length > 0 && stack.every(function (route) {
      return isMap(route) && typeof route.v === 'string' && route.v.length > 0;
    });
  }
  // Every time the story itself sets, in order, starting with the opening scene.
  function storyClockSteps(start) {
    var out = [start];
    function take(acts) { (acts || []).forEach(function (a) { if (a.clock) out.push(a.clock); }); }
    NS.list('events').forEach(function (e) { take(e.do); });
    NS.list('requests').forEach(function (r) { take(r.success); });
    NS.list('dialogues').forEach(function (d) { (d.opts || []).forEach(function (o) { take(o.then); }); });
    NS.list('deduction').forEach(function (d) { take(d.success); });
    return out.sort();
  }
  function normalizeSave(s) {
    if (!isMap(s) || s.v !== 2) throw new Error('Save code is from another version.');
    var legacySequence = !s.sequenceRevision;
    var legacyDelivery = (s.sequenceRevision || 0) < 2;
    var legacyLeads = (s.sequenceRevision || 0) < 4;
    var fresh = NS.freshState();
    defaultsInto(s, fresh, ['flags', 'fired', 'pending', 'dev', 'threads', 'clock', 'reqDone', 'chosen', 'iv', 'saved']);
    defaultsInto(s.clock, fresh.clock, ['t', 'at']);
    ['settings', 'stats', 'board', 'deduction'].forEach(function (k) { defaultsInto(s[k], fresh[k]); });
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:[0-5]\d$/.test(s.clock.t)) s.clock.t = s.clock.t.slice(0, 16);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s.clock.t) || !NS.pd(s.clock.t) || NS.iso(NS.pd(s.clock.t)) !== s.clock.t || !Number.isFinite(s.clock.at)) throw new Error('Invalid save clock.');
    NS.list('interviews').forEach(function (iv) {
      if (!s.flags['iv:' + iv.id] || s.ivFiledAt[iv.id]) return;
      var doc = NS.ST.docs[iv.doc];
      s.ivFiledAt[iv.id] = doc && doc.t < s.clock.t ? doc.t : s.clock.t;
    });
    Object.keys(s.dev).forEach(function (id) {
      var d = defaultsInto(s.dev[id], deviceDefaults(), ['auth', 'unlocked']);
      Object.keys(d.nav).forEach(function (app) { if (!validStack(d.nav[app])) delete d.nav[app]; });
      if (d.app !== null && typeof d.app !== 'string') d.app = null;
    });
    if (s.evNav !== undefined && !validStack(s.evNav)) s.evNav = [{ v: 'root' }];
    if (s.evScroll !== undefined && !isMap(s.evScroll)) s.evScroll = {};
    Object.keys(s.theories).forEach(function (id) {
      var entry = s.theories[id];
      if (!isMap(entry)) { delete s.theories[id]; return; }
      defaultsInto(entry, { suspect: '', reason: '' });
    });
    if (s.pending.some(function (p) { return !isMap(p) || !isMap(p.a) || !Number.isFinite(p.due); })) throw new Error('Invalid pending actions.');
    var batches = new Map();
    s.pending.forEach(function (p) {
      var key = p.batch || p.src;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(p);
    });
    batches.forEach(function (batch) {
      var index = batch.findIndex(function (p) { return p.a.me && !p.a.confirmed; });
      if (index < 0) return;
      var tail = batch.slice(index), first = tail[0], old = new Set(tail.slice(1));
      first.a = NS.prepareReplies(tail.map(function (p) { return p.a; }), first.src)[0];
      delete first.typingStart;
      s.pending = s.pending.filter(function (p) { return !old.has(p); });
    });
    if (Object.keys(s.threads).some(function (id) { return !Array.isArray(s.threads[id]); })) throw new Error('Invalid message threads.');
    // Drop only unusable entries; otherwise one corrupt bubble can block the whole thread
    // and cause the action runner to consume a new message without delivering it.
    Object.keys(s.threads).forEach(function (id) {
      s.threads[id] = s.threads[id].filter(function (m) {
        return isMap(m) && typeof m.id === 'string' && m.id.length > 0 &&
          typeof m.from === 'string' && m.from.length > 0;
      });
    });
    // Older saves used phase-only unlocks. Preserve any chosen or completed
    // leads; do not make a returning investigator repeat a report or a choice.
    if (legacySequence) {
      var f = s.flags, choice = s.chosen.dl_leads;
      if (choice === 0 || f['c:dl_leads:0']) f.lead_photo_open = 1;
      if (choice === 1 || f['c:dl_leads:1']) f.lead_yoongi_open = 1;
      if (f['req:r_photo'] || s.reqDone.r_photo) {
        f.lead_photo_open = 1; f.lead_photo_reported = 1; f.lead_yoongi_open = 1;
      }
      if (f['req:r_yoongi'] || s.reqDone.r_yoongi) {
        f.lead_yoongi_open = 1; f.lead_yoongi_reported = 1; f.lead_photo_open = 1;
      }
      if (f.lead_photo_reported && f.lead_yoongi_reported) f.secondary_recordings_open = 1;
      if (f['phase:6']) { f.footage_delivered = 1; f.access_log_delivered = 1; }
      if (f['ev:e_y_alibi']) f.yoongi_alibi_delivered = 1;
    }
    if (legacyDelivery) {
      var lf=s.flags;
      if (lf['req:r_alibi']) lf.alibi_reported=1;
      if (lf.fullext) lf.extraction_docs_delivered=1;
      if (lf['req:r_jae_night']) { lf.jae_doors_delivered=1; lf.jae_ahn_delivered=1; }
      if (lf.askwhich || lf['view:d_nj_official'] || lf['view:d_nj_conf'] || s.ending ||
          (lf['ev:e_confront'] && s.clock.t >= '2026-03-13T23:00' &&
           !s.pending.some(function(p){return p.a.notify?.app==='mail' && p.src==='e_confront';}))) lf.final_reports_delivered=1;
      s.sequenceRevision=2;
    }
    // Revision 4: one active suspect lead at a time, each lead staged (recording, phone, report,
    // follow-up), and Jaehyun and Mingyu as a second round after the 2025 footage. Older releases
    // handed over Hoseok's backup with the first report, Taehyung's phone with the photo report and
    // both witness phones together. A returning reader keeps everything already in the case; leads in
    // progress stay open, finished leads count as concluded, and no handover or transition is replayed.
    if (legacyLeads) {
      var g = s.flags, solved = function (id) { return !!(g['req:' + id] || s.reqDone[id]); };
      var close = function (l) { g['lead_' + l + '_open'] = 1; g['lead_' + l + '_reported'] = 1; };
      if (solved('r_last') && !g.ask_leads && s.chosen.dl_leads === undefined) g.ask_leads = 1;
      if (solved('r_photo')) { close('photo'); g.hidden_album_open = 1; }
      if (solved('r_yoongi')) close('yoongi');
      if (solved('r_alibi')) { close('tae'); g.alibi_reported = 1; }
      // Hoseok had no report before this change: his follow-up, started or finished on an old build, stands for it.
      var ivStarted = function (id) { return !!(g['iv:' + id] || (s.iv && s.iv[id])); };
      var hasPhone = function (d) { return !!(g['dev:' + d] || (s.pending || []).some(function (p) { return p && p.a && p.a.device === d; })); };
      if (ivStarted('iv_hoseok') && !solved('r_hoseok')) { s.reqDone.r_hoseok = Date.now(); g['req:r_hoseok'] = 1; }
      if (g['iv:iv_hoseok']) close('hoseok');
      if (!(solved('r_sehyun') || g.sehyun_stage)) {
        // One active lead after the upgrade. Old builds could leave two in progress: the second lead opened by the first
        // report, Taehyung's phone handed over with it, both later recordings at once. Keep the one the reader was
        // working in; the others wait for Namjoon's next question, and any phone already handed over stays browsable.
        var week = ['photo', 'yoongi', 'tae', 'hoseok'], ivOf = { photo: 'iv_jaehyun', yoongi: 'iv_yoongi', tae: 'iv_taehyung', hoseok: 'iv_hoseok' };
        var done = function (l) { return !!g['lead_' + l + '_reported']; };
        var underway = { photo: g.lead_photo_open, yoongi: g.lead_yoongi_open, tae: hasPhone('taehyung') || g.secondary_recordings_open, hoseok: g.secondary_recordings_open };
        var rank = function (l) { return (l === 'photo' || l === 'yoongi') && g['lead_' + l + '_open'] ? 0 : ivStarted(ivOf[l]) ? 1 : 2; };
        var active = week.filter(function (l) { return !done(l) && underway[l]; }).sort(function (a, b) { return rank(a) - rank(b); })[0];
        week.forEach(function (l) { if (!done(l)) { if (l === active) g['lead_' + l + '_open'] = 1; else delete g['lead_' + l + '_open']; } });
        // Namjoon's next question follows from how many leads are already taken.
        var taken = week.filter(function (l) { return g['lead_' + l + '_open']; }).length;
        if (taken && s.chosen.dl_leads === undefined) { s.chosen.dl_leads = g.lead_yoongi_open && !g.lead_photo_open ? 1 : 0; g['c:dl_leads'] = 1; g.ask_leads = 1; }
        for (var k = 1; k < taken && k <= 3; k++) {
          if (s.chosen['dl_next_' + k] === undefined) { s.chosen['dl_next_' + k] = 0; g['c:dl_next_' + k] = 1; }
          s.fired['e_next_' + k] = s.fired['e_next_' + k] || 1; g['ev:e_next_' + k] = g['ev:e_next_' + k] || 1; g['ask_next_' + k] = 1;
        }
      }
      // Phones already in the case, or still on their way from an old handover in the queue, never trigger a second "I want his phone".
      ['taehyung', 'hoseok', 'mingyu'].forEach(function (d) { if (hasPhone(d)) { var e = { taehyung: 'e_tae_phone', hoseok: 'e_hoseok_backup', mingyu: 'e_mingyu_phone' }[d]; s.fired[e] = s.fired[e] || 1; } });
      if (solved('r_sehyun') || g.sehyun_stage) {
        ['photo', 'yoongi', 'tae', 'hoseok'].forEach(close);
        g.sehyun_stage = 1; g.hidden_album_open = 1;
        ['e_sehyun_stage', 'e_next_1', 'e_next_2', 'e_next_3', 'e_done_photo', 'e_done_yoongi', 'e_done_tae', 'e_done_hoseok'].forEach(function (id) { s.fired[id] = s.fired[id] || 1; g['ev:' + id] = g['ev:' + id] || 1; });
        // The Hoseok report did not exist yet; the old route covered him through his follow-up.
        if (!solved('r_hoseok')) { s.reqDone.r_hoseok = Date.now(); g['req:r_hoseok'] = 1; }
      }
      // Second round. The old release questioned Mingyu after the access log and then handed both witness phones over at
      // once (e_witness_phones). Both phones stay in the case, but only one of the two leads is active: Mingyu's when his
      // follow-up is under way or only his phone was opened, otherwise Jaehyun's. The other waits for Namjoon's
      // "That leaves ..." (e_round2_next, e_round2_next_jae). Nothing is replayed: the footage question counts as asked and answered.
      var mingyuWork = hasPhone('mingyu') || ivStarted('iv_mingyu'), jaeWork = hasPhone('jaehyun');
      if (!solved('r_contra') && (g['ev:e_witness_phones'] || mingyuWork || jaeWork)) {
        if (solved('r_jae_night')) close('jae');
        if (solved('r_mingyu')) close('mingyu');
        var r2done = function (l) { return !!g['lead_' + l + '_reported']; };
        var mingyuMid = s.iv && s.iv.iv_mingyu && !g['iv:iv_mingyu'];
        var r2active = ['jae', 'mingyu'].filter(function (l) { return !r2done(l) && (l === 'jae' ? jaeWork : mingyuWork); })
          .sort(function (a, b) { var pref = mingyuMid || (g['in:mingyu'] && !g['in:jaehyun']) || !jaeWork ? 'mingyu' : 'jae'; return (a === pref ? 0 : 1) - (b === pref ? 0 : 1); })[0];
        ['jae', 'mingyu'].forEach(function (l) { if (!r2done(l)) { if (l === r2active) g['lead_' + l + '_open'] = 1; else delete g['lead_' + l + '_open']; } });
        var r2first = ['jae', 'mingyu'].filter(r2done)[0] || r2active;
        var r2opts = (NS.ST && NS.ST.dialogues && NS.ST.dialogues.dl_round2 && NS.ST.dialogues.dl_round2.opts) || [];
        g.ask_round2 = 1; s.fired.e_footage_three = s.fired.e_footage_three || 1; g['ev:e_footage_three'] = g['ev:e_footage_three'] || 1;
        if (r2first && s.chosen.dl_round2 === undefined) { s.chosen.dl_round2 = Math.max(0, r2opts.findIndex(function (o) { return o.lead === r2first; })); g['c:dl_round2'] = 1; }
      }
      if (solved('r_contra')) {
        close('jae'); close('mingyu');
        ['e_footage_three', 'e_round2_next', 'e_round2_next_jae', 'e_mingyu_phone'].forEach(function (id) { s.fired[id] = s.fired[id] || 1; g['ev:' + id] = g['ev:' + id] || 1; });
        ['r_jae_night', 'r_mingyu'].forEach(function (id) { if (!solved(id)) { s.reqDone[id] = Date.now(); g['req:' + id] = 1; } });
      }
      s.sequenceRevision = 4;
    }
    // Revision 5: the case clock no longer follows the reader's device. Older builds added up to four real hours to
    // every story step, so live messages could carry impossible times (18:14 on a message sent at 14:14).
    if (s.sequenceRevision < 5) {
      var steps = storyClockSteps(fresh.clock.t);
      var stepBefore = function (t) { return steps.filter(function (x) { return x <= t; }).pop() || steps[0]; };
      Object.keys(s.threads).forEach(function (id) {
        var base = null, at = null;
        s.threads[id].forEach(function (m) {
          if (typeof m.t !== 'string') return;
          var own = m.sourceKey && /^m:([^:]+):(.+)$/.exec(m.sourceKey);
          var row = own && ((NS.ST.convs[own[1]] || {}).msgs || []).filter(function (x) { return x.id === own[2]; })[0];
          if (row) { m.t = row.t; return; }
          var b = stepBefore(m.t);
          at = b !== base ? b : NS.addMin(at, 1);
          base = b;
          if (at < m.t) m.t = at;
          if (m.t > s.clock.t) s.clock.t = m.t;
        });
      });
      s.notifs.forEach(function (n) { if (isMap(n) && n.t > s.clock.t) n.t = s.clock.t; });
      Object.keys(s.ivFiledAt || {}).forEach(function (id) {
        var t = s.ivFiledAt[id], iv = NS.rec('interviews', id) || {};
        if (typeof t === 'string' && NS.pd(t)) s.ivFiledAt[id] = NS.officeSlot(t, t, iv.weekdays);
      });
      s.sequenceRevision = 5;
    }
    // Preserve bookmarks when their display ordering is damaged or missing.
    s.savedOrder = Array.from(new Set(s.savedOrder.filter(function (k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(s.saved, k); }).concat(Object.keys(s.saved))));
    return s;
  }
  NS.load = function () {
    cancelSave();
    var raw = refreshSaveSnapshot();
    if (raw) {
      try { NS.S = normalizeSave(JSON.parse(raw)); return true; }
      catch (e) {
        // Retain the original for recovery; do not overwrite a prior recovery copy.
        if (!NS.lsGet(SAVE_KEY + '_recovery')) NS.lsSet(SAVE_KEY + '_recovery', raw);
      }
    }
    NS.S = NS.freshState();
    return false;
  };
  function showSaveConflict() {
    if (!staleSave || staleSaveNotice || typeof document === 'undefined' || document.visibilityState !== 'visible') return;
    staleSaveNotice = true;
    NS.emit('saveConflict');
  }
  function flushSave() {
    var owner = saveOwner;
    cancelSave();
    if (!owner || owner !== NS.S || (NS.preview.studio && NS.preview.noSave)) return;
    var next = JSON.stringify(owner), current = NS.lsGet(SAVE_KEY);
    // Compare with the last snapshot this tab read or wrote. An older tab
    // must not replace newer progress when it only changes a screen or setting.
    if (current !== savedSnapshot && current !== next) {
      staleSave = true;
      showSaveConflict();
      return;
    }
    if (current === next || NS.lsSet(SAVE_KEY, next)) savedSnapshot = next;
  }
  NS.save = function (now) {
    if (!NS.S || (NS.preview.studio && NS.preview.noSave)) return;
    cancelSave();
    saveOwner = NS.S;
    if (now) flushSave(); else saveT = setTimeout(flushSave, 250);
  };
  // Mobile Safari and quick reloads can terminate the page before the debounce fires.
  if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', flushSave);
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushSave(); else showSaveConflict();
  });
  NS.resetGame = function () {
    cancelSave();
    NS.lsDel(SAVE_KEY);
    NS.lsDel(SAVE_KEY + '_recovery');
    refreshSaveSnapshot();
    var language = NS.S && NS.S.settings && NS.S.settings.language;
    NS.S = NS.freshState();
    if (language) NS.S.settings.language = language;
    NS.save(true);
  };
  NS.exportSave = function () { return 'NSFP1.' + btoa(unescape(encodeURIComponent(JSON.stringify(NS.S)))); };
  NS.recoveryCode = function () {
    var raw = NS.lsGet(SAVE_KEY + '_recovery');
    if (raw === null) return null;
    try { return 'NSFP1.' + btoa(unescape(encodeURIComponent(raw))); }
    catch (e) {
      // A damaged localStorage string can contain isolated UTF-16 surrogates.
      // JSON quoting preserves those exact code units as escaped text for manual recovery.
      return 'NSFPRAW.' + JSON.stringify(raw);
    }
  };
  NS.importSave = function (code) {
    code = String(code || '').trim();
    if (code.indexOf('NSFP1.') !== 0) throw new Error('This is not a save code from this game.');
    var s = normalizeSave(JSON.parse(decodeURIComponent(escape(atob(code.slice(6))))));
    cancelSave();
    refreshSaveSnapshot();
    NS.S = s; NS.save(true); return true;
  };

  /* device state */
  NS.D = function (id) {
    id = id || NS.S.active;
    var d = NS.S.dev[id];
    if (!d) d = NS.S.dev[id] = deviceDefaults();
    return d;
  };
  NS.dev = function (id) { return NS.rec('devices', id || NS.S.active) || {}; };
  NS.devNow = function (id) { var d = NS.dev(id); return d.now || NS.caseNow(); };

  /* case clock */
  // The case clock is fiction. Only the story moves it: scripted steps (`clock` in an action) and the small
  // amounts below for work Seokjin does. The reader's own clock, time zone and absences never do.
  // `clock.at` stays in the save for older builds and is never read here.
  NS.caseNow = function () { return NS.S.clock.t; };
  NS.setClock = function (t) { NS.S.clock = { t: t, at: Date.now() }; NS.save(); NS.emit('clock'); };
  // Time the work takes, in case minutes.
  NS.CASE_MINUTES = { message: 1, report: 40, interview: 40 };
  // Latest time each stage may reach (meta.main.clockStages), so the work of one stage can never run
  // into the next scripted step. After the last stage only scripted steps move the clock.
  NS.clockCeiling = function () {
    var stage = ((NS.M && NS.M.clockStages) || []).filter(function (x) { return !NS.okReal(x.until); })[0];
    return stage ? stage.max : null;
  };
  NS.advanceClock = function (mins) {
    var max = NS.clockCeiling(), now = NS.caseNow();
    if (!max || now >= max) return now;
    var next = NS.addMin(now, mins);
    NS.setClock(next > max ? max : next);
    return NS.caseNow();
  };
  // A formal interview happens in office hours. Opened at night, it is held the next morning when the stage
  // allows it; otherwise it was held earlier the same day. Returns the time it starts.
  NS.officeSlot = function (now, max, weekdays) {
    function time(t, h) { return t.slice(0, 11) + h; }
    function free(t) { var d = NS.pd(t).getUTCDay(); return !weekdays || (d !== 0 && d !== 6); }
    if (time(now, '09:00') <= now && now < time(now, '19:00') && free(now)) return now;
    var t = now < time(now, '09:00') ? time(now, '09:30') : time(NS.addMin(now, 1440), '09:30');
    while (!free(t)) t = NS.addMin(t, 1440);
    if (max && t <= max) return t;
    t = now >= time(now, '19:00') ? time(now, '18:00') : time(NS.addMin(now, -1440), '18:00');
    while (!free(t)) t = NS.addMin(t, -1440);
    return t;
  };

  /* ---------- flags & conditions ---------- */
  NS.has = function (f) { return !!(NS.S && NS.S.flags[f]); };
  NS.ok = function (req, dev) {
    if (NS.preview.all) return true;
    if (req === undefined || req === null || req === '' || (Array.isArray(req) && !req.length)) return true;
    if (!Array.isArray(req)) req = [req];
    for (var i = 0; i < req.length; i++) {
      var alts = String(req[i]).split('|'), any = false;
      for (var j = 0; j < alts.length; j++) {
        var a = alts[j].trim(); if (!a) continue;
        if (a === 'never') { any = false; continue; }
        if (a === 'always') { any = true; break; }
        if (a[0] === '!') { if (!NS.has(a.slice(1))) { any = true; break; } }
        else if (NS.has(a)) { any = true; break; }
      }
      if (!any) return false;
    }
    return true;
  };
  var evTimer = null;
  NS.flag = function (f, quiet) {
    if (!f || NS.S.flags[f]) return false;
    if (f.startsWith('iv:')) {
      NS.S.ivFiledAt = NS.S.ivFiledAt || {};
      // Held earlier in the day (a slot in the past) keeps that time; otherwise the clock moves with it.
      var iv = NS.rec('interviews', f.slice(3)) || {}, before = NS.caseNow();
      var slot = NS.officeSlot(before, NS.clockCeiling(), iv.weekdays);
      if (slot > before) NS.setClock(slot);
      if (slot >= before) slot = NS.advanceClock(NS.CASE_MINUTES.interview);
      NS.S.ivFiledAt[f.slice(3)] = slot;
    }
    NS.S.flags[f] = Date.now();
    NS.save();
    if (!quiet) NS.emit('flag', f);
    clearTimeout(evTimer); evTimer = setTimeout(NS.checkEvents, 30);
    return true;
  };
  NS.unflag = function (f) { delete NS.S.flags[f]; NS.save(); };

  /* ---------- story progress (independent of phase and theory gates) ---------- */
  // Count actual case work, using permanent discovery flags already present in saves.
  // Optional side leads, browsing, duplicate bookmarks and preview access earn no
  // points. The same proof group is credited once regardless of which exhibit
  // establishes it. Completing a lead also credits its groups in older saves.
  NS.storyProgress = function () {
    if (!NS.S) return 0;
    if (NS.has('epilogueDone')) return 100;
    var p = NS.storyPoints();
    return Math.min(99, Math.floor(100 * p.earned / Math.max(1, p.total)));
  };
  // Weighted case milestones behind the percentage, exposed so checks can count single points.
  NS.storyPoints = function () {
    var S = NS.S;
    var earned = 0, total = 0;
    function point(done, weight) {
      weight = weight || 1;
      total += weight;
      if (done) earned += weight;
    }
    function discovered(key) {
      var split = key.indexOf(':'), type = key.slice(0, split), id = key.slice(split + 1);
      if (type === 'audio') return NS.has('heard:' + id);
      return NS.has('seen:' + key) || NS.has('saved:' + key) ||
        (type !== 'm' && type !== 't' && NS.has('view:' + id));
    }
    // Main investigation phones (the work phone and optional witness backups
    // are not prerequisites for finishing the case).
    ['jimin', 'hoseok', 'taehyung', 'sehyun', 'seokjin'].forEach(function (id) {
      point(NS.has('in:' + id));
    });
    // The core path is shared by the authored and projected reader stories.
    // Side requests may enrich the mystery but are not completion requirements.
    ['r_last', 'r_photo', 'r_yoongi', 'r_alibi', 'r_hoseok', 'r_sehyun', 'r_inst',
      'r_social', 'r_jae_night', 'r_mingyu', 'r_contra', 'r_family', 'r_night'].forEach(function (id) {
      var lead = NS.rec('requests', id);
      if (!lead) return;
      // Evidence found early is remembered in Evidence, but only an accepted report is progress:
      // opening a lead, or bookmarking ahead, never moves the bar.
      var done = !!S.reqDone[id] || NS.has('req:' + id);
      (lead.groups || []).forEach(function () { point(done); });
      if (lead.proofPairs && lead.proofPairs.length) point(done);
      point(done, ['r_photo','r_social','r_family'].includes(id) ? 2 : 3);
    });
    ['a_int_jk', 'a_int_yoongi', 'a_int_tae', 'a_int_kang', 'a_int_hoseok',
      'a_tae_conf', 'a_sj_vm_s', 'a_sj_parking', 'a_int_jaehyun', 'a_int_mingyu'].forEach(function (id) {
      point(NS.has('heard:' + id));
    });
    ['d_file2025', 'd_cctv_2025', 'd_access_log', 'd_tae_conf', 'd_registry',
      'd_parking', 'd_guard2', 'd_nj_official', 'd_nj_conf'].forEach(function (id) {
      point(NS.has('view:' + id) || discovered('docs:' + id));
    });
    NS.list('interviews', function (iv) { return !iv.optional; }).forEach(function (iv) {
      var done = NS.has('iv:' + iv.id);
      (iv.steps || []).filter(function (step) { return step.type === 'press'; }).forEach(function (step) {
        point(done || (step.accept || []).some(function (key) {
          return !!(S.evidenceUsed && S.evidenceUsed[key] && S.evidenceUsed[key]['iv:' + iv.id + ':' + step.id]);
        }));
      });
      point(done, 3);
    });
    point(NS.has('deduced') || S.deduction.done, 2);
    point(!!S.ending || NS.has('ending:canon') || NS.has('ending:alt'));
    point(NS.has('epilogueDone')); // The last point belongs exclusively to the completed epilogue.
    return { earned: earned, total: total };
  };

  /* ---------- visibility helpers ---------- */
  NS.mainDev = function () { return (NS.M && NS.M.startDevice) || 'jimin'; };
  /* the phone in your hand lives in case time: nothing on it is visible before it happened */
  NS.timeOk = function (t, devId) {
    if (!t || !devId || typeof devId !== 'string') return true;
    var d = NS.dev(devId);
    var cutoff = d.live ? NS.caseNow() : d.now;
    return !cutoff || String(t) <= cutoff;
  };
  NS.visible = function (rec, devId) {
    if (!rec) return false;
    if (NS.preview.all) return true;
    if (rec.reqOn && devId && rec.reqOn[devId] !== undefined && !NS.ok(rec.reqOn[devId])) return false;
    if (rec.t && !NS.timeOk(rec.t, devId || rec.device)) return false;
    return NS.ok(rec.req);
  };
  NS.liveConv = function (thread) {
    var main = NS.mainDev();
    return NS.list('convs', function (c) { return c.live === thread && (c.devices || []).indexOf(main) >= 0; })[0] || null;
  };
  NS.devAuthorized = function (id) {
    var d = NS.dev(id); if (!d || !d.owner) return false;
    if (NS.preview.all) return true;
    return NS.has('dev:' + id) || id === (NS.M.startDevice || 'jimin');
  };
  NS.devList = function () {
    return NS.list('devices', function (d) { return NS.devAuthorized(d.id); }).sort(function (a, b) { return (NS.S.flags['dev:' + a.id] || 0) - (NS.S.flags['dev:' + b.id] || 0) || (a.order || 0) - (b.order || 0); });
  };

  /* ---------- items: keys, lookup, labels (used by Evidence + Spotlight) ---------- */
  NS.itemKey = function (table, id, sub) { return table === 'm' ? 'm:' + id + ':' + sub : table + ':' + id; };
  NS.itemInfo = function (key) {
    var p = String(key).split(':'), t = p[0];
    if (t === 'm') {
      var c = NS.rec('convs', p[1]); if (!c || !NS.ok(c.req)) return null;
      var m = (c.msgs || []).filter(function (x) { return x.id === p[2]; })[0]; if (!m) return null;
      var who = m.f === 'sys' ? 'System' : NS.char(m.f).name;
      return { key: key, table: 'convs', id: c.id, msg: m, dev: (c.devices || [])[0], app: c.app || 'messages', t: m.t, title: who + (c.group ? (NS.catalog?NS.copy(' in ',' dans ',' en '):' in ') + NS.tr(c.name || 'group chat') : ''), sub: NS.convTitle(c, (c.devices || [])[0]), text: (NS.catalog&&m.x?NS.field(m,'x'):m.x) || (m.img ? '[Photo]' : m.aud ? '[Audio message]' : ''), img: m.img };
    }
    if (t === 't') {
      var tm = null, th = null;
      for (var k in NS.S.threads) NS.S.threads[k].forEach(function (x) { if (x.id === p[1]) { tm = x; th = k; } });
      if (!tm) return null;
      var lc = NS.liveConv(th), main = NS.mainDev();
      var who = tm.from === 'me' ? (lc ? NS.dev(main).owner : 'me') : tm.from;
      var whole = tm.chatFinal && tm.chatFull ? tm.chatFull : tm.x;
      var translated = NS.catalog && tm.localeKey ? NS.catalog.read(tm.localeKey,whole) : whole;
      if (lc) return { key: key, table: 'thread', id: tm.id, thread: th, conv: lc.id, dev: main, t: tm.t, title: who === 'sys' ? 'System' : NS.char(who).name, sub: NS.convTitle(lc, main), text: translated || (tm.img ? '[Photo]' : tm.doc ? '[Attachment]' : ''), img: tm.img, app: 'messages' };
      return { key: key, table: 'thread', id: tm.id, thread: th, t: tm.t, title: NS.char(tm.from).name + ' · Evidence', sub: 'Investigation channel', text: translated, app: 'evidence' };
    }
    var id = p.slice(1).join(':'), r = NS.rec(t, id); if (!r) return null;
    var info = { key: key, table: t, id: id, dev: r.device, t: r.t || r.start, rec: r };
    switch (t) {
      case 'photos': info.app = 'photos'; info.title = r.cap || 'Photo'; info.text = r.cap || r.alt || ''; info.img = id; break;
      case 'notes': info.app = 'notes'; info.title = r.title; info.text = NS.excerpt(r.body,160); break;
      case 'mails': info.app = 'mail'; info.title = r.subj; info.sub = r.fromName || r.from; info.text = NS.excerpt(r.body,160); break;
      case 'docs': info.app = 'files'; info.title = r.title; info.text = NS.excerpt(r.body,160); break;
      case 'web': info.app = 'safari'; info.title = r.title; info.sub = r.site; info.text = NS.excerpt(r.body,160); break;
      case 'cal': info.app = 'calendar'; info.title = r.title; info.text = r.notes || r.place || ''; break;
      case 'audio': info.app = r.kind === 'voicemail' ? 'phone' : 'voicememos'; info.title = r.title; info.text = (r.lines || []).slice(0, 2).map(function (l) { return NS.catalog?NS.field(l,'x'):NS.tr(l.x); }).join(' '); break;
      case 'calls': info.app = 'phone'; info.title = (r.dir === 'missed' ? 'Missed call' : r.dir === 'out' ? 'Outgoing call' : 'Incoming call') + ' · ' + NS.contactName(r.device, r.who); info.text = NS.longDate(r.t) + ' ' + NS.hm(r.t) + (r.dur ? ' · ' + NS.durLong(r.dur) : ''); break;
      case 'posts': info.app = (r.app || 'glimpse'); var pr = NS.rec('profiles', r.by); info.title = (pr ? '@' + pr.handle : 'Post'); info.text = (NS.catalog?NS.field(r,'x'):r.x) || ''; info.img = (r.imgs || [])[0]; info.dev = null; break;
      case 'contacts': info.app = 'phone'; info.title = r.name; info.text = [r.phone, r.email].filter(Boolean).join(' · '); break;
      default: info.title = r.title || id; info.text = '';
    }
    if(NS.catalog){
      const key=t==='mails'?'subj':t==='contacts'?'name':t==='photos'?'cap':'title';
      if(r[key])info.title=NS.field(r,key);
      if(t==='photos')info.text=NS.field(r,r.cap?'cap':'alt');
      if(['notes','mails','docs','web'].includes(t))info.text=NS.excerpt(NS.field(r,'body'),160);
      if(t==='cal')info.text=NS.field(r,r.notes?'notes':'place');
    }
    return info;
  };

  NS.contactName = function (devId, who) {
    if (!who) return 'Unknown';
    var dv = NS.dev(devId);
    if (dv.contacts && dv.contacts[who] !== undefined) return dv.contacts[who];
    var c = NS.rec('characters', who);
    return c ? (c.name || who) : who;
  };
  NS.convTitle = function (c, devId) {
    if (!c) return '';
    if (c.title && typeof c.title === 'object') return c.title[devId] || c.name || '';
    if (c.title) return c.title;
    if (c.group) return c.name || (c.members || []).filter(function (m) { return m !== NS.dev(devId).owner; }).map(function (m) { return NS.contactName(devId, m); }).join(', ');
    var other = (c.members || []).filter(function (m) { return m !== NS.dev(devId).owner; })[0];
    return NS.contactName(devId, other);
  };

  /* ---------- evidence: save ---------- */
  NS.isSaved = function (key) { return !!NS.S.saved[key]; };
  NS.saveItem = function (key, note) {
    if (NS.S.saved[key]) return false;
    var info = NS.itemInfo(key); if (!info) return false;
    NS.S.saved[key] = { t: Date.now(), note: note || '', dev: info.dev || NS.S.active };
    NS.S.savedOrder.push(key);
    if (!info.optional) NS.flag('saved:' + key);
    NS.save(!!info.optional); NS.emit('saved', key);
    return true;
  };
  NS.unsaveItem = function (key) {
    delete NS.S.saved[key];
    NS.S.savedOrder = NS.S.savedOrder.filter(function (k) { return k !== key; });
    NS.save(!!NS.itemInfo(key)?.optional); NS.emit('saved', key);
  };

  /* ---------- threads (Evidence channel) ---------- */
  NS.pushThread = function (thread, m) {
    var arr = NS.S.threads[thread] = NS.S.threads[thread] || [];
    m.id = m.id || NS.uid('tm');
    if (arr.some(function (x) { return x.id === m.id; })) return;
    var sentNow = !m.t;
    m.t = m.t || NS.caseNow();
    arr.push(m);
    // One minute per message; the split bubbles of one message share its time.
    if (sentNow && m.from !== 'sys' && m.chatFinal !== false) NS.advanceClock(NS.CASE_MINUTES.message);
    if (m.from !== 'me' && m.from !== 'sys') {
      var viewing = NS.ui && NS.ui.viewingThread && NS.ui.viewingThread() === thread;
      if (!viewing) {
        NS.S.unread[thread] = (NS.S.unread[thread] || 0) + 1;
        var lc = NS.liveConv(thread), main = NS.mainDev();
        var body = m.x || (m.img ? 'Photo' : m.aud ? 'Audio Message' : m.doc ? 'Attachment' : '');
        if (!m.silent) {
          if (lc) NS.notify({ app: 'messages', dev: main, title: NS.contactName(main, m.from), x: body, localeKey:m.localeKey, chatFull:m.chatFull, chatCount:m.chatCount, chatIndex:m.chatIndex, go: { dev: main, app: 'messages', r: { v: 'conv', id: lc.id } }, sound: true, msg: true });
          else NS.notify({ app: 'evidence', title: NS.char(m.from).name, x: body, localeKey:m.localeKey, chatFull:m.chatFull, chatCount:m.chatCount, chatIndex:m.chatIndex, go: { app: 'evidence', thread: thread }, live: true, sound: true });
        }
      }
    } else if (m.from === 'me' && NS.ui && NS.ui.sound && !m.silent) { NS.ui.sound('sent'); }
    NS.save(); NS.emit('thread', thread);
  };

  /* ---------- notifications ---------- */
  NS.notify = function (n) {
    n.id = n.id || NS.uid('n'); n.t = n.t || NS.caseNow(); n.at = Date.now();
    if (NS.S.notifs.some(function (x) { return x.id === n.id; })) return;
    NS.S.notifs.unshift(n);
    if (NS.S.notifs.length > 80) NS.S.notifs.length = 80;
    NS.save();
    if (NS.ui && NS.ui.banner) NS.ui.banner(n);
    NS.emit('notif', n);
  };

  /* ---------- actions & events ---------- */
  // Keep the rest of the exchange with its unsent line. Switching phones, closing
  // a sheet or restoring the save can never stand in for tapping that line.
  NS.prepareReplies = function (actions, source) {
    // Preserve the record key on queued, split and restored messages. Leave
    // canonical event objects untouched, including in the Writer.
    if(NS.catalog)actions=actions.map(function(a){
      const key=a.localeKey||NS.catalog.key(a,a.sys?'sys':'x');
      return key ? Object.assign({},a,{localeKey:key}) : a;
    });
    var index = actions.findIndex(function (a) { return a.me && !a.confirmed; });
    if (index < 0) return actions;
    var action = actions[index];
    var remaining = actions.slice(index + 1);
    // A previous release queued split bubbles before it had a player-controlled outbox.
    // Authorize only the remaining parts of this same line when the player chooses it.
    if (action.chatCount > 1 && !action.chatFinal) {
      var base = String(action.id || '').replace(/__p\d+$/, '');
      for (var i = 0; i < remaining.length; i++) {
        var next = remaining[i];
        if (next.me !== action.me || next.chatFull !== action.chatFull || next.chatCount !== action.chatCount ||
            next.chatIndex !== action.chatIndex + i + 1 || String(next.id || '').replace(/__p\d+$/, '') !== base) break;
        remaining[i] = Object.assign({}, next, { confirmed: true });
        if (next.chatFinal) break;
      }
    }
    return actions.slice(0, index).concat({
      d: action.d || 0,
      offerReply: { thread: action.me, source: source || 'conversation',
        line: Object.assign({}, action, { d: 0, confirmed: true }), rest: remaining }
    });
  };
  function offerReply(draft) {
    if (draft.line.unless && NS.okReal(draft.line.unless)) return;
    var id = 'reply_' + NS.uid();
    NS.S.replyDrafts[id] = draft;
    if (NS.ui && NS.ui.viewingThread && NS.ui.viewingThread() === draft.thread) return;
    var conv = NS.liveConv(draft.thread);
    NS.notify({ id: id, app: 'messages', title: 'Messages', x: 'A reply is ready on your work phone.',
      go: conv ? { dev: NS.mainDev(), app: 'messages', r: { v: 'conv', id: conv.id } } : { app: 'evidence', thread: draft.thread },
      live: true, silent: true });
  }
  // `unless` on a reply: once that condition holds the moment has passed (Seokjin has already reported on the
  // phone he was about to mention), so the unsent line and the answer that depends on it are dropped.
  function dropStaleReplies() {
    Object.keys(NS.S.replyDrafts || {}).forEach(function (id) {
      var line = NS.S.replyDrafts[id].line;
      if (!line || !line.unless || !NS.okReal(line.unless)) return;
      delete NS.S.replyDrafts[id];
      NS.S.notifs = NS.S.notifs.filter(function (n) { return n.id !== id; });
    });
  }
  NS.sendReplyDraft = function (id, index) {
    var draft = NS.S.replyDrafts[id];
    if (!draft || index !== 0 || NS.S.active !== NS.mainDev()) return false;
    delete NS.S.replyDrafts[id];
    NS.S.notifs = NS.S.notifs.filter(function (n) { return n.id !== id; });
    NS.runActions([draft.line].concat(draft.rest), draft.source);
    NS.save(); NS.emit('change');
    return true;
  };
  NS.runActions = function (acts, srcId) {
    if (!acts || !acts.length) return;
    var due = Date.now(), mult = window.NS_FAST || 1;
    NS.prepareReplies(acts, srcId).forEach(function (a, i) {
      due += (a.d || 0) * 1000 * mult;
      NS.S.pending.push({ src: srcId || 'x', i: i, a: a, due: due });
    });
    NS.save(); tick();
  };
  function doAction(a) {
    if (a.offerReply) offerReply(a.offerReply);
    if (a.msg) {
      NS.pushThread(a.msg, { id: a.id, from: a.msg, localeKey:a.localeKey, x: a.x, img: a.img, att: a.att, doc: a.doc, aud: a.aud, silent: a.silent });
    }
    if (a.me) NS.pushThread(a.me, { id: a.id, localeKey:a.localeKey, from: 'me', x: a.x, img: a.img, doc: a.doc });
    if (a.sys) NS.pushThread(a.thread || 'namjoon', { id: a.id, from: 'sys', localeKey:a.localeKey, x: a.sys, silent: true });
    if (a.flag) [].concat(a.flag).forEach(function (f) { NS.flag(f); });
    if (a.unflag) [].concat(a.unflag).forEach(function (f) { NS.unflag(f); });
    if (a.clock && a.clock > NS.caseNow()) NS.setClock(a.clock);
    if (a.device) {
      var dv = NS.dev(a.device), added = !NS.has('dev:' + a.device);
      NS.flag('dev:' + a.device);
      NS.D(a.device).auth = true;
      if (added) NS.notify({ app: 'evidence', title: a.title || 'Evidence', x: (a.x || (dv.label || 'A device') + ' has been added to the case.'), go: { dev: a.device }, live: true, sound: true, kind: 'device' });
    }
    if (a.notify) { var n = NS.clone(a.notify); n.live = n.live !== false; n.sound = true; NS.notify(n); }
    if (a.call) { if (NS.ui && NS.ui.incomingCall) NS.ui.incomingCall(a.call); }
    if (a.ending) { NS.S.ending = a.ending; NS.flag('ending:' + a.ending); }
    if (a.phase !== undefined) { NS.S.phase = a.phase; NS.flag('phase:' + a.phase); }
    NS.emit('action', a);
  }
  function tick() {
    if (!NS.S || !NS.S.pending.length) return;
    var now = Date.now(), ran = false;
    NS.S.pending.sort(function (a, b) { return a.due - b.due; });
    while (NS.S.pending.length && NS.S.pending[0].due <= now) {
      var p = NS.S.pending.shift();
      try { doAction(p.a); } catch (e) { console.error('action failed', e); }
      ran = true;
      break; // one action per tick keeps messages paced
    }
    if (ran) { NS.save(); NS.emit('change'); }
  }
  NS.tick = tick;
  NS.typingFor = function (thread) {
    if (!NS.S) return false;
    var now = Date.now();
    return NS.S.pending.some(function (p) { return p.a.msg === thread && p.due - now < 3500 && p.due - now > -1000; });
  };
  NS.checkEvents = function () {
    if (!NS.S || !NS.ST) return;
    dropStaleReplies();
    var changed = true, guard = 0;
    while (changed && guard++ < 50) {
      changed = false;
      NS.list('events').sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (ev) {
        if (NS.S.fired[ev.id]) return;
        if (ev.disabled) return;
        if (!NS.okReal(ev.when)) return;
        NS.S.fired[ev.id] = Date.now();
        NS.S.flags['ev:' + ev.id] = Date.now();
        NS.runActions(ev.do || [], ev.id);
        changed = true;
      });
    }
    NS.save(); NS.emit('change');
  };
  /* events always use real conditions, even in author "show everything" preview */
  NS.okReal = function (req) { var p = NS.preview.all; NS.preview.all = false; try { return NS.ok(req); } finally { NS.preview.all = p; } };

  /* ---------- requests (investigative submissions) ---------- */
  NS.requestsVisible = function () {
    return NS.list('requests', function (r) { return NS.okReal(r.req) && !NS.S.reqDone[r.id]; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  };
  NS.requestProof = function (r, keys) {
    var selected = new Set(keys);
    var met = (r.groups || []).map(function (g) { return g.any.some(function (key) { return selected.has(key); }); });
    var paired = !r.proofPairs || r.proofPairs.some(function (pair) {
      return pair.every(function (key) { return selected.has(key); });
    });
    return { met: met, paired: paired, ok: met.every(Boolean) && paired && selected.size >= (r.min || 1) };
  };
  // Keep the original bookmark and record only successful, relevant submissions.
  NS.requestAccepts = function(r,k) {
    return (r.groups||[]).some(g=>(g.any||[]).includes(k)) || (r.proofPairs||[]).some(p=>p.includes(k));
  };
  NS.markEvidenceUsed = function(k,context) {
    var used=NS.S.evidenceUsed||(NS.S.evidenceUsed={});
    if(!used[k])used[k]={};
    used[k][context]=true;
  };
  /* addendum-rule:start */
  // One eligibility rule for interview supplements, shared by the Interview Room and the evidence colours.
  NS.addendumAsked = function(iv,a){ var st=NS.S.iv&&NS.S.iv[iv.id]; return !!(st&&st.addenda&&st.addenda[a.id]); };
  NS.addendumSourcesMet = function(a,extra){ return (a.sources||[]).every(g=>g.some(key=>key===extra||NS.S.savedOrder.indexOf(key)>=0)); };
  NS.addendumReady = function(iv,a){ return !NS.addendumAsked(iv,a)&&(!a.req||NS.okReal(a.req))&&NS.addendumSourcesMet(a); };
  NS.addendumOpen = function(iv,a){ var st=NS.S.iv&&NS.S.iv[iv.id]; return !!(st&&st.done&&!st.paused&&NS.has('iv:'+iv.id)&&!NS.addendumAsked(iv,a)&&(!a.req||NS.okReal(a.req))); };
  /* addendum-rule:end */
  NS.evidenceStatus = function(k,requestId,interviewId) {
    var info=NS.itemInfo(k);
    if(!info||info.optional)return 'red';
    var active=false,future=false;
    NS.list('requests').forEach(r=>{
      if(NS.S.reqDone[r.id]||!NS.requestAccepts(r,k))return;
      if(NS.okReal(r.req)&&(!requestId||requestId===r.id)&&!interviewId)active=true;
      else future=true;
    });
    NS.list('interviews').forEach(iv=>{
      var st=NS.S.iv[iv.id];
      (iv.steps||[]).forEach((step,i)=>{
        if(step.type!=='press'||!(step.accept||[]).includes(k)||st?.broke?.[step.id]||NS.has('iv:'+iv.id))return;
        if(!requestId&&(!interviewId||interviewId===iv.id)&&NS.okReal(iv.req)&&st&&st.s===i&&!st.done&&!st.paused&&!st.confrontation)active=true;
        else future=true;
      });
    });
    // Optional follow-up supplements (addenda): green only when saving this exhibit opens one now.
    NS.list('interviews').forEach(iv=>{
      (iv.addenda||[]).forEach(a=>{
        if(!(a.sources||[]).some(g=>g.includes(k))||NS.addendumAsked(iv,a))return;
        if(!requestId&&(!interviewId||interviewId===iv.id)&&NS.addendumOpen(iv,a)&&NS.addendumSourcesMet(a,k))active=true;
        else future=true;
      });
    });
    var d=NS.rec('deduction','main');
    if(d&&!NS.S.deduction.done&&(d.steps||[]).some(x=>x.type==='evidence'&&(x.any||[]).includes(k)))future=true;
    if(active)return 'green';
    if(future)return 'orange';
    if(NS.S.evidenceUsed?.[k])return 'used';
    return 'red';
  };
  NS.evidenceBadge = function(k,requestId,interviewId) {
    var status=NS.evidenceStatus(k,requestId,interviewId);
    var labels={green:['Ready to submit','Prête à envoyer'],orange:['Potentially useful later','Potentiellement utile plus tard'],red:['Not relevant to submissions','Non pertinente pour les envois'],used:['Used evidence','Preuve utilisée']};
    // Colours live in glass.css (.evst-*), so light and dark mode stay consistent.
    return '<small class="evst evst-'+status+'"><span aria-hidden="true">●</span>'+labels[status][NS.language()==='fr'?1:0]+'</small>';
  };
  NS.submitRequest = function (rid, keys) {
    var r = NS.rec('requests', rid);
    if (!r || NS.S.reqDone[rid] || !NS.okReal(r.req)) return { ok: false };
    var groups = r.groups || [];
    var proof = NS.requestProof(r, keys.filter(function (key) {
      return NS.isSaved(key) && (!key.startsWith('audio:') || NS.has('heard:' + key.slice(6)));
    }));
    var met = proof.met, ok = proof.ok;
    NS.S.reqTries[rid] = (NS.S.reqTries[rid] || 0) + 1;
    if (ok) {
      keys.filter(k=>NS.isSaved(k)&&NS.requestAccepts(r,k)&&(!k.startsWith('audio:')||NS.has('heard:'+k.slice(6)))).forEach(k=>NS.markEvidenceUsed(k,'req:'+rid));
      NS.S.reqDone[rid] = Date.now();
      NS.advanceClock(NS.CASE_MINUTES.report);
      NS.flag('req:' + rid);
      NS.runActions(r.success || [], 'req:' + rid);
    } else {
      var good = groups.filter(function (g, i) { return met[i]; }).map(function (g) { return g.label; });
      var miss = groups.filter(function (g, i) { return !met[i]; }).map(function (g) { return g.label; });
      var txt = met.every(Boolean) && !proof.paired ? r.pairFeedback : r.fail || '';
      NS.S.reqFb = NS.S.reqFb || {};
      NS.S.reqFb[rid] = { good: good, miss: miss, x: txt, at: Date.now() };
    }
    NS.save(); NS.emit('change');
    return { ok: ok, met: met };
  };

  /* ---------- dialogue choices ---------- */
  NS.dialoguesFor = function (thread) {
    var choices = NS.list('dialogues', function (d) { return (d.thread || 'namjoon') === thread && NS.S.chosen[d.id] === undefined && NS.okReal(d.req); }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var drafts = Object.entries(NS.S.replyDrafts || {}).filter(function (entry) { return entry[1].thread === thread; });
    if (!drafts.length) return choices;
    var first = drafts[0];
    return [{ id: first[0], head: 'Send a reply', thread: thread, opts: [{ label: first[1].line.chatFull || first[1].line.x, localeKey:first[1].line.localeKey }] }];
  };
  NS.choose = function (did, idx) {
    if (NS.S.replyDrafts[did]) { NS.sendReplyDraft(did, idx); return; }
    var d = NS.rec('dialogues', did); if (!d || !NS.okReal(d.req) || NS.S.chosen[did] !== undefined) return;
    var o = (d.opts || [])[idx]; if (!o || !NS.okReal(o.req)) return;
    NS.S.chosen[did] = idx;
    if (!o.silent) NS.pushThread(d.thread || 'namjoon', { from: 'me', x: o.say || o.label, localeKey:NS.catalog?.key(o,o.say?'say':'label') });
    NS.flag('c:' + did); NS.flag('c:' + did + ':' + idx);
    if (o.flag) [].concat(o.flag).forEach(function (f) { NS.flag(f); });
    NS.runActions(o.then || [], 'dlg:' + did);
  };

  /* ---------- hints ---------- */
  NS.currentHint = function () {
    var hs = NS.list('hints').sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    for (var i = 0; i < hs.length; i++) { var h = hs[i]; if (NS.okReal(h.req) && !(h.until && NS.okReal(h.until))) return h; }
    return null;
  };
  /* returns the hints revealed so far for the current snag; more=true reveals the next one */
  NS.askHint = function (more) {
    var h = NS.currentHint();
    if (!h) return { none: true, shown: [] };
    var steps = h.steps || [];
    var step = NS.S.hintStep[h.id] || 0;
    if (more || step === 0) step = Math.min(step + 1, steps.length);
    NS.S.hintStep[h.id] = step; NS.flag('hint:' + h.id); NS.save();
    return { id: h.id, shown: steps.slice(0, step), total: steps.length };
  };

  /* ---------- deduction ---------- */
  NS.checkAnswerText = function (q, val) {
    var v = NS.norm(val);
    var hits = (q.answers || []).some(function (a) { return v === NS.norm(a) || (v.length > 3 && v.indexOf(NS.norm(a)) >= 0); });
    return hits;
  };

  /* ---------- open/view hooks from apps ---------- */
  NS.viewed = function (table, id) { NS.flag('view:' + id); };
  NS.searched = function (q) {
    var n = NS.norm(NS.catalog?NS.canonicalQuery(q):q); if (!n) return;
    var kws = {};
    NS.list('web').forEach(function (w) { (w.kw || []).forEach(function (k) { kws[NS.norm(k)] = 1; }); });
    (NS.M.searchKeywords || []).forEach(function (k) { kws[NS.norm(k)] = 1; });
    // General results can be fuzzy. A hidden page needs its full search
    // phrase, so searching for a scholarship alone never implies a death.
    const gates=new Set();
    NS.list('web').filter(w=>w.hidden).forEach(w=>String(w.req||'').split('|').forEach(clause=>{
      if(clause.startsWith('search:'))gates.add(NS.norm(clause.slice(7)));
    }));
    for (var k in kws) if (k && (gates.has(k) ? (' '+n+' ').includes(' '+k+' ') :
        n === k || n.indexOf(k) >= 0 || (k.indexOf(n) >= 0 && n.length >= 4))) NS.flag('search:' + k);
  };

  /* ---------- solver: simulate a perfect player to check progression ---------- */
  NS.solve = function (opts) {
    opts = opts || {};
    var realS = NS.S, realPrev = NS.preview.all;
    NS.preview.all = false;
    var S = NS.freshState(); NS.S = S;
    var log = [], seen = {}, seenAt = {};
    var keysAvail = {};
    var stopped = false;
    function f(x) { if (stopped) return false; if (!S.flags[x]) { S.flags[x] = 1; if (opts.stopAt && x === opts.stopAt) stopped = true; return true; } return false; }
    function okR(r) { return NS.ok(r); }
    var start = NS.M.startDevice || 'jimin';
    var steps = 0, changed = true;
    var devVis = function (id) { return id === start || S.flags['dev:' + id]; };
    f('introDone');
    try {
      while (changed && !stopped && steps++ < 400) {
        changed = false;
        var nd = NS.list('devices');
        nd.forEach(function (d) { if (devVis(d.id) && f('in:' + d.id)) { changed = true; log.push('Unlock ' + d.id); } });
        var inDev = function (dv) { if (!dv || dv === 'evidence') return true; if (dv === 'world') return false; if (Array.isArray(dv)) return dv.some(function (x) { return S.flags['in:' + x]; }); return !!S.flags['in:' + dv]; };
        NS.list('convs').forEach(function (c) {
          var devs = c.devices || [];
          devs.forEach(function (dv) {
            if (!S.flags['in:' + dv]) return;
            if (!NS.visible(c, dv)) return;
            if (c.deletedOn && c.recoverReq && c.recoverReq[dv] && f(c.recoverReq[dv])) changed = true;  /* the player recovers it */
            if (c.folder && c.folder[dv] === 'deleted' && c.recoverReq && c.recoverReq[dv] && !okR(c.recoverReq[dv])) return;
            if (c.withheld && c.withheld[dv] !== undefined && !okR(c.withheld[dv])) return;
            if (f('read:' + c.id)) changed = true;
            seen['convs/' + c.id] = 1;
            (c.msgs || []).forEach(function (m) {
              if (m.req && !okR(m.req)) return;
              if (!NS.timeOk(m.t, dv)) return;
              if (m.hide && m.hide.indexOf(dv) >= 0) return;
              if (m.del && m.del.indexOf(dv) >= 0 && !(m.delReq && okR(m.delReq))) return;
              var k = 'm:' + c.id + ':' + m.id; keysAvail[k] = 1;
              if (f('saved:' + k)) changed = true;
            });
            if (c.draft && c.draft[dv] && okR(c.draftReq)) { if (f('view:draft:' + c.id)) changed = true; }
          });
        });
        ['photos', 'notes', 'mails', 'docs', 'web', 'cal', 'audio', 'calls', 'posts', 'contacts'].forEach(function (t) {
          NS.list(t).forEach(function (r) {
            if (t !== 'web' && t !== 'posts' && !inDev(r.device)) return;
            if ((t === 'photos' || t === 'audio' || t === 'notes') && r.deleted && !(r.delReq && okR(r.delReq))) return;
            if (t === 'photos' && r.hidden) { var hdv = NS.dev(r.device); if (!okR(hdv.hiddenReq || 'never')) return; }
            if (t === 'docs' && r.device === 'evidence') { }
            if (!NS.visible(r)) return;
            if (t === 'posts' && r.deleted && !(r.delReq && okR(r.delReq))) return;
            if (t === 'web' && r.kw && r.kw.length && r.hidden) { r.kw.forEach(function (k) { if (f('search:' + NS.norm(k))) changed = true; }); }
            if (!seen[t + '/' + r.id]) seenAt[t + '/' + r.id] = S.clock.t;
            seen[t + '/' + r.id] = 1;
            if (f('view:' + r.id)) changed = true;
            if (t === 'audio' && f('heard:' + r.id)) changed = true;
            if (t === 'notes' && r.lock && f('solved:' + r.id)) changed = true;
            if (t === 'mails') (r.att || []).forEach(function (a) { var p2 = String(a).split(':'); var tb = { d: 'docs', p: 'photos', a: 'audio' }[p2[0]]; if (!tb || !NS.rec(tb, p2[1]) || !NS.visible(NS.rec(tb,p2[1]), r.device)) return; if (f('view:' + p2[1])) changed = true; keysAvail[tb + ':' + p2[1]] = 1; if (f('saved:' + tb + ':' + p2[1])) changed = true; seen[tb + '/' + p2[1]] = 1; });
            var k = t + ':' + r.id; keysAvail[k] = 1;
            if (f('saved:' + k)) changed = true;
          });
        });
        /* search keywords are always typeable */
        NS.list('web').forEach(function (w) { (w.kw || []).forEach(function (k) { if (f('search:' + NS.norm(k))) changed = true; }); });
        (NS.M.searchKeywords || []).forEach(function (k) { if (f('search:' + NS.norm(k))) changed = true; });
        // A simulated investigator returns from an unlocked forensic phone after reviewing its records.
        if (S.flags['in:jimin'] && f('returned:jimin')) changed = true;
        /* events (instant) */
        NS.list('events').forEach(function (ev) {
          if (S.fired[ev.id] || ev.disabled || !okR(ev.when)) return;
          S.fired[ev.id] = 1; f('ev:' + ev.id); changed = true; log.push('Event ' + ev.id);
          applyActs(ev.do);
        });
        /* thread messages saveable */
        for (var th in S.threads) S.threads[th].forEach(function (m) { var k = 't:' + m.id; if (!keysAvail[k]) { keysAvail[k] = 1; f('saved:' + k); changed = true; } });
        /* follow-ups: a perfect investigator presents discovered evidence to every contradiction */
        NS.list('interviews').forEach(function (iv) {
          if (S.flags['iv:' + iv.id] || !okR(iv.req)) return;
          var presses = (iv.steps || []).filter(function (st) { return st.type === 'press'; });
          if (presses.every(function (st) { return (st.accept || []).some(function (k) { return keysAvail[k]; }); }) && f('iv:' + iv.id)) { changed = true; log.push('Interview ' + iv.id); }
        });
        /* requests */
        NS.list('requests').forEach(function (r) {
          if (S.reqDone[r.id] || !okR(r.req)) return;
          var good = NS.requestProof(r, Object.keys(keysAvail)).ok;
          if (good) { S.reqDone[r.id] = 1; f('req:' + r.id); changed = true; log.push('Request ' + r.id); applyActs(r.success); }
        });
        /* dialogues: take canonical / first option */
        NS.list('dialogues').forEach(function (d) {
          if (S.chosen[d.id] !== undefined || !okR(d.req)) return;
          var idx = -1, order = (opts.leadOrder || (opts.firstLead === 'yoongi' ? ['yoongi', 'photo', 'tae', 'hoseok'] : ['photo', 'yoongi', 'tae', 'hoseok'])).concat(opts.round2 || ['jae', 'mingyu']);
          var shown = (d.opts || []).map(function (o, i) { return NS.okReal(o.req) ? i : -1; }).filter(function (i) { return i >= 0; });
          if (shown.some(function (i) { return d.opts[i].lead; })) {
            order.some(function (lead) { return shown.some(function (i) { if (d.opts[i].lead !== lead) return false; idx = i; return true; }); });
          }
          if (idx < 0) shown.forEach(function (i) { if (opts.path === 'alt' ? d.opts[i].alt : d.opts[i].canon) idx = i; });
          if (idx < 0) idx = shown.length ? shown[0] : 0;
          var o = (d.opts || [])[idx]; if (!o || !NS.okReal(o.req)) return;
          S.chosen[d.id] = idx; f('c:' + d.id); f('c:' + d.id + ':' + idx); if (o.flag) [].concat(o.flag).forEach(f);
          changed = true; log.push('Choice ' + d.id + ' → ' + (o.label || idx)); applyActs(o.then);
        });
        /* deduction */
        var dd = NS.rec('deduction', 'main');
        if (dd && !S.flags['deduced'] && okR(dd.req)) {
          var evOk = (dd.steps || []).filter(function (s) { return s.type === 'evidence'; }).every(function (s) { return (s.any || []).some(function (k) { return keysAvail[k]; }); });
          if (evOk) { f('deduced'); changed = true; log.push('Deduction solved'); applyActs(dd.success); }
        }
      }
    } finally { NS.S = realS; NS.preview.all = realPrev; }
    function applyActs(acts) {
      (acts || []).forEach(function (a) {
        if (a.flag) [].concat(a.flag).forEach(f);
        if (a.device) f('dev:' + a.device);
        if (a.phase !== undefined) f('phase:' + a.phase);
        if (a.ending) f('ending:' + a.ending);
        if (a.msg && a.id) { (S.threads[a.msg] = S.threads[a.msg] || []).push({ id: a.id }); }
        if (a.me && a.id) { (S.threads[a.me] = S.threads[a.me] || []).push({ id: a.id }); }
        if (a.clock && a.clock > S.clock.t) S.clock = { t: a.clock, at: Date.now() };
      });
    }
    return { flags: S.flags, log: log, seen: seen, seenAt: seenAt, keys: keysAvail, steps: steps };
  };

  /* ---------- obfuscated story payload ---------- */
  NS.decodeStory = function (arr) {
    var key = 'hanseong-roof-0211';
    var story = {};
    arr.forEach(function (row) {
      var bin = atob(row.x), out = '';
      for (var i = 0; i < bin.length; i++) out += String.fromCharCode(bin.charCodeAt(i) ^ key.charCodeAt(i % key.length));
      var rec = JSON.parse(decodeURIComponent(escape(out)));
      var p = row.k.indexOf('/'), t = row.k.slice(0, p), id = row.k.slice(p + 1);
      (story[t] = story[t] || {})[id] = rec;
    });
    return story;
  };

  setInterval(function () { try { tick(); } catch (e) { console.error(e); } }, 450);
})();

