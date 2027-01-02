
/* studio.js — Story Studio: protected author interface.
   Opens only when the platform says the viewer can edit this artifact (owner/editor).
   Edits are drafts in this browser until "Publish" writes them to the shared database. */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, $ = NS.$, $$ = NS.$$;
  var ST = NS.studio = {};
  var DRAFT_KEY = 'nsfp_studio_draft';
  var state = { sec: 'overview', table: null, id: null, tab: 'form', q: '', dev: '' };
  var root;

  /* ---------------- schema ---------------- */
  var CHAR = 'char', DEV = 'dev', DEVS = 'devs', CHARS = 'chars';
  var F = {
    characters: [['name', 'text'], ['full', 'text'], ['age', 'text'], ['role', 'text'], ['bio', 'area'], ['color', 'color'], ['portrait', 'image', 'Official portrait: board, dossiers, interviews and phone selection'], ['avatar', 'image', 'Default picture inside the phones'], ['emoji', 'text'], ['known', 'cond', 'When the player can flag this person manually']],
    devices: [['label', 'text'], ['owner', CHAR], ['short', 'text'], ['source', 'text'], ['sub', 'text'], ['model', 'text'], ['os', 'text'], ['passcode', 'text', 'Leave empty for no passcode'], ['passHint', 'text', 'Shown after three wrong tries'], ['theme', ['light', 'dark', 'auto']], ['battery', 'num'], ['now', 'date', 'Frozen “now” for relative dates on this device'], ['wallpaper', 'json', '{ "photo": "p_id" } or { "img": "url" } or { "css": "gradient" }'], ['apps', 'json'], ['home', 'json', 'Pages of app ids, widgets and folders'], ['dock', 'json'], ['contacts', 'json', 'Display names on this device, by character id'], ['restricted', 'json', '{ appId: "message shown instead" }'], ['lock', 'json', 'Lock-screen notifications'], ['hiddenReq', 'cond', 'When the Hidden photo album opens'], ['backup', 'text'], ['aboutNote', 'text'], ['mailAccount', 'text'], ['signal', 'text'], ['carrier', 'text']],
    convs: [['avatar','image','Optional group picture'], ['devices', DEVS], ['members', CHARS], ['group', 'bool'], ['name', 'text', 'Group name'], ['msgs', 'msgs'], ['title', 'json', 'Optional: "Name" or { deviceId: "Name" }'], ['app', ['messages', 'glimpse', 'chirp']], ['sms', 'bool', 'Green bubbles'], ['req', 'cond'], ['folder', 'json', '{ deviceId: "archived" | "deleted" }'], ['recoverReq', 'json', '{ deviceId: "flag" } — when a deleted conversation is recovered'], ['deletedOn', 'date', 'If set, the player recovers it from Recently Deleted'], ['withheld', 'json', '{ deviceId: "flag" } — shows a locked row until the flag'], ['unread', 'json', '{ deviceId: count }'], ['pin', 'json'], ['receipt', 'json', '{ deviceId: "Read 9:14 PM" }'], ['note', 'area']],
    calls: [['device', DEV], ['who', CHAR], ['t', 'date'], ['dir', ['in', 'out', 'missed']], ['dur', 'num', 'seconds'], ['count', 'num'], ['vm', 'text', 'audio id of a voicemail'], ['kind', 'text'], ['number', 'text'], ['note', 'text'], ['fresh', 'bool', 'counts toward the badge'], ['req', 'cond']],
    audio: [['device', 'devx'], ['kind', ['memo', 'voicemail', 'interview', 'call']], ['title', 'text'], ['who', CHAR], ['t', 'date'], ['place', 'text'], ['dur', 'num', 'seconds (empty = from subtitles)'], ['src', 'audio', 'Audio file for this recording. Readers can also open its transcript.'], ['desc', 'text'], ['subHead', 'text'], ['req', 'cond'], ['deleted', 'bool'], ['delReq', 'cond'], ['lines', 'lines']],
    photos: [['device', 'devx'], ['t', 'date'], ['cap', 'text'], ['place', 'text'], ['alt', 'area', 'Describe the picture (accessibility, and the only way some players will “see” it)'], ['src', 'image', 'Upload a real photo, or leave empty to use the drawn scene'], ['gen', 'gen'], ['albums', 'json'], ['hidden', 'bool'], ['shot', 'bool', 'Screenshot'], ['deleted', 'bool'], ['delReq', 'cond'], ['req', 'cond'], ['meta', 'json']],
    notes: [['device', DEV], ['title', 'text'], ['t', 'date'], ['created', 'date'], ['folder', 'text'], ['pinned', 'bool'], ['lock', 'json', '{ "pw": ["password"], "hint": "…", "help": ["pointer shown on “Forgot password?”", "second pointer"] }'], ['deleted', 'bool'], ['delReq', 'cond'], ['req', 'cond'], ['body', 'md']],
    mails: [['device', DEV], ['from', 'text'], ['fromName', 'text'], ['fromChar', CHAR], ['to', 'text'], ['toName', 'text'], ['subj', 'text'], ['t', 'date'], ['box', ['inbox', 'sent', 'archive', 'recovered']], ['unread', 'bool'], ['att', 'json', '["d:docId", "p:photoId", "a:audioId"]'], ['req', 'cond'], ['body', 'md']],
    docs: [['device', 'devx'], ['title', 'text'], ['folder', 'text'], ['org', 'text'], ['ref', 'text'], ['kind', 'text'], ['t', 'date'], ['conf', 'text', 'Red banner, e.g. CONFIDENTIAL'], ['req', 'cond'], ['imgs', 'json'], ['audio', 'json'], ['body', 'md']],
    web: [['site', 'text'], ['url', 'text'], ['style', ['news', 'school', 'archive', 'board', 'police']], ['title', 'text'], ['by', 'text'], ['kicker', 'text'], ['section', 'text'], ['t', 'date'], ['archived', 'text', 'date, shows an “archived snapshot” banner'], ['hidden', 'bool', 'Only findable by searching'], ['kw', 'json', 'Search keywords'], ['req', 'cond'], ['img', 'text', 'photo id'], ['fav', 'json'], ['hist', 'json'], ['tabs', 'json'], ['body', 'md']],
    cal: [['device', DEV], ['title', 'text'], ['start', 'date'], ['end', 'date'], ['allDay', 'bool'], ['place', 'text'], ['color', 'color'], ['notes', 'area'], ['req', 'cond']],
    profiles: [['avatar','image'], ['app', ['glimpse', 'chirp']], ['char', CHAR], ['handle', 'text'], ['name', 'text'], ['bio', 'area'], ['private', 'bool'], ['verified', 'bool', 'Shows a check mark'], ['followers', 'num'], ['following', 'json'], ['followingCount', 'num'], ['joined', 'date', 'X: date shown as “Joined”'], ['loc', 'text', 'X: location'], ['url', 'text', 'X: link in bio'], ['banner', 'image', 'X: header picture'], ['req', 'cond']],
    posts: [['app', ['glimpse', 'chirp']], ['by', 'text', 'profile id'], ['t', 'date'], ['x', 'area'], ['imgs', 'json'], ['likes', 'num'], ['story', 'bool'], ['hl', 'text', 'highlight name (stories)'], ['place', 'text'], ['archived', 'bool'], ['deleted', 'bool'], ['delReq', 'cond'], ['req', 'cond'], ['replyTo', 'text'], ['quote', 'text'], ['reposts', 'num'], ['views', 'num'], ['cmts', 'json']],
    playlists: [['device', DEV], ['title', 'text'], ['description', 'area'], ['fr', 'json'], ['t', 'date'], ['color', 'color'], ['cover', 'image'], ['collaborators', CHARS], ['tracks', 'json'], ['req', 'cond']],
    listening: [['device', DEV], ['profileName', 'text'], ['avatar', 'image'], ['liked', 'json'], ['recent', 'json'], ['req', 'cond']],
    reddit: [['name', 'text'], ['description', 'area'], ['banner', 'image'], ['avatar', 'image'], ['users', 'json'], ['rules', 'json'], ['fr', 'json']],
    rposts: [['by', 'text'], ['title', 'text'], ['body', 'area'], ['image', 'image'], ['mod', 'bool'], ['fr', 'json'], ['t', 'date'], ['score', 'num'], ['flair', ['News', 'Discussion', 'Theory', 'Megathread', 'Mod']], ['req', 'cond'], ['cites', 'json'], ['rel', ['accurate', 'partial', 'misread', 'rumour', 'false', 'irrelevant']], ['verifiedBy', 'json'], ['disprovedBy', 'json'], ['authorNote', 'area'], ['comments', 'json', 'Keep existing comment IDs stable. Nest a reply with its parent comment ID.']],
    contacts: [['avatar','image'], ['device', DEV], ['char', CHAR], ['name', 'text'], ['phone', 'text'], ['email', 'text'], ['birthday', 'text'], ['company', 'text'], ['note', 'area'], ['req', 'cond']],
    requests: [['title', 'text'], ['order', 'num'], ['req', 'cond', 'When the lead appears in the notebook'], ['ask', 'area'], ['brief', 'md'], ['sendText', 'text'], ['groups', 'json', '[{ "label": "…", "any": ["m:conv:msg", "photos:id", …] }]'], ['proofPairs', 'json', 'Alternative sets of exhibits that corroborate the same claim'], ['pairFeedback', 'area', 'Feedback for unrelated exhibits'], ['fail', 'area', 'Optional custom reply on failure'], ['success', 'json', 'Actions (see Help)']],
    events: [['when', 'cond'], ['order', 'num'], ['disabled', 'bool'], ['do', 'json', 'Actions (see Help)']],
    dialogues: [['thread', ['namjoon', 'seokjin']], ['req', 'cond'], ['order', 'num'], ['head', 'text', 'Line above the reply buttons'], ['opts', 'json', '[{ "label": "…", "then": [actions], "canon": true, "silent": true (sends nothing), "req": condition (reply shown only when it holds), "lead": "photo" | "yoongi" | "tae" | "hoseok" (the suspect lead this reply opens) }]']],
    interviews: [['who', CHAR], ['title', 'text'], ['sub', 'text', 'Room, who is present'], ['req', 'cond'], ['order', 'num'], ['doc', 'text', 'Case file created when the outstanding topics are addressed'], ['addenda','json','Optional questions and groups of independent saved sources'], ['recording','text','Initial recording ID'], ['optional','bool','Outside the mandatory route'], ['pauseNote','text'], ['resumeLabel','text'], ['resume','json'], ['intro', 'json', '[{ "w": "sys" | "me" | person id, "x": "line" }]'], ['steps', 'json', 'ask: { "type": "ask", "qs": [{ "q": "question", "a": [lines], "req": condition (asked only once Seokjin knows it) }] } · press: { "type": "press", "id": "…", "claim": [lines], "accept": ["m:conv:msg", "docs:id"…], "ok": [lines], "press": [lines], "bad": "…", "skip": [lines], "help": ["pointer 1", "pointer 2"] }'], ['outro', 'json']],
    board: [['type', ['pin', 'link', 'slot']], ['char', CHAR], ['x', 'num', 'pin: 0–100 across'], ['y', 'num', 'pin: 0–100 down'], ['a', CHAR], ['b', CHAR], ['t', 'text', 'slot: time label'], ['label', 'text'], ['req', 'cond'], ['accept', 'json', 'evidence keys that prove it']],
    hints: [['req', 'cond'], ['until', 'cond'], ['order', 'num'], ['by', ['namjoon', 'seokjin']], ['steps', 'json', '["first nudge", "what to compare", "exact action"]']],
    poi: [['char', CHAR], ['section', ['poi', 'inv']], ['req', 'cond'], ['rel', 'text'], ['order', 'num'], ['lines', 'json', '[{ "k": "Heading", "x": "text", "req": "flag" }]']],
    timeline: [['t', 'date'], ['kind', ['fact', 'claim', 'speculation']], ['req', 'cond'], ['x', 'area']],
    endings: [['title', 'text'], ['sub', 'text'], ['body', 'area']],
    bible: [['title', 'text'], ['order', 'num'], ['body', 'md']],
    meta: [['title', 'text'], ['caseNo', 'text'], ['caseTitle', 'text'], ['caseLine', 'area'], ['caseStart', 'date'], ['startDevice', DEV], ['briefTitle', 'text'], ['briefCta', 'text'], ['brief', 'json'], ['warnIntro', 'area'], ['warnings', 'json'], ['fictionNote', 'area'], ['supportNote', 'area'], ['credits', 'area'], ['appNames', 'json'], ['threads', 'json'], ['phases', 'json'], ['searchKeywords', 'json']],
    deduction: [['req', 'cond'], ['title', 'text'], ['intro', 'area'], ['thread', 'text'], ['steps', 'json'], ['success', 'json']]
  };
  var GROUPS = [
    ['Story', [['meta', 'Meta & opening'], ['characters', 'Characters'], ['devices', 'Devices']]],
    ['Phone content', [['convs', 'Conversations'], ['calls', 'Calls'], ['audio', 'Audio & subtitles'], ['photos', 'Photos'], ['notes', 'Notes'], ['mails', 'Mail'], ['docs', 'Documents'], ['web', 'Web pages'], ['cal', 'Calendar'], ['contacts', 'Contacts'], ['profiles', 'Social profiles'], ['posts', 'Social posts'], ['playlists', 'Spotify playlists'], ['listening', 'Spotify listening'], ['reddit', 'Reddit community'], ['rposts', 'Reddit posts and comments']]],
    ['Investigation', [['requests', 'Leads'], ['events', 'Events'], ['dialogues', 'Dialogue'], ['interviews', 'Interviews'], ['board', 'Evidence board'], ['hints', 'Hints'], ['poi', 'People board'], ['timeline', 'Timeline'], ['deduction', 'Reconstruction'], ['endings', 'Endings']]]
  ];
  function label(t, r) {
    if (!r) return '';
    switch (t) {
      case 'characters': return r.full || r.name;
      case 'devices': return r.label;
      case 'convs': return (r.name || (r.members || []).map(function (m) { return (NS.char(m).name || m).split(' ').slice(-1)[0]; }).join(' · ')) + (r.app && r.app !== 'messages' ? ' (' + r.app + ')' : '');
      case 'calls': return (r.dir || '') + ' · ' + (r.who || '') + ' · ' + (r.t || '');
      case 'photos': return r.cap || r.alt || r.id;
      case 'mails': return r.subj;
      case 'posts': return (r.by || '') + ': ' + (r.x || '').slice(0, 60);
      case 'profiles': return '@' + r.handle;
      case 'contacts': return r.name;
      case 'timeline': return (r.t || '') + ' · ' + (r.x || '').slice(0, 60);
      case 'events': return r.id + ' ← ' + [].concat(r.when || []).join(' & ');
      case 'hints': return r.id + ' · ' + [].concat(r.req || []).join(' & ');
      case 'poi': return (r.char || '') + ' · ' + (r.rel || '');
      case 'dialogues': return r.id + ' · ' + (r.thread || '');
      default: return r.title || r.name || r.id;
    }
  }
  function sub(t, r) {
    var d = r.device || (r.devices || []).join(', ');
    var bits = [r.id];
    if (d) bits.push(Array.isArray(d) ? d.join(', ') : d);
    if (r.t) bits.push(r.t.replace('T', ' '));
    if (r.req) bits.push('req: ' + [].concat(r.req).join(' & '));
    return bits.join(' · ');
  }

  /* ---------------- draft store ---------------- */
  function saveDraft() { if (NS.author.local) NS.author.store(NS.DRAFT).catch(()=>alertBox('The browser could not keep this draft. Export reader HTML before closing this tab.'));
    else NS.lsSet(DRAFT_KEY, JSON.stringify(NS.DRAFT)); NS.mergeStory(); refreshPhone(); updateCounts(); }
  function putRec(t, id, rec) { Object.assign(NS.DRAFT, NS.linkProfileAvatarEdits({[t + '/' + id]:rec})); saveDraft(); }
  function delRec(t, id) { NS.DRAFT[t + '/' + id] = { __deleted: true }; saveDraft(); }
  function status(t, id) { var k = t + '/' + id; if (NS.DRAFT[k]) return NS.DRAFT[k].__deleted ? 'del' : 'draft'; if (NS.PUB[k]) return 'pub'; return ''; }
  function refreshPhone() { try { if (NS.ui && NS.ui.renderAll && NS.S) { var D = NS.D(); if (D.app) NS.ui.rerender(); else NS.ui.renderAll(); } } catch (e) { console.error(e); } }

  function toast(t) { var el = $('.st-toast'); if (!el) { el = document.createElement('div'); el.className = 'st-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('on'); }, 2200); }
  function modal(html, after) {
    var m = document.createElement('div'); m.className = 'st-modal'; m.innerHTML = '<div class="box">' + html + '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
    if (after) after(m);
    return m;
  }
  function confirmBox(title, text, okLabel, fn) {
    modal('<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="st-row" style="justify-content:flex-end"><button class="st-btn" data-close>Cancel</button><button class="st-btn pri" data-ok>' + esc(okLabel || 'OK') + '</button></div>', function (m) { m.querySelector('[data-ok]').addEventListener('click', function () { m.remove(); fn(); }); });
  }

  /* ---------------- shell ---------------- */
  ST.init = function () {
    if (!NS.canEdit || ST._inited) return;
    ST._inited = true;
    root = $('#studio');
    var b = $('#studioBtn'); if (b) b.style.display = '';
    var fl = document.createElement('div'); fl.className = 'st-floater';
    fl.innerHTML = '<button class="st-btn" data-f="edit">✎ Edit this screen</button><button class="st-btn" data-f="phone">Phone ⇄ Studio</button>';
    document.body.appendChild(fl);
    fl.addEventListener('click', function (e) { var x = e.target.closest('[data-f]'); if (!x) return; if (x.dataset.f === 'edit') ST.editCurrent(); else { document.body.classList.toggle('st-phone'); NS.ui.fit(); } });
    if (NS.author.local || location.hash === '#studio') ST.open();
    window.addEventListener('hashchange', function () { if (NS.author.local || location.hash === '#studio') ST.open(); });
  };
  ST.openPhotoReview = function () { state.sec='missing'; state.table=null; state.id=null; ST.open(); };
  ST.open = function () {
    if (!NS.canEdit) return;
    root = root || $('#studio');
    document.body.classList.add('studio-on');
    document.body.classList.remove('st-phone');
    NS.preview.studio = true;
    render();
    NS.ui.fit();
  };
  ST.close = function () { if (NS.author.local) { document.body.classList.add('studio-on','st-phone'); NS.preview.studio = NS.preview.all = true; NS.ui.fit(); NS.ui.renderAll(); return; } document.body.classList.remove('studio-on', 'st-phone'); NS.preview.studio = false; NS.preview.all = false; NS.preview.quiet = false; NS.ui.fit(); refreshPhone(); };
  function draftCount() { return Object.keys(NS.DRAFT).length; }
  function updateCounts() { var n = root && root.querySelector('[data-pubn]'); if (n) n.textContent = draftCount() ? draftCount() + ' unpublished' : 'All published'; }
  function render() {
    if (!root) return;
    var nav = '<div class="st-nav"><div class="brand">Story Studio<small data-pubn>' + (draftCount() ? draftCount() + ' unpublished' : 'All published') + '</small></div>' +
      '<h6>Studio</h6>' + [['overview', NS.author.local?'Overview & export':'Overview & publish'], ['missing','Missing photos & HD'], ['recordings','Recordings'], ['pictures','Pictures'], ['french','Texte français'], ['test', 'Test & preview'], ['map', 'Progression map'], ['check', 'Check story'], ['uploads', 'Uploads'], ['bible', 'Story bible'], ['help', 'Help']].map(function (s) { return '<button class="' + (state.sec === s[0] && !state.table ? 'on' : '') + '" data-sec="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
      GROUPS.map(function (g) { return '<h6>' + g[0] + '</h6>' + g[1].map(function (t) { return '<button class="' + (state.table === t[0] ? 'on' : '') + '" data-table="' + t[0] + '">' + t[1] + '<span class="n">' + Object.keys(NS.ST[t[0]] || {}).length + '</span></button>'; }).join(''); }).join('') +
      '<div class="grow"></div><button data-sec="close">✕ Close Studio</button></div>';
    var main = '<div class="st-main">' + (state.table ? (state.id ? editorView() : listView()) : secView()) + '</div>';
    root.innerHTML = nav + main;
    bind();
  }
  function bind() {
    root.querySelector('.st-nav').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sec === 'close') { ST.close(); return; }
      if (b.dataset.sec) { state.sec = b.dataset.sec; state.table = null; state.id = null; render(); }
      if (b.dataset.table) { state.table = b.dataset.table; state.id = null; state.q = ''; render(); }
    });
    var main = root.querySelector('.st-main');
    main.addEventListener('click', onMainClick);
    if (!state.table && ['pictures','french','missing','recordings'].includes(state.sec)) {
      NS.author.bind(state.sec,main,{upload,save:records=>{Object.assign(NS.DRAFT,NS.linkProfileAvatarEdits(records));saveDraft();},rerender:render,toast,alertBox});
    }
    if (state.table && state.id) bindEditor(main);
    if (state.table && !state.id) { var q = main.querySelector('.st-search'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); q.addEventListener('input', function () { state.q = q.value; var pos = q.selectionStart; render(); var q2 = root.querySelector('.st-search'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } }); } var dsel = main.querySelector('[data-devfilter]'); if (dsel) dsel.addEventListener('change', function () { state.dev = dsel.value; render(); }); }
    if (!state.table) bindSection(main);
  }

  /* ---------------- list ---------------- */
  function listView() {
    var t = state.table, recs = NS.list(t);
    var q = NS.norm(state.q);
    if (q) recs = recs.filter(function (r) { return NS.norm(JSON.stringify(r)).indexOf(q) >= 0; });
    if (state.dev) recs = recs.filter(function (r) { var d = r.device || r.devices; return Array.isArray(d) ? d.indexOf(state.dev) >= 0 : d === state.dev; });
    recs.sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.t || a.start || '').localeCompare(String(b.t || b.start || '')) || String(a.id).localeCompare(String(b.id)); });
    var hasDev = ['convs', 'calls', 'audio', 'photos', 'notes', 'mails', 'docs', 'cal', 'contacts'].indexOf(t) >= 0;
    var deleted = Object.keys(NS.DRAFT).filter(function (k) { return k.indexOf(t + '/') === 0 && NS.DRAFT[k].__deleted; });
    return '<div class="st-top"><h2>' + esc(tableName(t)) + ' <span style="color:#999;font-weight:500">' + recs.length + '</span></h2><button class="st-btn pri" data-act="new">+ New</button></div><div class="st-body">' +
      '<input class="st-search" placeholder="Search everything in ' + esc(tableName(t)) + '…" value="' + esc(state.q) + '">' +
      (hasDev ? '<div class="st-row"><select data-devfilter class="st-btn" style="height:30px"><option value="">All devices</option>' + NS.list('devices').map(function (d) { return '<option value="' + esc(d.id) + '"' + (state.dev === d.id ? ' selected' : '') + '>' + esc(d.label) + '</option>'; }).join('') + '<option value="evidence"' + (state.dev === 'evidence' ? ' selected' : '') + '>Evidence (case files)</option></select></div>' : '') +
      '<div class="st-list">' + recs.map(function (r) {
        var s = status(t, r.id);
        var thumb = t === 'photos' ? '<span class="thumb" style="background-image:url(\'' + NS.h.photoUrl(r.id) + '\')"></span>' : t === 'characters' ? NS.h.av(r.id, 36) : '';
        return '<button class="st-item" data-open="' + esc(r.id) + '">' + thumb + '<span class="ti"><b>' + esc(label(t, r)) + '</b><span>' + esc(sub(t, r)) + '</span></span>' + (s ? '<span class="st-tag ' + s + '">' + (s === 'draft' ? 'DRAFT' : s === 'pub' ? 'PUBLISHED' : 'DELETED') + '</span>' : '') + '</button>';
      }).join('') + deleted.map(function (k) { return '<div class="st-item" style="opacity:.6"><span class="ti"><b>' + esc(k) + '</b><span>Deleted in draft</span></span><button class="st-btn sm" data-undel="' + esc(k) + '">Undo</button></div>'; }).join('') + '</div></div>';
  }
  function tableName(t) { var n = t; GROUPS.forEach(function (g) { g[1].forEach(function (x) { if (x[0] === t) n = x[1]; }); }); return n; }

  /* ---------------- editor ---------------- */
  var editBuf = null;
  function editorView() {
    var t = state.table, id = state.id;
    var rec = editBuf = NS.clone(NS.rec(t, id) || { id: id });
    var s = status(t, id);
    var fields = F[t] || [];
    var html = '<div class="st-top"><button class="st-btn sm" data-act="back">‹ ' + esc(tableName(t)) + '</button><h2>' + esc(label(t, rec) || id) + '</h2>' + (s ? '<span class="st-tag ' + s + '">' + s.toUpperCase() + '</span>' : '') + '<button class="st-btn" data-act="preview">Preview on phone</button><button class="st-btn pri" data-act="save">Save draft</button></div><div class="st-body">' +
      '<div class="st-tabs"><button class="' + (state.tab === 'form' ? 'on' : '') + '" data-tab="form">Form</button><button class="' + (state.tab === 'json' ? 'on' : '') + '" data-tab="json">JSON</button></div>';
    if (state.tab === 'json') html += '<div class="st-field"><label>Record JSON</label><textarea class="code" data-json style="min-height:60vh">' + esc(JSON.stringify(rec, null, 2)) + '</textarea></div>';
    else {
      html += '<div class="st-field"><label>id <small>stable unique identifier</small></label><input type="text" value="' + esc(id) + '" disabled></div>';
      var known = {}; fields.forEach(function (f) { known[f[0]] = 1; html += fieldHtml(f, rec[f[0]], rec); });
      var extra = {}; Object.keys(rec).forEach(function (k) { if (!known[k] && k !== 'id') extra[k] = rec[k]; });
      if (Object.keys(extra).length) html += '<div class="st-field"><label>Other fields <small>JSON</small></label><textarea class="code" data-extra>' + esc(JSON.stringify(extra, null, 2)) + '</textarea></div>';
    }
    html += '<div class="st-row" style="margin-top:18px;border-top:1px solid #e2e0da;padding-top:12px"><button class="st-btn" data-act="dup">Duplicate</button>' + (s === 'draft' || s === 'del' ? '<button class="st-btn" data-act="discard">Discard draft changes</button>' : '') + (s === 'pub' ? '<button class="st-btn" data-act="unpublish">Revert to original</button>' : '') + '<span style="flex:1"></span><button class="st-btn red" data-act="delete">Delete</button></div></div>';
    return html;
  }
  function charOpts(v, empty) { return (empty ? '<option value="">—</option>' : '') + NS.list('characters').map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === v ? ' selected' : '') + '>' + esc(c.full || c.name) + ' (' + esc(c.id) + ')</option>'; }).join(''); }
  function devOpts(v, extra) { return '<option value="">—</option>' + NS.list('devices').map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === v ? ' selected' : '') + '>' + esc(d.label) + '</option>'; }).join('') + (extra ? '<option value="evidence"' + (v === 'evidence' ? ' selected' : '') + '>Evidence (case files)</option><option value="world"' + (v === 'world' ? ' selected' : '') + '>World (only used inside posts / pages)</option>' : ''); }
  function fieldHtml(f, v, rec) {
    var k = f[0], type = f[1], hint = f[2] ? '<small>' + esc(f[2]) + '</small>' : '';
    var lab = '<label>' + esc(k) + hint + '</label>';
    var out = '<div class="st-field" data-f="' + esc(k) + '" data-t="' + (Array.isArray(type) ? 'select' : type) + '">';
    if (Array.isArray(type)) out += lab + '<select data-v>' + '<option value="">—</option>' + type.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    else if (type === 'text' || type === 'cond') out += lab + '<input type="text" data-v value="' + esc(type === 'cond' && Array.isArray(v) ? v.join(' & ') : v == null ? '' : v) + '">' + (type === 'cond' ? '<div class="hint">Flags joined with “&” (all needed) or “|” (any). Prefix “!” for not. Examples: in:jimin · req:r_photo · read:c_jh · phase:3</div>' : '');
    else if (type === 'num') out += lab + '<input type="number" data-v value="' + esc(v == null ? '' : v) + '">';
    else if (type === 'date') out += lab + '<input type="datetime-local" data-v value="' + esc(v || '') + '">';
    else if (type === 'color') out += lab + '<input type="text" data-v value="' + esc(v || '') + '" placeholder="#7d9cc4">';
    else if (type === 'bool') out += '<div class="chk"><input type="checkbox" data-v' + (v ? ' checked' : '') + '> <b>' + esc(k) + '</b>' + hint + '</div>';
    else if (type === 'area') out += lab + '<textarea data-v>' + esc(v || '') + '</textarea>';
    else if (type === 'md') out += lab + '<textarea class="md" data-v>' + esc(v || '') + '</textarea><div class="hint">Markdown-lite: **bold**, *italic*, ~~strike~~, ==highlight==, - lists, [ ] / [x] checklists, # headings, | tables |</div>';
    else if (type === 'json') out += lab + '<textarea class="code" data-v>' + esc(v === undefined ? '' : JSON.stringify(v, null, 2)) + '</textarea>';
    else if (type === CHAR) out += lab + '<select data-v>' + charOpts(v, true) + '</select>';
    else if (type === DEV) out += lab + '<select data-v>' + devOpts(v) + '</select>';
    else if (type === 'devx') out += lab + '<select data-v>' + devOpts(v, true) + '</select>';
    else if (type === DEVS || type === CHARS) {
      var list = type === DEVS ? NS.list('devices') : NS.list('characters');
      out += lab + '<div class="st-pills">' + list.map(function (x) { var on = (v || []).indexOf(x.id) >= 0; return '<label class="st-pill" style="cursor:pointer;background:' + (on ? '#dbe3ff' : '#eef0f6') + '"><input type="checkbox" data-multi value="' + esc(x.id) + '"' + (on ? ' checked' : '') + '> ' + esc(x.short || x.name || x.label || x.id) + '</label>'; }).join('') + '</div>';
    }
    else if (type === 'image' || type === 'audio') {
      var url = NS.safeUrl(v);
      out += lab + '<div class="st-img">' + (type === 'image' ? '<span class="pv" style="background-image:url(\'' + esc(url || (rec.id && state.table === 'photos' ? NS.h.photoUrl(rec.id) : '')) + '\')"></span>' : '') + '<div style="flex:1"><input type="text" data-v value="' + esc(v || '') + '" placeholder="' + (type === 'audio' ? 'Uploaded audio URL (or empty)' : 'Uploaded image URL (or empty)') + '"><div class="st-row" style="margin-top:6px"><button class="st-btn sm" data-upload="' + type + '">Upload ' + type + '…</button><button class="st-btn sm" data-clear>Clear</button></div>' + (type === 'audio' ? '<div class="hint">Best: .m4a / .mp4 / .webm. Subtitles below drive the on-screen text either way.</div>' : '') + '</div></div>';
    }
    else if (type === 'gen') {
      var g = v || { s: 'sky' };
      out += lab + '<div class="st-row"><select data-gens class="st-btn" style="height:30px">' + NS.photoScenes.map(function (s) { return '<option' + (s === g.s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><span class="hint">Drawn scene used when no photo is uploaded. Options for the scene in JSON below (text, tone, ts, figs…).</span></div><textarea class="code" data-v style="min-height:70px">' + esc(JSON.stringify(g, null, 2)) + '</textarea>';
    }
    else if (type === 'msgs') out += msgsEditor(v || [], rec);
    else if (type === 'lines') out += linesEditor(v || [], rec);
    return out + '</div>';
  }
  function msgsEditor(msgs, rec) {
    var members = (rec.members || []).concat(['sys']);
    return '<label>Messages <small>' + msgs.length + ' · blue = device owner on that phone</small></label><div class="st-row"><button class="st-btn sm" data-msg="add">+ Add message</button><button class="st-btn sm" data-msg="import">Paste a script…</button><button class="st-btn sm" data-msg="sort">Sort by time</button></div><div class="st-msgs">' + msgs.map(function (m, i) {
      var extra = {}; Object.keys(m).forEach(function (k) { if (['id', 'f', 't', 'x'].indexOf(k) < 0) extra[k] = m[k]; });
      return '<div class="st-msg" data-i="' + i + '"><input type="datetime-local" data-m="t" value="' + esc(m.t || '') + '"><select data-m="f">' + members.map(function (c) { return '<option value="' + esc(c) + '"' + (c === m.f ? ' selected' : '') + '>' + esc(c === 'sys' ? 'system line' : (NS.char(c).name || c)) + '</option>'; }).join('') + '</select><textarea data-m="x" rows="1" placeholder="' + (m.img ? 'photo: ' + esc(m.img) : 'Message') + '">' + esc(m.x || '') + '</textarea><span class="acts"><button data-mm="up" title="Move up">↑</button><button data-mm="down" title="Move down">↓</button><button data-mm="opts" title="Options">⋯</button><button data-mm="del" title="Delete">✕</button></span><div class="opts"><div class="hint">id: ' + esc(m.id) + ' · options as JSON: img, aud, doc, link, re, tb [["who","❤️"]], del ["device"], delReq, hide ["device"], req, draft, on</div><textarea data-m="extra">' + esc(Object.keys(extra).length ? JSON.stringify(extra) : '') + '</textarea></div></div>';
    }).join('') + '</div>';
  }
  function linesEditor(lines, rec) {
    return '<label>Subtitles <small>' + lines.length + ' lines · seconds from start</small></label><div class="st-row"><button class="st-btn sm" data-line="add">+ Add line</button><button class="st-btn sm" data-line="import">Paste a script…</button><button class="st-btn sm" data-line="auto">Auto-space timings</button></div><div class="st-msgs">' + lines.map(function (l, i) {
      return '<div class="st-msg" data-i="' + i + '" style="grid-template-columns:70px 130px 1fr auto"><input type="number" step="0.5" data-l="s" value="' + esc(l.s) + '"><select data-l="who">' + charOpts(l.who) + '</select><textarea data-l="x" rows="1">' + esc(l.x || '') + '</textarea><span class="acts"><button data-ll="up">↑</button><button data-ll="down">↓</button><button data-ll="del">✕</button></span></div>';
    }).join('') + '</div>';
  }
  function readForm(main) {
    var t = state.table, rec = editBuf;
    if (state.tab === 'json') { var ta = main.querySelector('[data-json]'); var r = JSON.parse(ta.value); r.id = state.id; return r; }
    $$('.st-field[data-f]', main).forEach(function (fd) {
      var k = fd.dataset.f, ty = fd.dataset.t, inp = fd.querySelector('[data-v]');
      if (ty === 'msgs' || ty === 'lines') return;
      if (ty === 'devs' || ty === 'chars') { rec[k] = $$('[data-multi]', fd).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); return; }
      if (!inp) return;
      var v;
      if (ty === 'bool') v = inp.checked || undefined;
      else if (ty === 'num') v = inp.value === '' ? undefined : +inp.value;
      else if (ty === 'json' || ty === 'gen') { v = inp.value.trim() ? JSON.parse(inp.value) : undefined; }
      else if (ty === 'cond') { var s = inp.value.trim(); v = !s ? undefined : (s.indexOf('&') >= 0 ? s.split('&').map(function (x) { return x.trim(); }).filter(Boolean) : s); }
      else v = inp.value === '' ? undefined : inp.value;
      if (v === undefined) delete rec[k]; else rec[k] = v;
    });
    var ex = main.querySelector('[data-extra]'); if (ex && ex.value.trim()) Object.assign(rec, JSON.parse(ex.value));
    rec.id = state.id;
    return rec;
  }
  function bindEditor(main) {
    main.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { try { if (state.tab === 'form') editBuf = readForm(main); } catch (e) { } state.tab = b.dataset.tab; renderEditorKeep(); }); });
    var gs = main.querySelector('[data-gens]'); if (gs) gs.addEventListener('change', function () { var ta = gs.closest('.st-field').querySelector('[data-v]'); var g = {}; try { g = JSON.parse(ta.value); } catch (e) { } g.s = gs.value; ta.value = JSON.stringify(g, null, 2); });
    /* message rows */
    var mf = main.querySelector('.st-field[data-t="msgs"]');
    if (mf) {
      mf.addEventListener('input', function (e) { var row = e.target.closest('.st-msg'); if (!row) return; var m = editBuf.msgs[+row.dataset.i]; var k = e.target.dataset.m; if (k === 'extra') { try { var ex = e.target.value.trim() ? JSON.parse(e.target.value) : {}; Object.keys(m).forEach(function (kk) { if (['id', 'f', 't', 'x'].indexOf(kk) < 0) delete m[kk]; }); Object.assign(m, ex); e.target.style.borderColor = ''; } catch (er) { e.target.style.borderColor = '#d93025'; } } else if (k) { m[k] = e.target.value; if (k === 'x' && !m.x) delete m.x; } });
      mf.addEventListener('change', function (e) { var row = e.target.closest('.st-msg'); if (row && e.target.dataset.m === 'f') { editBuf.msgs[+row.dataset.i].f = e.target.value; } });
      mf.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.preventDefault();
        var msgs = editBuf.msgs = editBuf.msgs || [];
        if (b.dataset.msg === 'add') { var last = msgs[msgs.length - 1]; var mem = (editBuf.members || []); var who = last ? (mem.filter(function (x) { return x !== last.f; })[0] || last.f) : mem[0]; msgs.push({ id: 'm' + Date.now().toString(36), f: who || 'sys', t: last ? NS.addMin(last.t, 1) : NS.caseNow(), x: '' }); renderEditorKeep(); return; }
        if (b.dataset.msg === 'sort') { msgs.sort(function (a, c) { return a.t < c.t ? -1 : a.t > c.t ? 1 : 0; }); renderEditorKeep(); return; }
        if (b.dataset.msg === 'import') { importScript('msgs'); return; }
        var row = b.closest('.st-msg'); var i = +row.dataset.i;
        if (b.dataset.mm === 'del') msgs.splice(i, 1);
        if (b.dataset.mm === 'up' && i > 0) msgs.splice(i - 1, 0, msgs.splice(i, 1)[0]);
        if (b.dataset.mm === 'down' && i < msgs.length - 1) msgs.splice(i + 1, 0, msgs.splice(i, 1)[0]);
        if (b.dataset.mm === 'opts') { row.classList.toggle('open'); return; }
        renderEditorKeep();
      });
    }
    var lf = main.querySelector('.st-field[data-t="lines"]');
    if (lf) {
      lf.addEventListener('input', function (e) { var row = e.target.closest('.st-msg'); if (!row) return; var l = editBuf.lines[+row.dataset.i]; var k = e.target.dataset.l; if (k === 's') l.s = +e.target.value; else if (k) l[k] = e.target.value; });
      lf.addEventListener('change', function (e) { var row = e.target.closest('.st-msg'); if (row && e.target.dataset.l === 'who') editBuf.lines[+row.dataset.i].who = e.target.value; });
      lf.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.preventDefault();
        var L = editBuf.lines = editBuf.lines || [];
        if (b.dataset.line === 'add') { var last = L[L.length - 1]; L.push({ s: last ? Math.round(last.s + Math.max(3, (last.x || '').length / 14)) : 0, who: last ? last.who : 'namjoon', x: '' }); renderEditorKeep(); return; }
        if (b.dataset.line === 'import') { importScript('lines'); return; }
        if (b.dataset.line === 'auto') { var t = 0; L.forEach(function (l) { l.s = Math.round(t * 2) / 2; t += Math.max(2.5, (l.x || '').length / 15) + .6; }); renderEditorKeep(); return; }
        var row = b.closest('.st-msg'); var i = +row.dataset.i;
        if (b.dataset.ll === 'del') L.splice(i, 1);
        if (b.dataset.ll === 'up' && i > 0) L.splice(i - 1, 0, L.splice(i, 1)[0]);
        if (b.dataset.ll === 'down' && i < L.length - 1) L.splice(i + 1, 0, L.splice(i, 1)[0]);
        renderEditorKeep();
      });
    }
    $$('[data-upload]', main).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); upload(b.dataset.upload, function (url) { var inp = b.closest('.st-field').querySelector('[data-v]'); inp.value = url; var pv = b.closest('.st-field').querySelector('.pv'); if (pv) pv.style.backgroundImage = 'url("' + url + '")'; }); }); });
    $$('[data-clear]', main).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); b.closest('.st-field').querySelector('[data-v]').value = ''; }); });
  }
  function renderEditorKeep() {
    /* re-render editor from editBuf without reloading the record */
    var main = root.querySelector('.st-main');
    var keep = editBuf;
    var sc = main.querySelector('.st-body') ? main.querySelector('.st-body').scrollTop : 0;
    main.innerHTML = editorView();
    editBuf = keep;
    /* editorView cloned the stored record; re-render form fields from editBuf */
    var t = state.table;
    var body = main.querySelector('.st-body');
    if (state.tab === 'json') main.querySelector('[data-json]').value = JSON.stringify(editBuf, null, 2);
    else {
      $$('.st-field[data-f]', main).forEach(function (fd) {
        var f = (F[t] || []).filter(function (x) { return x[0] === fd.dataset.f; })[0];
        if (!f) return;
        var tmp = document.createElement('div'); tmp.innerHTML = fieldHtml(f, editBuf[f[0]], editBuf); fd.replaceWith(tmp.firstChild);
      });
    }
    bindEditor(main);
    main.querySelector('.st-body').scrollTop = sc;
  }
  function importScript(kind) {
    var ex = kind === 'msgs' ? '== 2026-02-10\n21:12 hoseok: im here where r u\n21:13 jimin: coming ||tb=hoseok:❤️\n  (indent two spaces to continue a message on a new line)' : '0:00 namjoon: First line.\n0:05 seokjin: Second line.';
    modal('<h3>Paste a script</h3><p style="color:#666;font-size:13px">' + (kind === 'msgs' ? 'One message per line: <b>HH:MM who: text</b>. Start each day with <b>== YYYY-MM-DD</b>. Options after <b>||</b> (img=photoId; tb=who:emoji; del=deviceId; req=flag).' : 'One line per subtitle: <b>M:SS who: text</b>.') + ' “who” is a character id.</p><textarea data-in placeholder="' + esc(ex) + '"></textarea><div class="st-row" style="margin-top:10px;justify-content:flex-end"><label style="font-size:13px;margin-right:auto"><input type="checkbox" data-rep> Replace existing</label><button class="st-btn" data-close>Cancel</button><button class="st-btn pri" data-ok>Import</button></div>', function (m) {
      m.querySelector('[data-ok]').addEventListener('click', function () {
        try {
          var txt = m.querySelector('[data-in]').value, rep = m.querySelector('[data-rep]').checked;
          if (kind === 'msgs') { var arr = parseChat(txt); editBuf.msgs = rep ? arr : (editBuf.msgs || []).concat(arr); }
          else { var ls = parseLines(txt); editBuf.lines = rep ? ls : (editBuf.lines || []).concat(ls); }
          m.remove(); renderEditorKeep(); toast('Imported');
        } catch (e) { alertBox(e.message); }
      });
    });
  }
  function alertBox(t) { modal('<h3>Something’s off</h3><p>' + esc(t) + '</p><div class="st-row" style="justify-content:flex-end"><button class="st-btn" data-close>OK</button></div>'); }
  function parseChat(src) {
    var out = [], date = null, n = 0, stamp = Date.now().toString(36);
    src.split('\n').forEach(function (raw) {
      if (!raw.trim()) return;
      if (/^\s*==\s*/.test(raw)) { date = raw.replace(/^\s*==\s*/, '').trim(); return; }
      if (/^ {2}\S/.test(raw) && out.length && !/^\s*\d{1,2}:\d{2} /.test(raw)) { out[out.length - 1].x = (out[out.length - 1].x || '') + '\n' + raw.trim(); return; }
      var m = raw.match(/^\s*(\d{1,2}:\d{2})\s+([a-z0-9_]+):\s?(.*)$/i);
      if (!m) throw new Error('Could not read this line: ' + raw);
      if (!date) throw new Error('Start with a date line, e.g. == 2026-02-10');
      var rest = m[3], opts = {}, k = rest.lastIndexOf('||');
      if (k >= 0) { rest.slice(k + 2).split(';').forEach(function (p) { p = p.trim(); if (!p) return; var i = p.indexOf('='); if (i < 0) opts[p] = true; else opts[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }); rest = rest.slice(0, k).trim(); }
      var msg = { id: opts.id || ('i' + stamp + (++n)), f: m[2], t: date + 'T' + m[1].padStart(5, '0') };
      if (rest) msg.x = rest.replace(/\\n/g, '\n');
      ['img', 'aud', 'doc', 'link', 're', 'delReq', 'req', 'on'].forEach(function (o) { if (opts[o]) msg[o] = opts[o]; });
      if (opts.draft) msg.draft = true;
      if (opts.del) msg.del = opts.del.split(',');
      if (opts.hide) msg.hide = opts.hide.split(',');
      if (opts.tb) msg.tb = opts.tb.split(',').map(function (s) { var i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; });
      out.push(msg);
    });
    return out;
  }
  function parseLines(src) {
    return src.split('\n').filter(function (l) { return l.trim(); }).map(function (l) {
      var m = l.match(/^\s*(\d+):(\d{2})\s+([a-z0-9_]+):\s?(.*)$/i);
      if (!m) throw new Error('Could not read this line: ' + l);
      return { s: (+m[1]) * 60 + (+m[2]), who: m[3], x: m[4] };
    });
  }
  ST.parseChat = parseChat;

  /* ---------------- uploads ---------------- */
  function upload(kind, done) {
    var a = NS.cap.assets;
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = kind === 'audio' ? 'audio/*,video/mp4,video/webm,.m4a,.mp3,.wav' : 'image/*';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (!a && NS.author.local && kind==='image') {
        NS.author.imageFile(f).then(done).catch(()=>alertBox('This browser could not read that image. Try a JPEG, PNG or WebP file.')); return;
      }
      if (!a) {
        if (f.size > 180000) { alertBox('Uploading needs the published page (owner view). For local testing, files under 180 KB are embedded directly.'); return; }
        var rd = new FileReader(); rd.onload = function () { done(rd.result); toast('Embedded (small file)'); }; rd.readAsDataURL(f); return;
      }
      toast('Uploading…');
      var go = function (blob) { return a.upload(blob).then(function (r) { done(r.url || ('/_blob/' + r.id)); toast('Uploaded'); }); };
      go(f).catch(function (e) {
        if (kind === 'audio') {
          /* some stores accept audio inside a video container type */
          var b2 = new Blob([f], { type: /mp4|m4a/i.test(f.name) ? 'video/mp4' : 'video/webm' });
          go(b2).catch(function () { alertBox('This audio file type was refused (' + (e && e.message || e) + '). Try exporting it as .m4a or .mp4.'); });
        } else alertBox('Upload failed: ' + (e && e.message || e));
      });
    });
    inp.click();
  }

  /* ---------------- main click handling ---------------- */
  function onMainClick(e) {
    var b = e.target.closest('button,[data-open]'); if (!b) return;
    var main = root.querySelector('.st-main');
    if (b.dataset.open) { state.id = b.dataset.open; state.tab = 'form'; render(); return; }
    if (b.dataset.undel) { delete NS.DRAFT[b.dataset.undel]; saveDraft(); render(); return; }
    var act = b.dataset.act;
    if (!act) return;
    if (act === 'back') { state.id = null; render(); return; }
    if (act === 'new') { newRecord(state.table); return; }
    if (act === 'save' || act === 'preview') {
      try { var rec = readForm(main); putRec(state.table, state.id, rec); editBuf = NS.clone(rec); toast('Saved as draft · visible to you now'); if (act === 'preview') ST.previewRec(state.table, state.id); render(); }
      catch (er) { alertBox('Could not save: ' + er.message); }
      return;
    }
    if (act === 'dup') { var nid = prompt2('New id', state.id + '_copy', function (nid2) { if (!nid2) return; if (NS.rec(state.table, nid2)) { alertBox('That id already exists.'); return; } var r = readForm(main); r.id = nid2; putRec(state.table, nid2, r); state.id = nid2; render(); }); return; }
    if (act === 'delete') { confirmBox('Delete this record?', 'It will be removed from the story when you publish. You can undo from the list until then.', 'Delete', function () { delRec(state.table, state.id); state.id = null; render(); }); return; }
    if (act === 'discard') { delete NS.DRAFT[state.table + '/' + state.id]; saveDraft(); render(); return; }
    if (act === 'unpublish') { confirmBox('Revert to the original?', 'This removes your published change for this record. Readers will see the original version again.', 'Revert', function () { unpublishKey(state.table + '/' + state.id); }); return; }
  }
  function prompt2(title, def, fn) {
    modal('<h3>' + esc(title) + '</h3><input class="st-search" data-in value="' + esc(def || '') + '"><div class="st-row" style="justify-content:flex-end"><button class="st-btn" data-close>Cancel</button><button class="st-btn pri" data-ok>OK</button></div>', function (m) { var i = m.querySelector('[data-in]'); i.focus(); i.select(); m.querySelector('[data-ok]').addEventListener('click', function () { var v = i.value.trim().replace(/[^a-z0-9_]/gi, '_'); m.remove(); fn(v); }); });
  }
  var TEMPLATES = {
    convs: { devices: ['jimin'], members: ['jimin', 'hoseok'], msgs: [] }, calls: { device: 'jimin', who: 'hoseok', dir: 'in', t: '2026-02-10T20:00', dur: 60 },
    audio: { device: 'jimin', kind: 'memo', title: 'New Recording', t: '2026-02-10T20:00', lines: [{ s: 0, who: 'jimin', x: '' }] }, photos: { device: 'jimin', t: '2026-02-10T20:00', gen: { s: 'sky', tone: 'dusk' }, cap: '' },
    notes: { device: 'jimin', title: 'New note', t: '2026-02-10T20:00', body: '' }, mails: { device: 'jimin', from: 'someone@example.com', fromName: 'Someone', subj: 'Subject', t: '2026-02-10T20:00', body: '' },
    docs: { device: 'evidence', title: 'New document', folder: 'Case documents', t: '2026-02-12T09:00', body: '' }, web: { site: 'The Seoul Courier', style: 'news', title: 'Headline', t: '2026-02-12T09:00', body: '' },
    cal: { device: 'jimin', title: 'Event', start: '2026-02-12T10:00', end: '2026-02-12T11:00' }, contacts: { device: 'jimin', name: 'Name' }, profiles: { app: 'glimpse', handle: 'handle', name: 'Name', following: [] },
    posts: { app: 'glimpse', by: 'pf_jimin', t: '2026-02-10T20:00', x: '', imgs: [], likes: 0 }, characters: { name: 'New person', color: '#8e8e93' },
    devices: { owner: 'jimin', label: 'New device', apps: ['messages', 'photos', 'notes', 'settings', 'evidence'], home: [['messages', 'photos', 'notes', 'settings']], dock: ['messages', 'evidence'], theme: 'light' },
    requests: { title: 'New request', by: 'namjoon', req: 'never', groups: [{ label: 'What it needs to show', any: [] }], success: [{ d: 2, msg: 'namjoon', x: 'Thank you.' }] },
    events: { when: 'never', do: [{ d: 2, msg: 'namjoon', x: '…' }] }, dialogues: { thread: 'namjoon', req: 'never', opts: [{ label: 'Option', then: [] }] },
    hints: { req: 'never', until: 'never', steps: ['', '', ''] }, poi: { char: 'jimin', section: 'poi', req: 'never', rel: '', lines: [] }, timeline: { t: '2026-02-10T20:00', kind: 'fact', x: '' }, endings: { title: '', sub: '', body: '' }, bible: { title: 'New page', body: '' }
  };
  function newRecord(t) {
    if (t === 'meta' || t === 'deduction') { alertBox('There is only one of these. Edit the existing record.'); return; }
    var pre = { convs: 'c_', calls: 'k_', audio: 'a_', photos: 'p_', notes: 'n_', mails: 'ml_', docs: 'd_', web: 'w_', cal: 'ev_', contacts: 'k_', profiles: 'pf_', posts: 'po_', requests: 'r_', events: 'e_', dialogues: 'dl_', hints: 'h_', poi: 'poi_', timeline: 'tl_', endings: '', bible: 'b_', characters: '', devices: '' }[t] || '';
    prompt2('New ' + tableName(t) + ' — id', pre + 'new', function (id) {
      if (!id) return; if (NS.rec(t, id)) { alertBox('That id already exists.'); return; }
      var r = NS.clone(TEMPLATES[t] || {}); r.id = id; putRec(t, id, r); state.id = id; state.tab = 'form'; render();
    });
  }

  /* ---------------- preview / edit current ---------------- */
  ST.previewRec = function (t, id) {
    var map = { convs: 'm', photos: 'photos', notes: 'notes', mails: 'mails', docs: 'docs', web: 'web', cal: 'cal', audio: 'audio', calls: 'calls', posts: 'posts', contacts: 'contacts' };
    if (t === 'devices') { NS.preview.all = true; NS.ui.switchDevice(id); return; }
    if (t === 'playlists' || t === 'listening' || t === 'reddit' || t === 'rposts') {
      var rec = NS.rec(t, id);
      if (!rec) return;
      var music = t === 'playlists' || t === 'listening';
      NS.preview.all = true;
      NS.ui.go({
        dev: music ? rec.device : 'seokjin_work',
        app: music ? 'spotify' : 'reddit',
        r: t === 'playlists' ? { v: 'playlist', id: id } : t === 'rposts' ? { v: 'post', id: id } : { v: 'root', tab: 'library' }
      });
      return;
    }
    if (t === 'convs') { var c = NS.rec('convs', id); var dv = (c.devices || [])[0]; NS.preview.all = true; NS.ui.go({ dev: dv, app: c.app && c.app !== 'messages' ? c.app : 'messages', r: c.app && c.app !== 'messages' ? { v: 'dm', id: id } : { v: 'conv', id: id } }); return; }
    if (map[t]) { NS.preview.all = true; var D = NS.D(); D.unlocked = true; NS.openItem(map[t] + ':' + id); return; }
    toast('Nothing to preview for this type');
  };
  ST.editKey = function (key) {
    var p = key.split(':'), t = p[0], id = p[1];
    if (t === 'm') { t = 'convs'; }
    else if (t === 't') { toast('Investigator messages are written in Requests / Events'); return; }
    else id = p.slice(1).join(':');
    ST.open(); state.table = t; state.id = id; state.tab = 'form'; render();
  };
  ST.editCurrent = function () {
    var D = NS.D(), r = NS.ui.route(), app = D.app;
    if (!app) { ST.open(); state.table = 'devices'; state.id = NS.S.active; render(); return; }
    var map = { messages: { conv: 'convs', info: 'convs' }, notes: { note: 'notes' }, mail: { mail: 'mails' }, files: { doc: 'docs' }, safari: { page: 'web' }, voicememos: { memo: 'audio' }, phone: { vm: 'audio', call: 'calls', contact: 'contacts' }, glimpse: { post: 'posts', profile: 'profiles', dm: 'convs' }, chirp: { post: 'posts', profile: 'profiles', dm: 'convs' }, evidence: { doc: 'docs', web: 'web', request: 'requests' } };
    var t = r && map[app] && map[app][r.v];
    if (t && r.id) { ST.editKey(t + ':' + r.id); return; }
    var pv = document.querySelector('#os .pview .pimg img');
    if (app === 'photos' && pv) { var all = NS.list('photos'); var hit = all.filter(function (p) { return NS.h.photoUrl(p.id) === pv.getAttribute('src'); })[0]; if (hit) { ST.editKey('photos:' + hit.id); return; } }
    ST.open(); state.table = 'devices'; state.id = NS.S.active; render();
    toast('Opened the device. Long-press any item on the phone and choose “Edit in Studio” to jump to it.');
  };

  /* ---------------- sections ---------------- */
  function secView() {
    var s = state.sec;
    var head = function (t, btns) { return '<div class="st-top"><h2>' + esc(t) + '</h2>' + (btns || '') + '</div><div class="st-body">'; };
    if (s==='pictures'||s==='french'||s==='missing'||s==='recordings') return NS.author.view(s);
    if (s==='overview' && NS.author.local) return head('Your author copy') +
      '<div class="st-card"><h3>Update the game</h3><ol style="margin:0 0 10px;padding-left:18px;line-height:1.55">'+
        '<li><b>Missing photos</b>: upload a real photo, or a video for CCTV, for anything still marked “not recovered”.</li>'+
        '<li><b>Recordings</b>: upload real audio and tap along to time the subtitles.</li>'+
        '<li><b>Pictures</b>: contact pictures on each phone, Instagram and X pictures, X banners, group icons, wallpapers.</li>'+
        '<li><b>Texte français</b>, or any table on the left (Conversations, Posts, Websites…), for words.</li></ol>'+
        '<p>Everything you change shows in the phone on the right straight away and is kept in this browser.</p>'+
        '<button class="st-btn pri" data-s="readerExport">Export the game for players</button>'+
        '<p>You get one file, <code>no-signs-of-foul-play.html</code>, with every picture, recording and video inside. Rename it <code>index.html</code> and upload it to your site in place of the old one. Players never see these tools.</p></div>'+
      (NS.github ? NS.github.card() : '') +
      '<div class="st-card"><h3>Draft backup</h3><p>Your working copy is stored in this browser. Export your changes to move them to another computer.</p><button class="st-btn" data-s="exportChanges">Export my changes</button> <button class="st-btn" data-s="import">Import JSON…</button></div></div>';
    if (s === 'overview') {
      var db = !!NS.cap.db, assets = !!NS.cap.assets;
      var keys = Object.keys(NS.DRAFT);
      return head('Overview & publish') +
        '<div class="st-card"><h3>Publishing</h3><p>Your changes are saved as drafts in this browser and show up on the phone for you straight away. <b>Publish</b> sends them to everyone who opens the link.</p><div class="st-kv"><b>Shared database</b><span>' + (db ? 'Connected' : 'Not available in this view') + '</span><b>Uploads</b><span>' + (assets ? 'Available' : 'Not available in this view') + '</span><b>Unpublished</b><span>' + keys.length + ' change' + (keys.length === 1 ? '' : 's') + '</span><b>Published changes</b><span>' + Object.keys(NS.PUB).length + '</span></div>' +
        '<div class="st-row" style="margin-top:12px"><button class="st-btn pri" data-s="publish"' + (keys.length && db ? '' : ' disabled') + '>Publish ' + keys.length + ' change' + (keys.length === 1 ? '' : 's') + '</button><button class="st-btn" data-s="discardAll"' + (keys.length ? '' : ' disabled') + '>Discard drafts</button></div>' +
        (keys.length ? '<div class="st-pills" style="margin-top:10px">' + keys.map(function (k) { return '<span class="st-pill">' + esc(k) + (NS.DRAFT[k].__deleted ? ' (delete)' : '') + '</span>'; }).join('') + '</div>' : '') +
        '<p style="margin-top:10px;font-size:12px;color:#777">Readers who aren’t signed in to Claude see the version built into the page, without your published changes. Ask Claude to “bake in my published edits” to update that copy.</p></div>' +
        '<div class="st-card"><h3>Backup</h3><p>Export copies your changes (or the whole story) as JSON. Import loads JSON back as drafts.</p><div class="st-row"><button class="st-btn" data-s="exportChanges">Export my changes</button><button class="st-btn" data-s="exportAll">Export whole story</button><button class="st-btn" data-s="import">Import JSON…</button></div></div>' +
        '<div class="st-card"><h3>At a glance</h3><div class="st-kv">' + ['devices', 'convs', 'photos', 'audio', 'docs', 'requests', 'events'].map(function (t) { return '<b>' + tableName(t) + '</b><span>' + Object.keys(NS.ST[t]).length + '</span>'; }).join('') + '<b>Messages</b><span>' + NS.list('convs').reduce(function (n, c) { return n + (c.msgs || []).length; }, 0) + '</span></div></div></div>';
    }
    if (s === 'test') {
      var reqs = NS.list('requests').sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      var flags = Object.keys(NS.S.flags).sort();
      return head('Test & preview') +
        '<div class="st-card"><h3>Preview</h3><div class="st-row"><label class="st-pill" style="cursor:pointer"><input type="checkbox" data-pv="all"' + (NS.preview.all ? ' checked' : '') + '> Show all content (ignore unlock conditions)</label><label class="st-pill" style="cursor:pointer"><input type="checkbox" data-pv="quiet"' + (NS.preview.quiet ? ' checked' : '') + '> Mute banners</label></div>' +
        '<div class="st-row"><b style="font-size:12px">Screen</b>' + [['393x852', 'iPhone 17 Pro'], ['440x956', 'Pro Max'], ['375x667', 'iPhone SE'], ['360x780', 'Android-ish']].map(function (x) { return '<button class="st-btn sm" data-size="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="st-card"><h3>Jump through the investigation</h3><p>Completes a request instantly and runs its consequences, as if a player had solved it.</p><div class="st-list">' + reqs.map(function (r) { var done = NS.S.reqDone[r.id]; return '<div class="st-item"><span class="ti"><b>' + esc(r.title) + '</b><span>' + esc(r.id) + ' · needs ' + esc([].concat(r.req || []).join(' & ')) + '</span></span>' + (done ? '<span class="st-tag pub">DONE</span>' : '<button class="st-btn sm" data-complete="' + esc(r.id) + '">Complete</button>') + '</div>'; }).join('') + '</div>' +
        '<div class="st-row" style="margin-top:8px"><button class="st-btn sm" data-s="ded">Solve the reconstruction</button><button class="st-btn sm" data-s="canon">Trigger canonical ending</button><button class="st-btn sm" data-s="alt">Trigger alternative ending</button></div></div>' +
        '<div class="st-card"><h3>Devices</h3><div class="st-row">' + NS.list('devices').map(function (d) { return '<button class="st-btn sm" data-auth="' + esc(d.id) + '">' + (NS.devAuthorized(d.id) ? '✓ ' : '+ ') + esc(d.short || d.label) + '</button>'; }).join('') + '</div><p style="font-size:12px;color:#777">Tap to authorize and switch to a device (unlocks it).</p></div>' +
        '<div class="st-card"><h3>Events & flags</h3><div class="st-row"><input class="st-search" style="margin:0;flex:1" placeholder="Add a flag, e.g. read:c_jh" data-flagin><button class="st-btn sm" data-s="addflag">Set flag</button></div><div class="st-row"><select class="st-btn" data-evsel style="height:28px">' + NS.list('events').map(function (e) { return '<option>' + esc(e.id) + '</option>'; }).join('') + '</select><button class="st-btn sm" data-s="fire">Fire event now</button></div>' +
        '<div class="st-kv" style="margin:8px 0"><b>Active device</b><span>' + esc(NS.S.active) + '</span><b>Case clock</b><span>' + esc(NS.caseNow()) + '</span><b>Phase</b><span>' + esc(NS.S.phase || 0) + '</span><b>Pending actions</b><span>' + NS.S.pending.length + '</span><b>Saved evidence</b><span>' + NS.S.savedOrder.length + '</span></div>' +
        '<div class="st-pills">' + flags.map(function (f) { return '<span class="st-pill">' + esc(f) + ' <button data-unflag="' + esc(f) + '">×</button></span>'; }).join('') + '</div></div>' +
        '<div class="st-card"><h3>Reset</h3><div class="st-row"><button class="st-btn red" data-s="reset">Reset my progress</button><button class="st-btn" data-s="replay">Replay the opening</button></div></div></div>';
    }
    if (s === 'map') return head('Progression map', '<button class="st-btn sm" data-s="remap">Refresh</button>') + '<div class="st-legend"><span><i style="background:#dbe3ff"></i>Request</span><span><i style="background:#ffe7c7"></i>Event</span><span><i style="background:#d8f3dc"></i>Device</span><span><i style="background:#f3d9fa"></i>Dialogue / ending</span><span><i style="background:#fde2e0"></i>Reconstruction</span><span>Click a box to edit it.</span></div><div class="st-map">' + mapSvg() + '</div></div>';
    if (s === 'check') return head('Check story', '<button class="st-btn pri sm" data-s="runcheck">Run checks</button>') + '<div data-checkout><p style="color:#666">Runs every validation: missing references, impossible progression, unreachable content, message order, empty apps and early spoilers. It also plays the whole investigation with a simulated perfect player to prove both endings can be reached.</p></div></div>';
    if (s === 'uploads') return head('Uploads', '<button class="st-btn pri sm" data-s="up">Upload…</button>') + '<div data-uplist><p style="color:#666">' + (NS.cap.assets ? 'Loading…' : 'Uploads are available on the published page when you are signed in as the owner.') + '</p></div></div>';
    if (s === 'bible') return head('Story bible') + NS.list('bible').sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (b) { return '<div class="st-card st-md"><div class="st-row" style="justify-content:space-between;margin:0"><h3>' + esc(b.title) + '</h3><button class="st-btn sm" data-editbible="' + esc(b.id) + '">Edit</button></div>' + NS.md(b.body) + '</div>'; }).join('') + '</div>';
    if (s === 'help') return head('Help') + '<div class="st-card st-md">' + NS.md(HELP) + '</div></div>';
    return head(s) + '</div>';
  }
  var HELP = '## How the story works\n- The player holds **Det. Kim Seokjin’s phone** (Meta → startDevice). Its content follows the case clock: nothing dated after the current case time shows up yet.\n- Everything on the phones is a **record** (a conversation, photo, note…). Each has an **id**, an optional **device**, and an optional **req** (unlock condition).\n- **Conditions** are flags. The game sets flags as the player acts:\n| Flag | Set when |\n|---|---|\n| in:deviceId | the device is unlocked |\n| visit:deviceId | the player switches to it |\n| read:convId | a conversation is opened |\n| view:id | a photo, note, mail, document, page or post is opened |\n| heard:audioId | a recording is played to the end, or its transcript is opened |\n| saved:key | an item is saved to Evidence |\n| search:word | the word is searched (web keywords) |\n| solved:noteId | a locked note is opened |\n| req:requestId | a request is solved |\n| ev:eventId | an event has fired |\n| dev:deviceId | a device is authorized |\n| c:dialogueId | a dialogue choice was made |\n| phase:N, deduced, ending:canon, ending:alt | story milestones |\n- **Evidence keys** (for requests and the reconstruction): m:convId:msgId · photos:id · notes:id · mails:id · docs:id · web:id · audio:id · calls:id · cal:id · posts:id · contacts:id · t:investigatorMessageId\n## Actions (in requests, events, dialogue)\n- { "d": 2, "msg": "namjoon", "x": "text", "id": "t_x", "img": "photoId", "doc": "docId" }: Namjoon texts Seokjin’s phone after 2 s (shows in Messages → Namjoon)\n- { "d": 2, "me": "namjoon", "x": "text", "id": "t_x" }: Seokjin’s own reply in that conversation (give it an id if players should be able to save it)\n- { "device": "sehyun", "x": "notification text" }: add a phone to the case (it appears in Evidence → Forensic images)\n- { "notify": { "title", "x", "app", "go": { "dev", "app", "r": { "v": "conv", "id": "c_x" } } } }\n- { "flag": "x" } · { "clock": "2026-02-15T21:40" } · { "phase": 4 } · { "call": { "from": "namjoon", "audio": "a_id" } } · { "sys": "system line", "thread": "seokjin" } · { "ending": "canon" }\n## Audio with subtitles\nOpen **Audio & subtitles**, upload a real recording, and write timed lines (or paste a script like `0:04 seokjin: line`). With no upload, playback runs on a timer with the subtitles.\n## Photos\nUpload a real image on any photo record. Without one, the game draws a scene (the **gen** field). Crime-scene material in this story is kept non-graphic. Please keep it that way.';

  function bindSection(main) {
    main.addEventListener('change', function (e) {
      var c = e.target;
      if (c.dataset.pv === 'all') { NS.preview.all = c.checked; if (!c.checked && !NS.devAuthorized(NS.S.active)) NS.S.active = NS.mainDev(); NS.ui.renderAll(); }
      if (c.dataset.pv === 'quiet') { NS.preview.quiet = c.checked; }
    });
    main.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.complete) { completeReq(b.dataset.complete); return; }
      if (b.dataset.auth) { var id = b.dataset.auth; NS.flag('dev:' + id); NS.D(id).auth = true; NS.D(id).unlocked = true; NS.flag('in:' + id); NS.ui.switchDevice(id); setTimeout(render, 400); return; }
      if (b.dataset.unflag) { NS.unflag(b.dataset.unflag); render(); return; }
      if (b.dataset.size) { var wh = b.dataset.size.split('x'); var sc = $('#screen'); sc.style.width = wh[0] + 'px'; sc.style.height = wh[1] + 'px'; $('#frame').style.width = (+wh[0] + 24) + 'px'; $('#frame').style.height = (+wh[1] + 24) + 'px'; NS.ui.fit(); return; }
      if (b.dataset.editbible) { state.table = 'bible'; state.id = b.dataset.editbible; render(); return; }
      var s = b.dataset.s; if (!s) return;
      if (s === 'readerExport') NS.author.exportReader();
      if (s === 'publish') publishAll();
      if (s === 'discardAll') confirmBox('Discard all drafts?', 'Every unpublished change in this browser will be removed. The Writer keeps an automatic backup.', 'Discard', function () { Promise.resolve(NS.author.snapshot && NS.author.snapshot('Before discarding', NS.author.exportDrafts ? NS.author.exportDrafts() : NS.DRAFT)).then(function () { NS.DRAFT = {}; saveDraft(); render(); }); });
      if (s === 'exportChanges') showExport(NS.author.exportDrafts ? NS.author.exportDrafts() : NS.DRAFT, 'Your unpublished changes');
      if (s === 'exportAll') showExport(NS.ST, 'The whole story (merged)');
      if (s === 'import') importJson();
      if (s === 'addflag') { var v = main.querySelector('[data-flagin]').value.trim(); if (v) { NS.flag(v); render(); } }
      if (s === 'fire') { var ev = NS.rec('events', main.querySelector('[data-evsel]').value); if (ev) { NS.S.fired[ev.id] = Date.now(); NS.S.flags['ev:' + ev.id] = Date.now(); NS.runActions((ev.do || []).map(function (a) { var c = NS.clone(a); c.d = Math.min(c.d || 0, .6); return c; }), ev.id); toast('Fired ' + ev.id); } }
      if (s === 'ded') { var dd = NS.rec('deduction', 'main'); NS.flag('deduced'); NS.S.deduction.done = true; NS.runActions(fast(dd.success), 'deduce'); toast('Reconstruction solved'); }
      if (s === 'canon' || s === 'alt') { var dl = NS.rec('dialogues', 'dl_final'); var idx = (dl.opts || []).findIndex(function (o) { return s === 'canon' ? o.canon : o.alt; }); NS.S.chosen.dl_final = idx; NS.flag('c:dl_final'); NS.runActions(fast(dl.opts[idx].then), 'dlg'); toast('Ending triggered'); }
      if (s === 'reset') confirmBox('Reset your progress?', 'This erases your own play-through in this browser. The story is not affected.', 'Reset', function () { NS.resetGame(); location.reload(); });
      if (s === 'replay') { NS.S.introDone = false; NS.S.warned = false; NS.save(true); location.reload(); }
      if (s === 'remap') render();
      if (s === 'runcheck') runChecks(main.querySelector('[data-checkout]'));
      if (s === 'up') upload('image', function (url) { copy(url); toast('Uploaded · URL copied'); render(); });
      if (s === 'copyurl') copy(b.dataset.u);
    });
    main.addEventListener('click', function (e) { var n = e.target.closest('.node'); if (n) { state.table = n.dataset.t; state.id = n.dataset.id; state.tab = 'form'; render(); } });
    if (state.sec === 'uploads' && NS.cap.assets) NS.cap.assets.list().then(function (r) {
      var box = main.querySelector('[data-uplist]'); if (!box) return;
      var list = (r && r.assets) || [];
      box.innerHTML = list.length ? '<div class="st-list">' + list.map(function (a) { var url = a.url || ('/_blob/' + a.id); return '<div class="st-item">' + (/image/.test(a.contentType) ? '<span class="thumb" style="background-image:url(\'' + esc(url) + '\')"></span>' : '') + '<span class="ti"><b>' + esc(a.name || a.id) + '</b><span>' + esc(a.contentType || '') + ' · ' + Math.round((a.sizeBytes || 0) / 1024) + ' KB</span></span><button class="st-btn sm" data-s="copyurl" data-u="' + esc(url) + '">Copy URL</button></div>'; }).join('') + '</div>' : '<p style="color:#666">No uploads yet.</p>';
    }).catch(function () { });
  }
  function fast(acts) { return (acts || []).map(function (a) { var c = NS.clone(a); c.d = Math.min(c.d || 0, .5); return c; }); }
  function completeReq(id) {
    var r = NS.rec('requests', id); if (!r) return;
    NS.S.reqDone[id] = Date.now(); NS.flag('req:' + id);
    NS.runActions(fast(r.success), 'req:' + id);
    toast('Completed ' + r.title); setTimeout(render, 300);
  }
  function copy(t) { try { navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { } }
  function showExport(obj, title) {
    var txt = JSON.stringify(obj, null, 1);
    modal('<h3>' + esc(title) + '</h3><p style="color:#666;font-size:13px">' + Math.round(txt.length / 1024) + ' KB. Copy it and keep it somewhere safe.</p><textarea readonly>' + esc(txt) + '</textarea><div class="st-row" style="margin-top:10px;justify-content:flex-end"><button class="st-btn" data-close>Close</button><button class="st-btn pri" data-copy>Copy</button></div>', function (m) { m.querySelector('[data-copy]').addEventListener('click', function () { copy(txt); }); });
  }
  function importJson() {
    modal('<h3>Import JSON</h3><p style="color:#666;font-size:13px">Paste an export. Changes (“table/id” keys) or a whole story (tables) both work. Everything comes in as drafts.</p><textarea data-in></textarea><div class="st-row" style="margin-top:10px;justify-content:flex-end"><button class="st-btn" data-close>Cancel</button><button class="st-btn pri" data-ok>Import as drafts</button></div>', function (m) {
      m.querySelector('[data-ok]').addEventListener('click', function () {
        try {
          var o = JSON.parse(m.querySelector('[data-in]').value), n = 0;
          if (NS.author.importDrafts && (o.writerDraftFormat === 1 || Object.keys(o).every(function (k) { return k.indexOf('/') > 0; }))) {
            var r = NS.author.importDrafts(o); saveDraft(); m.remove(); render();
            if (r.kept.length) alertBox(r.added + ' records imported. ' + r.kept.length + ' already had a different draft here, which was kept:\n' + r.kept.join('\n')); else toast(r.added + ' records imported as drafts');
            return;
          }
          var isFull = NS.TABLES.some(function (t) { return o[t] && typeof o[t] === 'object' && !o[t].__deleted; });
          if (isFull) { NS.TABLES.forEach(function (t) { for (var id in (o[t] || {})) { if (JSON.stringify(o[t][id]) !== JSON.stringify(NS.rec(t, id))) { NS.DRAFT[t + '/' + id] = o[t][id]; n++; } } }); }
          else for (var k in o) { if (k.indexOf('/') > 0) { NS.DRAFT[k] = o[k]; n++; } }
          saveDraft(); m.remove(); toast(n + ' records imported as drafts'); render();
        } catch (e) { alertBox('That isn’t valid JSON: ' + e.message); }
      });
    });
  }
  function docId(k) { return k.replace('/', '~'); }
  function publishAll() {
    var db = NS.cap.db; if (!db) { alertBox('Publishing needs the shared database, which is available on the published page when you are signed in.'); return; }
    var keys = Object.keys(NS.DRAFT); var done = 0, failed = [];
    var btn = root.querySelector('[data-s="publish"]'); if (btn) { btn.disabled = true; btn.textContent = 'Publishing…'; }
    (function next(i) {
      if (i >= keys.length) {
        toast(done + ' published' + (failed.length ? ', ' + failed.length + ' failed' : ''));
        if (failed.length) alertBox('Some changes could not be published:\n' + failed.join('\n'));
        saveDraft(); render(); return;
      }
      var k = keys[i], rec = NS.DRAFT[k];
      db.doc('story/' + docId(k)).set({ k: k, rec: rec, at: Date.now() }).then(function () { NS.PUB[k] = rec; delete NS.DRAFT[k]; done++; next(i + 1); }).catch(function (e) { failed.push(k + ' — ' + (e && (e.code || e.message) || e)); next(i + 1); });
    })(0);
  }
  function unpublishKey(k) {
    var db = NS.cap.db;
    delete NS.DRAFT[k];
    if (!db) { saveDraft(); render(); return; }
    db.doc('story/' + docId(k)).delete().then(function () { delete NS.PUB[k]; NS.mergeStory(); saveDraft(); toast('Reverted'); render(); }).catch(function (e) { alertBox('Could not revert: ' + (e.code || e.message || e)); });
  }

  /* ---------------- progression map ---------------- */
  function producers() {
    var P = {};
    function add(flag, node) { (P[flag] = P[flag] || []).push(node); }
    function acts(list, node) { (list || []).forEach(function (a) { if (a.device) add('dev:' + a.device, node); if (a.flag) [].concat(a.flag).forEach(function (f) { add(f, node); }); if (a.phase !== undefined) add('phase:' + a.phase, node); if (a.ending) add('ending:' + a.ending, node); }); }
    NS.list('requests').forEach(function (r) { var n = { t: 'requests', id: r.id }; add('req:' + r.id, n); acts(r.success, n); });
    NS.list('events').forEach(function (e) { var n = { t: 'events', id: e.id }; add('ev:' + e.id, n); acts(e.do, n); });
    NS.list('dialogues').forEach(function (d) { var n = { t: 'dialogues', id: d.id }; add('c:' + d.id, n); (d.opts || []).forEach(function (o) { acts(o.then, n); }); });
    var dd = NS.rec('deduction', 'main'); if (dd) { var n = { t: 'deduction', id: 'main' }; add('deduced', n); acts(dd.success, n); }
    NS.list('devices').forEach(function (d) { add('in:' + d.id, { t: 'devices', id: d.id }); add('visit:' + d.id, { t: 'devices', id: d.id }); });
    return P;
  }
  function condFlags(req) { var out = []; [].concat(req || []).forEach(function (x) { String(x).split('|').forEach(function (a) { a = a.trim().replace(/^!/, ''); if (a) out.push(a); }); }); return out; }
  function mapSvg() {
    var P = producers(), nodes = {}, edges = [];
    function key(n) { return n.t + '/' + n.id; }
    function addNode(t, id, title, conds) { nodes[t + '/' + id] = { t: t, id: id, title: title, conds: conds }; }
    NS.list('devices').forEach(function (d) { addNode('devices', d.id, d.short || d.label, d.id === (NS.M.startDevice || 'jimin') ? ['introDone'] : ['dev:' + d.id]); });
    NS.list('requests').forEach(function (r) { addNode('requests', r.id, r.title, condFlags(r.req)); });
    NS.list('events').forEach(function (e) { addNode('events', e.id, e.id, condFlags(e.when)); });
    NS.list('dialogues').forEach(function (d) { addNode('dialogues', d.id, d.id, condFlags(d.req)); });
    var dd = NS.rec('deduction', 'main'); if (dd) addNode('deduction', 'main', 'Reconstruction', condFlags(dd.req));
    for (var k in nodes) {
      var n = nodes[k];
      n.conds.forEach(function (f) { (P[f] || []).forEach(function (p) { var pk = key(p); if (pk !== k && nodes[pk]) edges.push([pk, k, f]); }); if (/^(read|view|heard|saved|search|solved):/.test(f)) n.content = (n.content || 0) + 1; });
    }
    /* depth: longest chain of prerequisites (top to bottom) */
    var incoming = {}; edges.forEach(function (e) { (incoming[e[1]] = incoming[e[1]] || []).push(e[0]); });
    var depth = {};
    function dep(k, stack) { if (depth[k] !== undefined) return depth[k]; if (stack[k]) return 0; stack[k] = 1; var d = 0; (incoming[k] || []).forEach(function (src) { d = Math.max(d, dep(src, stack) + 1); }); delete stack[k]; depth[k] = d; return d; }
    Object.keys(nodes).forEach(function (k) { dep(k, {}); });
    var rows = {}; Object.keys(nodes).forEach(function (k) { (rows[depth[k]] = rows[depth[k]] || []).push(k); });
    var W = 168, H = 38, GX = 14, GY = 34, PER = 3, pos = {}, y = 16, maxX = 0;
    Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
      rows[r].forEach(function (k, i) { pos[k] = { x: 44 + (i % PER) * (W + GX), y: y + Math.floor(i / PER) * (H + 10) }; maxX = Math.max(maxX, pos[k].x + W); });
      pos['row' + r] = y; y += Math.ceil(rows[r].length / PER) * (H + 10) - 10 + GY;
    });
    var ncol = 0, maxY = y;
    var col = { requests: '#dbe3ff', events: '#ffe7c7', devices: '#d8f3dc', dialogues: '#f3d9fa', deduction: '#fde2e0' };
    var svgW = maxX + 20, svgH = maxY;
    var s = '<svg width="' + svgW + '" height="' + svgH + '" viewBox="0 0 ' + svgW + ' ' + svgH + '"><defs><marker id="ah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#9aa0ad"/></marker></defs>';
    Object.keys(rows).forEach(function (r) { s += '<text x="6" y="' + (pos['row' + r] + 24) + '" fill="#aaa" font-size="11" font-weight="700">' + (+r + 1) + '</text>'; });
    edges.forEach(function (e) { var a = pos[e[0]], b = pos[e[1]]; if (!a || !b) return; var x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y; s += '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + 26) + ',' + x2 + ' ' + (y2 - 26) + ',' + x2 + ' ' + y2 + '" fill="none" stroke="#b7bcc7" stroke-width="1.2" marker-end="url(#ah)"><title>' + esc(e[2]) + '</title></path>'; });
    Object.keys(nodes).forEach(function (k) { var n = nodes[k], p = pos[k]; s += '<g class="node" data-t="' + n.t + '" data-id="' + esc(n.id) + '"><rect x="' + p.x + '" y="' + p.y + '" width="' + W + '" height="' + H + '" rx="8" fill="' + col[n.t] + '" stroke="#9aa0ad"/><text x="' + (p.x + 8) + '" y="' + (p.y + 16) + '" fill="#1b1c1f" font-weight="700">' + esc(String(n.title).slice(0, 26)) + '</text><text x="' + (p.x + 8) + '" y="' + (p.y + 30) + '" fill="#666">' + esc(n.t.replace(/s$/, '') + (n.content ? ' · ' + n.content + ' content gate' + (n.content > 1 ? 's' : '') : '')) + '</text><title>' + esc(n.conds.join(' & ')) + '</title></g>'; });
    return s + '</svg>';
  }

  /* ---------------- checks ---------------- */
  function runChecks(out) {
    var issues = [];
    function I(level, txt) { issues.push([level, txt]); }
    var S = NS.ST;
    var has = function (t, id) { return S[t] && S[t][id]; };
    var keyOk = function (k) { var p = String(k).split(':'); if (p[0] === 'm') { var c = S.convs[p[1]]; return c && (c.msgs || []).some(function (m) { return m.id === p[2]; }); } if (p[0] === 't') return true; return has(p[0], p.slice(1).join(':')); };
    for (var id in S.convs) { var c = S.convs[id];
      (c.members || []).forEach(function (m) { if (!has('characters', m)) I('err', 'Conversation ' + id + ': unknown member “' + m + '”'); });
      (c.devices || []).forEach(function (d) { if (!has('devices', d)) I('err', 'Conversation ' + id + ': unknown device “' + d + '”'); });
      var prev = ''; (c.msgs || []).forEach(function (m) { if (m.f !== 'sys' && !has('characters', m.f)) I('err', 'Conversation ' + id + ': unknown sender “' + m.f + '”'); if (m.img && !has('photos', m.img)) I('err', 'Conversation ' + id + ': missing photo ' + m.img); if (!m.draft && m.t < prev) I('warn', 'Conversation ' + id + ': message ' + m.id + ' is earlier than the one before it'); if (!m.draft) prev = m.t; if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(m.t || '')) I('err', 'Conversation ' + id + ': bad timestamp on ' + m.id); });
      if ((c.members || []).length && (c.devices || []).some(function (d) { return S.devices[d] && (c.members || []).indexOf(S.devices[d].owner) < 0; })) I('warn', 'Conversation ' + id + ': shown on a device whose owner isn’t a member');
    }
    ['photos', 'notes', 'mails', 'calls', 'cal', 'contacts', 'audio'].forEach(function (t) { for (var id in S[t]) { var r = S[t][id], d = r.device; if (d && d !== 'evidence' && d !== 'world' && [].concat(d).some(function (x) { return !has('devices', x); })) I('err', t + ' ' + id + ': unknown device ' + d); } });
    for (var aid in S.audio) (S.audio[aid].lines || []).forEach(function (l, i) { if (!has('characters', l.who)) I('err', 'Audio ' + aid + ': unknown speaker “' + l.who + '”'); if (i && l.s < S.audio[aid].lines[i - 1].s) I('warn', 'Audio ' + aid + ': subtitle ' + (i + 1) + ' starts before the previous one'); });
    for (var pid in S.posts) (S.posts[pid].imgs || []).forEach(function (p) { if (!has('photos', p)) I('err', 'Post ' + pid + ': missing photo ' + p); });
    for (var rid in S.requests) (S.requests[rid].groups || []).forEach(function (g) { (g.any || []).forEach(function (k) { if (!keyOk(k)) I('err', 'Request ' + rid + ': evidence key “' + k + '” does not exist'); }); });
    var dd = S.deduction.main; if (dd) (dd.steps || []).forEach(function (st) { (st.any || []).forEach(function (k) { if (!keyOk(k)) I('err', 'Reconstruction ' + st.id + ': evidence key “' + k + '” does not exist'); }); });
    /* flags with no producer */
    var P = producers();
    var autoPrefix = /^(in|visit|read|view|heard|saved|search|solved|open|dev|flagged|passfail|notefail|compared|used|c|req|ev|phase|ending):|^(introDone|deduced|deduceTry|endSeen|always|never)$/;
    var seenFlags = {};
    function scan(req, where) { condFlags(req).forEach(function (f) { if (autoPrefix.test(f)) { if (/^(req|ev|c):/.test(f) && !P[f]) I('err', where + ': waits for “' + f + '”, which nothing produces'); if (/^dev:/.test(f) && !P[f] && f !== 'dev:' + (NS.M.startDevice || 'jimin')) I('warn', where + ': waits for “' + f + '”, but no action authorizes that device'); return; } if (!P[f] && !seenFlags[f]) { seenFlags[f] = 1; I('warn', where + ': custom flag “' + f + '” is never set by any action'); } }); }
    NS.list('requests').forEach(function (r) { scan(r.req, 'Request ' + r.id); });
    NS.list('events').forEach(function (e) { scan(e.when, 'Event ' + e.id); });
    NS.list('dialogues').forEach(function (d) { scan(d.req, 'Dialogue ' + d.id); });
    /* empty apps */
    NS.list('devices').forEach(function (d) { (d.apps || []).forEach(function (a) { var map = { messages: 'convs', photos: 'photos', notes: 'notes', mail: 'mails', files: 'docs', calendar: 'cal', voicememos: 'audio', phone: 'calls' }; var t = map[a]; if (!t) return; var n = NS.list(t, function (r) { return t === 'convs' ? (r.devices || []).indexOf(d.id) >= 0 : [].concat(r.device || []).indexOf(d.id) >= 0; }).length; if (!n && !(d.restricted && d.restricted[a])) I('warn', 'Device ' + d.id + ': ' + a + ' is empty'); }); });
    /* solver */
    var res = NS.solve({ path: 'canon' }), res2 = NS.solve({ path: 'alt' });
    ['ending:canon'].forEach(function (f) { if (!res.flags[f]) I('err', 'The canonical ending cannot be reached'); });
    if (!res2.flags['ending:alt']) I('warn', 'The alternative ending cannot be reached');
    NS.list('devices').forEach(function (d) { if (!res.flags['in:' + d.id]) I('err', 'Device ' + d.id + ' can never be unlocked'); });
    var unseen = [];
    ['convs', 'photos', 'notes', 'mails', 'docs', 'web', 'cal', 'audio', 'calls', 'posts'].forEach(function (t) { for (var id in S[t]) { var r = S[t][id]; if (r.device === 'world') continue; if (!res.seen[t + '/' + id] && !res2.seen[t + '/' + id]) unseen.push(t + '/' + id); } });
    if (unseen.length) I('warn', 'Never visible in a full play-through (' + unseen.length + '): ' + unseen.join(', '));
    /* spoilers: what is visible before the personal phone */
    var early = NS.solve({ path: 'canon', stopAt: 'dev:seokjin' });
    var words = (NS.M.spoilerWords || ['half-brother', 'half brother', 'Kim Mira', 'planned surname change', 'It’s done', 'Sehyunie']);
    var spoil = [];
    ['convs', 'notes', 'mails', 'docs', 'web', 'audio', 'posts'].forEach(function (t) { for (var id in S[t]) { if (!early.seen[t + '/' + id]) continue; var txt = JSON.stringify(S[t][id]); words.forEach(function (w) { if (txt.indexOf(w) >= 0) spoil.push(t + '/' + id + ' mentions “' + w + '”'); }); } });
    spoil.forEach(function (x) { I('warn', 'Possible early spoiler (visible before Seokjin’s personal phone): ' + x); });
    var errs = issues.filter(function (x) { return x[0] === 'err'; }).length, warns = issues.length - errs;
    out.innerHTML = '<div class="st-issue ' + (errs ? 'err' : 'ok') + '"><b>' + (errs ? errs + ' problem' + (errs > 1 ? 's' : '') : 'No blocking problems') + '</b> · ' + warns + ' note' + (warns === 1 ? '' : 's') + ' · simulated play-through: ' + res.log.length + ' steps, both endings ' + (res.flags['ending:canon'] && res2.flags['ending:alt'] ? 'reachable ✓' : 'NOT both reachable') + '</div>' +
      issues.map(function (x) { return '<div class="st-issue ' + x[0] + '">' + esc(x[1]) + '</div>'; }).join('') +
      '<details style="margin-top:10px"><summary>Simulated play-through log</summary><pre style="font-size:11px;white-space:pre-wrap">' + esc(res.log.join('\n')) + '</pre></details>';
  }
})();

