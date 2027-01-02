
/* os.js — the phone shell: lock, home, app windows, gestures, notifications, switcher */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, $ = NS.$, $$ = NS.$$;
  var ui = NS.ui = {};
  NS.apps = NS.apps || {};
  var root, els = {};
  var APPNAMES = { messages: 'Messages', phone: 'Phone', photos: 'Photos', notes: 'Notes', mail: 'Mail', safari: 'Safari', files: 'Files', calendar: 'Calendar', voicememos: 'Voice Memos', settings: 'Settings', contacts: 'Contacts', glimpse: 'Instagram', chirp: 'X', reddit: 'Reddit', evidence: 'Evidence' };
  ui.appName = function (a) { var n = NS.M && NS.M.appNames && NS.M.appNames[a]; return n || APPNAMES[a] || a; };

  /* ---------------- helpers for apps ---------------- */
  var h = NS.h = {};
  /* Pictures drawn as SVG (initials, logos) go straight into the page. As image files the browser decoded
     them again at every redraw, so they blinked in and out. Only plain shapes and text are let through. */
  var drawn = {}, SHAPES = /^(svg|g|rect|circle|ellipse|path|line|polygon|text|tspan)$/, ATTRS = /^(viewbox|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|d|points|width|height|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity|transform|text-anchor|dominant-baseline|font-family|font-weight|font-size|letter-spacing|xmlns)$/i;
  h.avImg = function (src) {
    var plain = '<img src="' + esc(src) + '" alt="" decoding="sync">';
    if (!/^data:image\/svg\+xml/i.test(src)) return plain;
    if (drawn[src] !== undefined) return drawn[src] || plain;
    drawn[src] = '';
    try {
      var cut = src.indexOf(','), raw = src.slice(cut + 1);
      var root = new DOMParser().parseFromString(/;base64/i.test(src.slice(0, cut)) ? atob(raw) : decodeURIComponent(raw), 'image/svg+xml').documentElement;
      var ok = [root].concat([].slice.call(root.querySelectorAll('*'))).every(function (n) {
        return SHAPES.test(n.nodeName) && [].slice.call(n.attributes).every(function (a) { return ATTRS.test(a.name) && !/url\(|javascript:/i.test(a.value); });
      });
      if (ok && root.nodeName === 'svg') { root.setAttribute('aria-hidden', 'true'); root.setAttribute('data-drawn', ''); drawn[src] = new XMLSerializer().serializeToString(root); }
    } catch (e) {}
    return drawn[src] || plain;
  };
  h.av = function (who, size, cls, contact) {
    size = size || 40;
    var c = NS.rec('characters', who);
    var masked = NS.S && NS.S.active === 'sehyun' && who === 'seokjin' && !NS.ok('req:r_family');
    if (masked) c = {name:'Hyung',color:'#737783'};
    var saved = !masked && NS.S && (contact || NS.list('contacts', k => k.device === NS.S.active && k.char === who && k.avatar && NS.visible(k,NS.S.active))[0]);
    var name = c ? c.name : (who || '?');
    var col = (c && c.color) || '#8e939c';
    /* a contact can carry its own picture on this phone, or 'none' for initials only */
    var img = saved && saved.avatar === 'none' ? '' : NS.safeUrl(saved && saved.avatar || c && c.avatar);
    var inner = img ? h.avImg(img) : esc(c && c.emoji ? c.emoji : NS.initials(name));
    return '<span class="av ' + (cls || '') + '" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .38) + 'px;background:' + (img ? '#222' : 'linear-gradient(' + col + ',' + shade(col) + ')') + '">' + inner + '</span>';
  };
  /* Official case-file portrait: board, dossiers, interviews and phone selection.
     Pictures inside a phone (contacts, messages, social apps) keep using h.av. */
  h.portrait = function (who, size) {
    var c = NS.rec('characters', who), src = NS.safeUrl(c && c.portrait);
    if (!src) return h.av(who, size);   // no official portrait: same picture as before
    return '<span class="av portrait" data-portrait="' + esc(who) + '" style="width:' + size + 'px;height:' + size + 'px;background:#222"><img src="' + esc(src) + '" alt=""></span>';
  };
  h.avGroup = function (members, size, conv) {
    if (conv && conv.avatar) return h.av(conv.name || 'Group', size, '', {avatar:conv.avatar});
    size = size || 40; var s = Math.round(size * .66);
    var m = members.slice(0, 2);
    return '<span class="av grp2" style="width:' + size + 'px;height:' + size + 'px">' + m.map(w => h.av(w,s)).join('') + '</span>';
  };
  function shade(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    var n = parseInt(m[1], 16), r = (n >> 16) * .72, g = ((n >> 8) & 255) * .72, b = (n & 255) * .72;
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  h.nav = function (o) {
    o = o || {};
    var left = o.back !== undefined ? '<button class="nb glass" data-a="back" aria-label="Back">' + NS.ic.back + (o.back ? '<span>' + esc(o.back) + '</span>' : '') + '</button>' : (o.left || '<span></span>');
    return '<div class="nav' + (o.always ? ' always' : '') + '">' + left + '<div class="nt2">' + esc(o.title || '') + '</div>' + (o.right ? '<div class="nbs">' + o.right + '</div>' : '<span></span>') + '</div><div class="navfade"></div>';
  };
  h.icbtn = function (icon, act, data, label) { return '<button class="nb icon glass" data-a="' + act + '"' + (data || '') + ' aria-label="' + esc(label || act) + '">' + icon + '</button>'; };
  /* Documents and screenshots are typeset from the case text. Every other picture is a photograph:
     if no real photograph has been supplied, the phone shows it as a file the extraction could not recover. */
  var DOC_SCENES = { note: 1, paper: 1, letter: 1, screenshot: 1, cert: 1, text: 1 };
  NS.isDocPhoto = function (p) { return !!(p && !p.src && p.gen && DOC_SCENES[p.gen.s]); };
  // Keep the author's shared archive and gallery record intact. Writer uploads win.
  function photoSource(p) {
    return NS.safeUrl(p.src) || (p.id === 'p_courtyard_sunset' ? NS.safeUrl('media/roll-courtyard-505f7c26.webp') : '');
  }
  NS.photoPending = function (p) { return !!(p && !photoSource(p) && !NS.isDocPhoto(p)); };
  NS.isCctv = function (p) { return !!(p && p.gen && p.gen.s === 'cctv'); };
  var tileCache = {};
  NS.missingTile = function (p) {
    var lang = NS.language ? NS.language() : 'en', key = p.id + '|' + lang;
    if (tileCache[key]) return tileCache[key];
    var cctv = NS.isCctv(p);
    var label = NS.tr ? NS.tr(cctv ? 'Frame not exported' : 'Not recovered') : (cctv ? 'Frame not exported' : 'Not recovered');
    var sub = cctv ? String((p.gen && p.gen.ts) || '').replace(/-/g, '/') : (p.t ? NS.hm(p.t, true) : '');
    var h0 = NS.hash(p.id) % 360;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h0 + ',8%,17%)"/><stop offset="1" stop-color="hsl(' + ((h0 + 40) % 360) + ',8%,11%)"/></linearGradient></defs>' +
      '<rect width="600" height="600" fill="url(#g)"/>' +
      (cctv ? '<g fill="none" stroke="#8d939c" stroke-width="7" stroke-linejoin="round"><rect x="236" y="234" width="104" height="72" rx="10"/><path d="M340 258l34-20v64l-34-20"/></g>'
            : '<g fill="none" stroke="#8d939c" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><rect x="230" y="222" width="140" height="108" rx="14"/><path d="M246 314l34-36 24 22 22-26 30 40"/><circle cx="330" cy="252" r="9"/><path d="M216 352l168-148" stroke="#6d727a"/></g>') +
      '<text x="300" y="392" text-anchor="middle" font-family="-apple-system,system-ui,Helvetica,Arial,sans-serif" font-size="30" font-weight="600" fill="#b9bdc4">' + esc(label) + '</text>' +
      (sub ? '<text x="300" y="432" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="24" fill="#80858d">' + esc(sub) + '</text>' : '') + '</svg>';
    return (tileCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  };
  h.photoUrl = function (id) {
    var p = NS.rec('photos', id); if (!p) return '';
    var src = photoSource(p); if (src) return src;
    if (NS.photoPending(p)) return NS.missingTile(p);
    return NS.genPhoto(p.gen || { s: 'sky' }, id);
  };
  NS.wallUrl = function (w) {
    w = w || {};
    if (w.img && NS.safeUrl(w.img)) return NS.safeUrl(w.img);
    var p = w.photo && NS.rec('photos', w.photo);
    return p && !NS.photoPending(p) ? h.photoUrl(w.photo) : '';
  };
  h.lp = function (key) { return ' data-lp="' + esc(key) + '"'; };
  h.savedMark = function (key) { return NS.isSaved(key) ? ' saved' : ''; };
  h.empty = function (t, s) { return '<div class="empty"><b>' + esc(t) + '</b>' + esc(s || '') + '</div>'; };

  /* ---------------- theme ---------------- */
  ui.isDark = function (devId) {
    var D = NS.D(devId), dv = NS.dev(devId);
    var t = D.theme || dv.theme || 'light';
    if (t === 'auto') return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    return t === 'dark';
  };
  function applyTheme() {
    var s = NS.S.settings;
    root.classList.toggle('dark', ui.isDark());
    root.classList.toggle('reduce', !s.motion);
    root.style.setProperty('--ts', s.text || 1);
  }
  ui.applyTheme = applyTheme;

  /* ---------------- sound ---------------- */
  var actx = null;
  function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } return actx; }
  ui.sound = function (kind) {
    var s = NS.S.settings; if (s.mute || !s.vol) return;
    var a = audio(); if (!a) return;
    if (a.state === 'suspended') a.resume().catch(function () { });
    var t = a.currentTime, g = a.createGain(); g.connect(a.destination);
    var v = s.vol * .25;
    function tone(f, st, dur, type, vol) { var o = a.createOscillator(); var gg = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; gg.gain.setValueAtTime(0, t + st); gg.gain.linearRampToValueAtTime(vol || v, t + st + .01); gg.gain.exponentialRampToValueAtTime(.0001, t + st + dur); o.connect(gg); gg.connect(g); o.start(t + st); o.stop(t + st + dur + .02); }
    if (kind === 'notif') { tone(1318, 0, .18); tone(1760, .09, .28); }
    else if (kind === 'live') { tone(880, 0, .16, 'sine', v * .9); tone(1175, .12, .32, 'sine', v * .9); }
    else if (kind === 'lock') { tone(180, 0, .05, 'square', v * .5); }
    else if (kind === 'unlock') { tone(520, 0, .05, 'triangle', v * .5); tone(780, .04, .06, 'triangle', v * .4); }
    else if (kind === 'key') { tone(1900, 0, .02, 'square', v * .12); }
    else if (kind === 'sent') { tone(1046, 0, .07, 'sine', v * .5); tone(1568, .05, .12, 'sine', v * .45); }
    else if (kind === 'err') { tone(220, 0, .12, 'sawtooth', v * .35); tone(180, .1, .16, 'sawtooth', v * .35); }
    else if (kind === 'ring') { for (var i = 0; i < 4; i++) { tone(1046, i * .2, .12); tone(1318, i * .2 + .1, .12); } }
    else if (kind === 'save') { tone(988, 0, .08, 'triangle', v * .6); tone(1480, .06, .12, 'triangle', v * .5); }
  };
  ui.haptic = function (ms) { if (NS.S.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms || 10); } catch (e) { } };

  /* ---------------- mount ---------------- */
  ui.mount = function () {
    var screen = $('#screen');
    screen.innerHTML = '<div class="os" id="os">' +
      '<div class="wall"></div><div class="home"></div><div class="lock"></div><div class="pass"></div>' +
      '<div class="appwin"><div class="stack"></div></div>' +
      '<div class="folderView"></div><div class="spot"></div><div class="ncenter"></div><div class="ccenter"></div><div class="switcher"></div>' +
      '<div class="call"></div><div class="banners"></div>' +
      '<div class="sbar"></div><div class="island"><span class="ia"></span><span class="ia2"></span></div>' +
      '<div class="tzL" style="position:absolute;top:0;left:0;width:45%;height:46px;z-index:75"></div><div class="tzR" style="position:absolute;top:0;right:0;width:40%;height:46px;z-index:75"></div>' +
      '<div class="edge" style="position:absolute;top:110px;left:0;width:18px;bottom:120px;z-index:76"></div>' +
      '<div class="homezone"><div class="homebar"></div></div><div id="layer"></div><div class="devswap"></div></div>';
    root = $('#os');
    ['wall', 'home', 'lock', 'pass', 'appwin', 'folderView', 'spot', 'ncenter', 'ccenter', 'switcher', 'call', 'banners', 'sbar', 'island', 'homebar', 'homezone', 'devswap', 'tzL', 'tzR', 'edge'].forEach(function (c) { els[c] = root.querySelector('.' + c); });
    els.layer = $('#layer');
    els.stack = root.querySelector('.appwin .stack');
    bindGestures();
    root.addEventListener('click', onClick);
    bindLongPress();
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (closeOverlays()) return; if (NS.D().app) ui.back(true); }
    });
    setInterval(function () { renderStatus(); }, 15000);
  };
  ui.root = function () { return root; };

  /* ---------------- top-level render ---------------- */
  ui.renderAll = function () {
    if (!root) return;
    applyTheme();
    var D = NS.D(), dv = NS.dev();
    renderWall();
    renderStatus();
    if (!D.unlocked && !NS.preview.all) { renderLock(); showLock(true); }
    else {
      showLock(false);
      renderHome();
      if (D.app) openApp(D.app, null, true); else closeAppWin(true);
    }
    renderIsland();
  };
  function renderWall() {
    var dv = NS.dev(), w = dv.wallpaper || {};
    var url = NS.wallUrl(w);
    els.wall.classList.toggle('default-work', !url && dv.id === NS.mainDev() && w.label === 'Default');
    els.wall.style.backgroundImage = url ? 'url("' + url + '")' : '';
    els.wall.style.background = url ? '' : (w.css || 'linear-gradient(160deg,#2b3550,#121624)');
    if (url) { els.wall.style.backgroundImage = 'url("' + url + '")'; els.wall.style.backgroundSize = 'cover'; els.wall.style.backgroundPosition = 'center'; }
    NS.detailBackground?.(els.wall,url);
  }
  function renderStatus() {
    if (!els.sbar) return;
    var now = NS.caseNow();
    var dv = NS.dev();
    var bat = dv.battery || 64;
    var batCol = bat < 20 ? '#ff453a' : 'currentColor';
    var onImage = NS.S && NS.S.active !== NS.mainDev();
    if (els.tzL) { els.tzL.style.left = onImage ? '118px' : '0'; els.tzL.style.width = onImage ? 'calc(45% - 118px)' : '45%'; }
    var D0 = NS.D(), crumb = D0 && D0.crumb && D0.app === D0.crumb.to ? D0.crumb : null;
    var left = crumb ? '<button class="sbback" data-a="crumbBack" aria-label="' + esc(NS.copy('Back to ','Retour à ','Volver a ') + NS.tr(ui.appName(crumb.from))) + '">◀ ' + esc(ui.appName(crumb.from)) + '</button>' : onImage ? '<button class="sbback" data-a="backMain" aria-label="Back to his phone">◀ Evidence</button>' : '<span>' + NS.clockTxt(now) + '</span>';
    if (els.tzL) { els.tzL.style.left = (onImage || crumb) ? '118px' : '0'; els.tzL.style.width = (onImage || crumb) ? 'calc(45% - 118px)' : '45%'; }
    els.sbar.innerHTML = left + '<span class="r">' +
      '<svg width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3.2" height="4" rx=".8" fill="currentColor"/><rect x="5" y="5.5" width="3.2" height="6.5" rx=".8" fill="currentColor"/><rect x="10" y="3" width="3.2" height="9" rx=".8" fill="currentColor"/><rect x="15" y="0" width="3.2" height="12" rx=".8" fill="currentColor" opacity="' + (dv.signal === 'none' ? .3 : 1) + '"/></svg>' +
      (dv.signal === 'none' ? '<span style="font-size:13px;font-weight:600">' + esc(dv.carrier || 'SOS') + '</span>' : '<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.3c2.4 0 4.6.9 6.3 2.4l1.2-1.3A10.6 10.6 0 0 0 8.5.5 10.6 10.6 0 0 0 1 3.4l1.2 1.3a9 9 0 0 1 6.3-2.4zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3a7.3 7.3 0 0 0-9.8 0l1.2 1.3c1-.9 2.3-1.4 3.7-1.4zm0 3.5c-.6 0-1.1.2-1.5.6L8.5 11.6 10 10c-.4-.4-.9-.6-1.5-.6z" fill="currentColor"/></svg>') +
      '<span class="bat"><svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="22" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="' + (19 * bat / 100).toFixed(1) + '" height="9" rx="2.2" fill="' + batCol + '"/><path d="M24.5 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45"/></svg></span></span>';
    var D = NS.D();
    var lightTop = D.app && (D.unlocked || NS.preview.all) && !ui.isDark() && !ui._darkTop;
    els.sbar.classList.toggle('dark', !!lightTop);
    els.homebar.classList.toggle('dark', !!lightTop);
  }
  ui.renderStatus = renderStatus;

  /* ---------------- Dynamic Island ---------------- */
  var islandState = null;
  ui.island = function (st) { islandState = st; renderIsland(); };
  function renderIsland() {
    var st = islandState; var il = els.island; if (!il) return;
    il.classList.remove('act', 'big');
    var a = il.querySelector('.ia'), b = il.querySelector('.ia2');
    a.innerHTML = ''; b.innerHTML = '';
    if (!st) return;
    il.classList.add(st.big ? 'big' : 'act');
    if (st.kind === 'rec') { a.innerHTML = '<span class="spin"></span>'; b.innerHTML = '<span class="ia" style="opacity:1;font-size:12px">' + esc(st.text || 'Recovering') + '</span>'; }
    if (st.kind === 'audio') { a.innerHTML = NS.ic.wave.replace('width="22"', 'width="16"').replace('height="22"', 'height="16"'); b.innerHTML = '<span class="bars"><i></i><i></i><i></i><i></i></span>'; }
    if (st.kind === 'call') { a.innerHTML = '<span style="color:#30d158">' + NS.ic.phone + '</span>'; b.innerHTML = '<span style="font-size:12px;opacity:1" class="ia">' + esc(st.text || '') + '</span>'; }
  }

  /* ---------------- lock screen ---------------- */
  function lockNotifs() {
    var dv = NS.dev(), now = NS.devNow();
    return (dv.lock || []).filter(function (n) { return NS.ok(n.req) && NS.timeOk(n.t, NS.S.active); }).slice().sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  }
  function ntHtml(n, extra) {
    var app = n.app || 'messages';
    var icon = app === 'evidence' || app === 'news' ? (app === 'news' ? '<svg viewBox="0 0 60 60" class="ai-svg"><rect width="60" height="60" fill="#e8343a"/><text x="30" y="40" text-anchor="middle" font-size="28" font-weight="800" fill="#fff" font-family="Georgia">C</text></svg>' : NS.appIconSvg('evidence')) : NS.appIconSvg(app);
    var when = n.live ? 'now' : NS.rel(n.t, NS.devNow());
    // Live notices age on the case clock, so a jump to another day never shows yesterday's message as "2m ago".
    if (n.live && n.t) { var mins = Math.max(0, Math.round((NS.pd(NS.caseNow()) - NS.pd(n.t)) / 60000)); var hrs = Math.floor(mins / 60), cp = NS.copy || function (en) { return en; }; when = mins < 1 ? 'now' : mins < 60 ? cp(mins + 'm ago', 'il y a ' + mins + ' min', 'hace ' + mins + ' min') : mins < 1440 ? cp(hrs + 'h ago', 'il y a ' + hrs + ' h', 'hace ' + hrs + ' h') : NS.rel(n.t, NS.caseNow()); }
    var avatar = n.from ? '<span style="position:absolute;right:-3px;bottom:-3px">' + '</span>' : '';
    return '<button class="nt ' + (extra || '') + (n.count > 1 ? ' stack' : '') + '" data-a="notifGo" data-n="' + esc(n.id || '') + '">' +
      '<span class="ni">' + icon + avatar + '</span><span class="nb"><span class="nh"><b>' + esc(n.title || ui.appName(app)) + '</b><span>' + esc(when) + '</span></span>' +
      (n.live ? '<span class="live">' + (n.kind === 'device' ? 'EVIDENCE · ADDED TO THE CASE' : 'EVIDENCE · CASE 2026-HS-0211') + '</span>' : '') +
      '<span class="nx">' + esc(NS.catalog&&NS.chatText&&(n.localeKey||n.chatFull)?NS.chatText(n):n.x||'') + '</span>' + (n.count > 1 ? '<span class="napp">' + (n.count - 1) + ' more notification' + (n.count > 2 ? 's' : '') + '</span>' : '') + '</span></button>';
  }
  ui.ntHtml = ntHtml;
  function renderLock() {
    var dv = NS.dev(), now = NS.caseNow();
    var ns = lockNotifs();
    els.lock.innerHTML = '<div class="ldate">' + esc(NS.longDate(now)) + '</div><div class="ltime">' + esc(NS.clockTxt(now)) + '</div>' +
      (NS.S.active === NS.mainDev() ? '' : '<div class="lsrc glass-dark">' + esc(NS.field(dv,'source') || NS.tr('Forensic image')) + ' · ' + esc(NS.field(dv,'label')) + '</div>') +
      '<div class="lnotifs">' + ns.map(function (n, i) { n.id = n.id || ('ln' + i); return ntHtml(n, 'glass-dark'); }).join('') + '</div>' +
      '<div class="lbot"><span class="glass-dark">' + NS.ic.sun.replace('width="20"', 'width="22"') + '</span><span class="glass-dark"><svg width="22" height="22" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 7 10 4.5h4L15.5 7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span></div>' +
      '<div class="swipe">' + (needsCode() ? 'Swipe up to unlock' : 'Swipe up to open') + '</div>';
    if (NS.D().lockScroll) { var l = els.lock.querySelector('.lnotifs'); if (l) l.scrollTop = 99999; }
    var ln = els.lock.querySelector('.lnotifs'); if (ln) ln.scrollTop = ln.scrollHeight;
  }
  function needsCode() { var dv = NS.dev(); return !!dv.passcode && !NS.has('in:' + NS.S.active); }
  function showLock(on) {
    clearPassEntry();
    els.lock.classList.toggle('out', !on);
    els.home.classList.toggle('behind', on);
    els.wall.classList.toggle('dim', false);
    if (on) { els.appwin.classList.remove('on'); }
    els.pass.classList.remove('on');
  }
  ui.unlockAttempt = function () {
    if (NS.preview.all) { ui.renderAll(); ui.home(); return; }
    if (needsCode()) { renderPass(); els.pass.classList.add('on'); els.lock.classList.add('out'); els.wall.classList.add('dim'); return; }
    finishUnlock();
  };
  function finishUnlock() {
    var D = NS.D(); D.unlocked = true;
    NS.flag('in:' + NS.S.active);
    ui.sound('unlock'); ui.haptic(12);
    els.wall.classList.remove('dim');
    els.pass.classList.remove('on');
    NS.save();
    renderHome(); showLock(false);
    if (D.app) openApp(D.app, null, true);
    renderStatus();
  }
  var code = '', passTimer = null;
  function clearPassEntry() {
    clearTimeout(passTimer);
    passTimer = null;
    code = '';
  }
  function renderPass() {
    clearPassEntry();
    var dv = NS.dev(), D = NS.D();
    var keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']];
    var len = String(dv.passcode).length;
    els.pass.innerHTML = '<h3>Enter Passcode</h3><div class="dots">' + new Array(len + 1).join('<i></i>') + '</div>' +
      (D.tries >= 3 && dv.passHint ? '<div class="phint">' + esc(dv.passHint) + '</div>' : '') +
      '<div class="pad">' + keys.map(function (k) { return '<button class="glass-dark" data-a="pk" data-k="' + k[0] + '">' + k[0] + '<small>' + k[1] + '</small></button>'; }).join('') + '<span></span><button class="glass-dark" data-a="pk" data-k="0">0</button><span></span></div>' +
      '<div class="pbot"><button data-a="passCancel">Cancel</button><button data-a="pk" data-k="del">Delete</button></div>';
  }
  function passKey(k) {
    if (passTimer !== null || !els.pass.classList.contains('on')) return;
    var id = NS.S.active, dv = NS.dev(), D = NS.D(), len = String(dv.passcode).length;
    if (k === 'del') { code = code.slice(0, -1); }
    else if (code.length < len) { code += k; ui.sound('key'); ui.haptic(6); }
    var dots = $$('.pass .dots i', root); dots.forEach(function (d, i) { d.classList.toggle('on', i < code.length); });
    if (code.length !== len) return;
    passTimer = setTimeout(function () {
      if (NS.S.active !== id || !els.pass.classList.contains('on')) { clearPassEntry(); return; }
      if (code === String(dv.passcode)) { NS.flag('solved:pass:' + id); finishUnlock(); return; }
      D.tries = (D.tries || 0) + 1;
      NS.save(); ui.sound('err'); ui.haptic(60);
      els.pass.querySelector('.dots').classList.add('shake');
      passTimer = setTimeout(renderPass, 460);
      if (D.tries === 3) NS.flag('passfail:' + id);
    }, 140);
  }

  /* ---------------- home screen ---------------- */
  function appBadge(app) {
    var n = 0, devId = NS.S.active;
    try {
      if (app === 'evidence') { for (var k in NS.S.unread) n += NS.S.unread[k]; }
      else if (NS.apps[app] && NS.apps[app].badge) n = NS.apps[app].badge(devId) || 0;
    } catch (e) { }
    return n ? '<span class="badge">' + (n > 99 ? '99+' : n) + '</span>' : '';
  }
  function iconHtml(app, inDock) {
    var now = NS.caseNow(), d = NS.pd(now);
    var opt = app === 'calendar' ? { day: new Intl.DateTimeFormat(NS.language(),{weekday:'short',timeZone:'UTC'}).format(d).replace(/\.$/,'').toUpperCase(), date: String(d.getUTCDate()) } : null;
    return '<button class="app-ic" data-a="openApp" data-app="' + app + '" aria-label="' + esc(ui.appName(app)) + '"><span class="ai">' + NS.appIconSvg(app, opt) + '</span>' + appBadge(app) + '<span class="lbl">' + esc(ui.appName(app)) + '</span></button>';
  }
  function widgetHtml(w) {
    if (w.widget === 'photo') {
      var p = NS.rec('photos', w.id), wid = w.id, label = w.label;
      /* iOS only features photos it actually has: fall back to the newest real photo on this phone */
      if (!p || NS.photoPending(p)) {
        var dev = NS.S.active, alt = NS.list('photos', function (x) { var d = x.device; return (Array.isArray(d) ? d.indexOf(dev) >= 0 : d === dev) && !NS.photoPending(x) && !NS.isDocPhoto(x) && !x.hidden && !x.deleted && NS.visible(x, dev) && (!x.t || x.t <= NS.devNow(dev)); }).sort(function (a, b) { return (b.t || '') > (a.t || '') ? 1 : -1; })[0];
        if (!alt) return '';
        p = alt; wid = alt.id; label = 'Featured Photo';
      }
      return '<button class="widget photo glass" data-a="openApp" data-app="photos" data-r="' + esc(JSON.stringify({ v: 'photo', id: wid })) + '" style="background-image:url(\'' + h.photoUrl(wid) + '\')"><span class="wcap">' + esc(label || (p && p.cap) || 'Featured Photo') + '</span><span class="wl">Photos</span></button>';
    }
    if (w.widget === 'cal') {
      var now = NS.caseNow(), d = NS.pd(now);
      var devId = NS.S.active;
      var evs = NS.list('cal', function (e) { return e.device === devId && NS.ok(e.req) && e.start >= now.slice(0, 10); }).sort(function (a, b) { return a.start < b.start ? -1 : 1; }).slice(0, 2);
      return '<button class="widget cal glass" data-a="openApp" data-app="calendar"><span class="wd">' + NS.DAYS[d.getUTCDay()] + '</span><span class="wn">' + d.getUTCDate() + '</span>' + (evs.length ? evs.map(function (e) { return '<span class="we">' + esc(e.title) + '<br><span style="opacity:.6">' + esc(NS.longDate(e.start).split(',')[0]) + (e.allDay ? '' : ' ' + NS.hm(e.start)) + '</span></span>'; }).join('') : '<span class="we" style="opacity:.6;border-color:transparent">No more events</span>') + '<span class="wl">Calendar</span></button>';
    }
    if (w.widget === 'note') {
      var n = NS.rec('notes', w.id);
      return '<button class="widget note glass-dark" data-a="openApp" data-app="notes" data-r="' + esc(JSON.stringify({ v: 'note', id: w.id })) + '"><span class="wt">' + esc(n ? n.title : 'Notes') + '</span><span class="wb">' + esc(n && !n.lock ? NS.excerpt(n.body,140) : 'Locked note') + '</span><span class="wl">Notes</span></button>';
    }
    if (w.widget === 'text') return '<div class="widget glass-dark" style="justify-content:flex-end"><span style="font-size:13px;opacity:.7">' + esc(w.label || '') + '</span><span style="font-size:17px;font-weight:600;line-height:1.25;white-space:pre-wrap">' + esc(w.text || '') + '</span></div>';
    return '';
  }
  function renderHome() {
    var dv = NS.dev();
    var pages = dv.home || [[]];
    var dock = dv.dock || [];
    var html = '<div class="pages">' + pages.map(function (pg) {
      return '<div class="page">' + pg.map(function (it) {
        if (typeof it === 'string') return iconHtml(it);
        if (it.widget) return widgetHtml(it);
        if (it.folder) return '<button class="app-ic folder-ic" data-a="openFolder" data-f="' + esc(JSON.stringify(it)) + '"><span class="ai">' + it.apps.slice(0, 4).map(function (a) { return '<span class="mini">' + NS.appIconSvg(a) + '</span>'; }).join('') + '</span><span class="lbl">' + esc(it.folder) + '</span></button>';
        return '';
      }).join('') + '</div>';
    }).join('') + '</div>' +
      (pages.length > 1 ? '<div class="pdots">' + pages.map(function (p, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '') +
      '<button class="hsearch glass-dark" data-a="spotlight">' + NS.ic.search + ' Search</button>' +
      '<div class="dock glass-dark">' + dock.map(function (a) { return iconHtml(a, true); }).join('') + '</div>';
    els.home.innerHTML = html;
    var pg = els.home.querySelector('.pages');
    if (pg && pages.length > 1) pg.addEventListener('scroll', function () { var i = Math.round(pg.scrollLeft / pg.clientWidth); $$('.pdots i', els.home).forEach(function (d, j) { d.classList.toggle('on', i === j); }); });
  }
  ui.renderHome = renderHome;

  /* ---------------- app windows ---------------- */
  function ctx() { var id = NS.S.active; return { devId: id, dev: NS.dev(id), D: NS.D(id), now: NS.devNow(id) }; }
  ui.ctx = ctx;
  function navOf(app) {
    if (app === 'evidence') { NS.S.evNav = NS.S.evNav || [{ v: 'root' }]; return NS.S.evNav; }
    var D = NS.D(); D.nav[app] = D.nav[app] || [{ v: 'root' }]; return D.nav[app];
  }
  ui.navOf = navOf;
  function openApp(app, route, silent) {
    var D = NS.D(), dv = NS.dev();
    if (!NS.apps[app]) return;
    if (app !== 'evidence' && dv.apps && dv.apps.indexOf(app) < 0 && !NS.preview.all) { ui.toast('This app isn’t on this device'); return; }
    closeOverlays();
    D.app = app;
    var st = navOf(app);
    if (route) { if (route.reset) { st.length = 0; st.push({ v: 'root' }); } var r2 = NS.clone(route); delete r2.reset; if (r2.v && r2.v !== 'root') st.push(r2); else if (r2.v === 'root') { st.length = 0; st.push(r2); } }
    NS.flag('open:' + app + '@' + NS.S.active, true);
    els.appwin.classList.add('on');
    els.home.classList.add('behind');
    renderView(silent ? null : 'open');
    NS.save();
  }
  ui.openApp = openApp;
  function closeAppWin(silent) {
    els.appwin.classList.remove('on');
    els.home.classList.remove('behind');
    ui._darkTop = false;
    renderStatus();
  }
  ui.home = function () {
    closeOverlays();
    var D = NS.D();
    if (!D.unlocked && !NS.preview.all) return;
    D.crumb = null;
    if (D.app) { saveScroll(); D.app = null; NS.save(); closeAppWin(); renderHome(); }
    else { var pg = els.home.querySelector('.pages'); if (pg) pg.scrollTo({ left: 0, behavior: 'smooth' }); }
    if (ui.stopAudio) ui.stopAudio();
  };
  ui.push = function (route) {
    var D = NS.D(); if (!D.app) return;
    saveScroll();
    navOf(D.app).push(route);
    NS.save();
    renderView('push');
  };
  ui.replace = function (route) { var D = NS.D(); var st = navOf(D.app); st[st.length - 1] = route; NS.save(); renderView(); };
  ui.back = function (fromKey) {
    var D = NS.D(); if (!D.app) return;
    var st = navOf(D.app);
    if (ui.stopAudio) ui.stopAudio();
    if (st.length > 1) { saveScroll(); st.pop(); NS.save(); renderView('pop'); }
    else if (fromKey) ui.home();
  };
  ui.route = function () { var D = NS.D(); if (!D.app) return null; var st = navOf(D.app); return st[st.length - 1]; };
  function rkey(app, r) { return app + ':' + (r ? (r.v + ':' + (r.id || '') + ':' + (r.sub || '') + (r.tab ? ':' + r.tab : '') + (r.ptab ? ':' + r.ptab : '') + (r.q ? ':' + r.q : '')) : ''); }
  function scrollStore() { var D = NS.D(); if (D.app === 'evidence') { NS.S.evScroll = NS.S.evScroll || {}; return NS.S.evScroll; } return D.scroll; }
  function saveScroll() {
    var D = NS.D(); if (!D.app) return;
    var v = els.stack.querySelector('.view .scroll'); if (!v) return;
    var k = rkey(D.app, ui.route());
    scrollStore()[k] = v.scrollTop;
    scrollStore()[k + '#b'] = v.scrollHeight - v.scrollTop - v.clientHeight < 90;
  }
  ui.saveScroll = saveScroll;
  function renderView(anim) {
    var D = NS.D(); var app = D.app; if (!app) return;
    var A = NS.apps[app]; var r = ui.route(); var c = ctx();
    // Native apps take the system glass; third-party apps keep their own look (design pass, 12 Dec).
    els.appwin.dataset.app = app; els.appwin.classList.toggle('native', ['glimpse', 'chirp', 'reddit', 'spotify'].indexOf(app) < 0);
    var dv = NS.dev();
    var html;
    ui._darkTop = false;
    if (app !== 'evidence' && dv.restricted && dv.restricted[app] && !NS.preview.all) {
      html = '<div class="view">' + h.nav({ left: '<span></span>' }) + '<div class="restricted">' + NS.ic.lock.replace('width="18"', 'width="40"').replace('height="18"', 'height="40"') + '<b>Not in this backup</b>' + esc(dv.restricted[app]) + '</div></div>';
    } else {
      try { html = A.render(r, c); } catch (e) { console.error(e); html = '<div class="view">' + h.nav({ back: '' }) + h.empty('Something went wrong', String(e.message || e)) + '</div>'; }
    }
    var old = els.stack.querySelector('.view');
    NS.player?.stopWithin(els.stack);
    if (old && old._cleanup) old._cleanup();
    els.stack.innerHTML = html;
    var v = els.stack.querySelector('.view');
    if (v && !v.querySelector('.nav [data-a="back"]')) {
      var back = document.createElement('button');
      back.className = 'phone-back'; back.dataset.a = 'phoneBack';
      var label = navOf(app).length > 1 ? 'Back' : 'Home';
      back.setAttribute('aria-label', label); back.innerHTML = NS.ic.back + '<span>' + label + '</span>';
      var navBar = v.querySelector('.nav');
      if (navBar) { var leading = navBar.firstElementChild; leading.before(back); if (leading && !leading.textContent.trim() && !leading.querySelector('button,svg')) leading.remove(); else if (leading) leading.classList.add('nav-leading'); }
      else { v.classList.add('with-back'); v.prepend(back); }
    }
    if (v && app === 'evidence' && NS.evTabsHtml) { var evTabs = NS.evTabsHtml(r); if (evTabs) { v.insertAdjacentHTML('beforeend', evTabs); v.classList.add('has-evtabs'); } }
    if (v && anim === 'push') v.classList.add('push-in');
    if (v && anim === 'pop') v.classList.add('pop-in');
    var sc = v && v.querySelector('.scroll');
    var key = rkey(app, r);
    if (sc) {
      var saved = scrollStore()[key];
      if (v.dataset.bottom && (saved === undefined || scrollStore()[key + '#b'] !== false)) {
        sc.scrollTop = sc.scrollHeight;
        /* images arrive after layout: keep the newest message in view */
        Array.prototype.forEach.call(sc.querySelectorAll('img'), function (img) { if (!img.complete) img.addEventListener('load', function () { if (sc.scrollHeight - sc.scrollTop - sc.clientHeight < 400) sc.scrollTop = sc.scrollHeight; }); });
      }
      else if (saved !== undefined) sc.scrollTop = saved;
      var nav = v.querySelector('.nav');
      var onS = function () { if (nav) nav.classList.toggle('scrolled', sc.scrollTop > 36); };
      onS();
      var t = null;
      sc.addEventListener('scroll', function () { onS(); clearTimeout(t); t = setTimeout(saveScroll, 120); }, { passive: true });
    }
    if (A.after) try { A.after(v, r, c); } catch (e) { console.error(e); }
    renderStatus();
    dismissOpenConversationBanners();
    NS.emit('view', app, r);
  }
  ui.renderView = renderView;
  ui.rerender = function () { if (NS.D().app) { saveScroll(); renderView(); } };
  ui.refreshHome = function () { if (!NS.D().app) renderHome(); };

  /* ---------------- device switching ---------------- */
  ui.switchDevice = function (id, then) {
    if (!NS.devAuthorized(id)) return;
    closeOverlays();
    if (ui.stopAudio) ui.stopAudio();
    saveScroll();
    if (id === NS.S.active) { if (then) then(); return; }
    // The device changes after the fade, but keypad input ends at selection.
    clearPassEntry();
    els.pass.classList.remove('on');
    els.devswap.classList.add('on');
    setTimeout(function () {
      var previous = NS.S.active;
      NS.S.active = id; NS.D(id).auth = true; NS.save();
      if (!NS.preview.all && previous === 'jimin' && id === NS.mainDev() && NS.has('in:jimin')) {
        // Old saves may already have the original automatic opening queued.
        if (NS.S.pending.some(function (p) { return p.src === 'e_unlock' && (p.a.me || p.a.msg || p.a.flag === 'ask_start'); })) NS.flag('legacy_unlock_report');
        NS.flag('returned:jimin');
      }
      NS.flag('visit:' + id);
      ui.renderAll();
      setTimeout(function () { els.devswap.classList.remove('on'); if (then) then(); }, 60);
    }, 230);
  };
  ui.go = function (g) {
    if (!g) return;
    if ((g.thread || g.app === 'evidence') && !g.dev) g = Object.assign({}, g, { dev: NS.mainDev() });
    var after = function () {
      var D = NS.D();
      if (g.thread || g.app === 'evidence') {
        var r = g.thread ? { v: 'thread', id: g.thread } : (g.r || null);
        if (!D.unlocked && !NS.preview.all) { openEvidenceOverLock(r); return; }
        openApp('evidence', r ? { reset: true, v: r.v, id: r.id } : { reset: true, v: 'root' });
        return;
      }
      if (!D.unlocked && !NS.preview.all) { ui.toast('Unlock the device first'); return; }
      if (g.app && g.crumb && D.app && D.app !== g.app) {
        /* one app handing off to another on the same phone: iOS keeps a way back in the status bar */
        var from = D.app; saveScroll(); openApp(g.app, g.r || null);
        if (D.app === g.app) { D.crumb = { from: from, to: g.app }; NS.save(); renderStatus(); }
        return;
      }
      if (g.app && g.stack) {
        var dv0 = NS.dev(); if (dv0.apps && dv0.apps.indexOf(g.app) < 0 && !NS.preview.all) { ui.toast('This app isn’t on this device'); return; }
        var st0 = navOf(g.app); st0.length = 0; g.stack.forEach(function (r0) { st0.push(NS.clone(r0)); });
        if (NS.D().tabs) delete NS.D().tabs[g.app];
        openApp(g.app, null); return;
      }
      if (g.app) openApp(g.app, g.r ? Object.assign({ reset: true }, g.r) : { reset: true, v: 'root' });
    };
    if (g.dev && g.dev !== NS.S.active) ui.switchDevice(g.dev, after); else after();
  };
  function openEvidenceOverLock(r) {
    /* Evidence is a system app: it can open even while the current device is locked */
    var D = NS.D();
    D.app = 'evidence';
    var st = navOf('evidence'); st.length = 0; st.push({ v: 'root' }); if (r && r.v !== 'root') st.push(r);
    els.appwin.classList.add('on');
    renderView('open');
  }
  ui.openEvidence = function (r) {
    var main = NS.mainDev();
    if (NS.S.active !== main && NS.devAuthorized(main)) { ui.switchDevice(main, function () { ui.openEvidence(r); }); return; }
    var D = NS.D(); if (!D.unlocked && !NS.preview.all) openEvidenceOverLock(r); else openApp('evidence', r ? Object.assign({ reset: true }, r) : { reset: true, v: 'root' });
  };

  /* ---------------- overlays: NC, CC, switcher, spotlight, folder ---------------- */
  function closeOverlays() {
    var any = false;
    ['ncenter', 'ccenter', 'switcher', 'spot', 'folderView'].forEach(function (k) { if (els[k] && els[k].classList.contains('on')) { els[k].classList.remove('on'); any = true; } });
    if (els.layer.innerHTML) { closeLayer(); any = true; }
    return any;
  }
  ui.closeOverlays = closeOverlays;
  ui.openNC = function () {
    var live = NS.S.notifs.filter(function (n) { return n.live; });
    var dv = NS.dev();
    var hist = lockNotifs();
    els.ncenter.innerHTML = '<div class="bgblur"></div><div class="ncin"><div class="nch"><h3>Notifications</h3>' + (live.length ? '<button data-a="ncClear">Clear</button>' : '') + '</div>' +
      (live.length ? '<div class="nsec">Evidence · live investigation</div>' + live.slice(0, 40).map(function (n) { return ntHtml(n, 'glass-dark'); }).join('') : '<div class="nsec">No new investigation updates</div>') +
      (hist.length ? '<div class="nsec">' + NS.copy('On ','Sur ','En ') + esc(NS.field(dv,'label') || NS.tr('this device')) + ' · '+NS.tr('recovered')+'</div>' + hist.map(function (n, i) { n.id = n.id || ('ln' + i); return ntHtml(n, 'glass-dark'); }).join('') : '') +
      '</div><button class="nc-dismiss" data-a="closeOv" aria-label="Close"></button>';
    els.ncenter.classList.add('on');
  };
  ui.openCC = function () {
    var s = NS.S.settings, dark = ui.isDark();
    els.ccenter.innerHTML = '<div class="bgblur" data-a="closeOv"></div><div class="ccgrid">' +
      '<button class="cct glass-dark' + (dark ? ' on' : '') + '" data-a="ccDark">' + NS.ic.moon + '<span>Dark</span></button>' +
      '<button class="cct glass-dark' + (s.mute ? ' on' : '') + '" data-a="ccMute">' + NS.ic.bellOff + '<span>Silent</span></button>' +
      '<button class="cct glass-dark' + (!s.motion ? ' on' : '') + '" data-a="ccMotion">' + NS.ic.motion + '<span>Reduce Motion</span></button>' +
      '<button class="cct glass-dark" data-a="ccText">' + NS.ic.aa + '<span>Text ' + Math.round((s.text || 1) * 100) + '%</span></button>' +
      '<button class="cct wide glass-dark" data-a="switcher">' + NS.ic.devices + '<span><b style="display:block">Recovered devices</b><span class="mut">' + NS.devList().length + ' authorized</span></span></button>' +
      '<button class="cct tall glass-dark" data-a="noop" aria-label="Brightness"><span class="fillv" style="height:70%"></span>' + NS.ic.sun + '</button>' +
      '<div class="cct tall glass-dark" style="padding:0;position:relative"><input type="range" min="0" max="1" step="0.05" value="' + (s.vol || 0) + '" data-in="vol" aria-label="Volume" style="position:absolute;inset:0;opacity:0;cursor:ns-resize;writing-mode:vertical-lr;direction:rtl;width:100%;height:100%"><span class="fillv" style="height:' + Math.round((s.mute ? 0 : s.vol) * 100) + '%"></span><span style="position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:center;color:#111;z-index:1">' + NS.ic.speaker + '</span></div>' +
      '<button class="cct wide glass-dark" data-a="openEvidenceCC">' + NS.appIconSvg('evidence').replace('class="ai-svg"', 'class="ai-svg" style="width:30px;height:30px;border-radius:8px"') + '<span><b style="display:block">Evidence</b><span class="mut">Case 2026-HS-0211</span></span></button>' +
      '</div>';
    els.ccenter.classList.add('on');
    var vol = els.ccenter.querySelector('[data-in=vol]');
    if (vol) vol.addEventListener('input', function () { s.vol = +vol.value; s.mute = false; NS.player?.syncVolume(); NS.save(); var f = vol.parentNode.querySelector('.fillv'); f.style.height = Math.round(s.vol * 100) + '%'; });
  };
  ui.openSwitcher = function () {
    closeOverlays();
    var list = NS.devList();
    var cur = NS.S.active;
    els.switcher.innerHTML = '<div class="bgblur" data-a="closeOv"></div><h4>Recovered devices · ' + list.length + '</h4><div class="sw">' + list.map(function (d) {
      var w = d.wallpaper || {}, url = NS.wallUrl(w);
      var D = NS.D(d.id), now = NS.caseNow();
      var unread = devUnread(d.id);
      return '<button class="swc' + (d.id === cur ? ' cur' : '') + '" data-a="swDev" data-d="' + esc(d.id) + '"><span class="shead">' + h.portrait(d.owner, 44) + '<span>' + esc(d.label || d.id) + '</span></span>' +
        '<span class="scard" style="' + (url ? 'background-image:url(\'' + url + '\')' : 'background:' + (w.css || '#333')) + '"><span class="stime">' + esc(NS.clockTxt(now)) + '</span>' + (unread ? '<span class="badge ublob" style="position:absolute">' + unread + '</span>' : '') +
        '<span class="sin glass-dark">' + esc(d.source || 'Recovered device') + '<br><b>' + (NS.preview.all || D.unlocked || !d.passcode ? (D.app ? NS.copy('Last open: ','Dernière app ouverte : ','Última app abierta: ') + esc(NS.tr(ui.appName(D.app))) : 'Unlocked') : 'Locked · passcode required') + '</b></span></span>' +
        '<span class="ssub">' + esc(d.sub || '') + '</span></button>';
    }).join('') + '</div><div class="swhint">Tap a device to switch · Evidence keeps one shared case file</div>';
    els.switcher.classList.add('on');
    var strip = els.switcher.querySelector('.sw'), current = strip.querySelector('.cur');
    if (current) strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
    NS.flag('used:switcher', true);
  };
  function devUnread(id) {
    var n = 0;
    (NS.S.notifs || []).forEach(function (x) { if (x.live && !x.read && x.go && x.go.dev === id) n++; });
    return n;
  }
  ui.openSpotlight = function (q) {
    els.spot.innerHTML = '<div class="bgblur" data-a="closeOv"></div><div class="sres"></div><div class="sbar2 glass">' + NS.ic.search + '<input id="spotq" type="search" placeholder="Search" autocomplete="off" enterkeyhint="search" value="' + esc(q || '') + '"><button class="circbtn" data-a="closeOv" aria-label="Close">' + NS.ic.close + '</button></div>';
    els.spot.classList.add('on');
    var inp = $('#spotq', els.spot);
    var res = els.spot.querySelector('.sres');
    var run = function () { res.innerHTML = NS.spotlightHtml ? NS.spotlightHtml(inp.value) : ''; };
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { NS.searched(inp.value); run(); inp.blur(); } });
    run();
    setTimeout(function () { inp.focus(); }, 80);
  };

  /* ---------------- banners ---------------- */
  var bannerQ = [], bannerOn = false, activeBanner = null;
  function messageIsOpen(n) {
    if (!n || n.kind === 'device' || !n.go || !NS.S) return false;
    var D = NS.D(), r = ui.route(), g = n.go;
    if ((!D.unlocked && !NS.preview.all) || !r || !els.appwin.classList.contains('on')) return false;
    if (g.dev && g.dev !== NS.S.active) return false;
    if (n.app === 'messages' && g.app === 'messages') {
      return D.app === 'messages' && r.v === 'conv' && g.r && g.r.v === 'conv' && r.id === g.r.id;
    }
    return n.app === 'evidence' && !!g.thread && ui.viewingThread && ui.viewingThread() === g.thread;
  }
  function markBannerRead(n) {
    if (!n.read) { n.read = true; NS.save(); }
  }
  function dismissOpenConversationBanners() {
    bannerQ = bannerQ.filter(function (n) {
      if (!messageIsOpen(n)) return true;
      markBannerRead(n); return false;
    });
    if (activeBanner && messageIsOpen(activeBanner.n)) {
      markBannerRead(activeBanner.n);
      activeBanner.kill(true);
    }
  }
  ui.banner = function (n) {
    if (!root) return;
    if (NS.preview.studio && NS.preview.quiet) return;
    if (messageIsOpen(n)) { markBannerRead(n); return; }
    bannerQ.push(n); if (!bannerOn) nextBanner();
    if (NS.D().app === null) renderHome(); else refreshBadges();
  };
  function refreshBadges() { /* home icons are re-rendered on next home visit */ }
  function nextBanner() {
    var n = bannerQ.shift();
    while (n && messageIsOpen(n)) { markBannerRead(n); n = bannerQ.shift(); }
    if (!n) { bannerOn = false; return; }
    bannerOn = true;
    if (n.sound !== false) { ui.sound(n.live ? 'live' : 'notif'); ui.haptic(18); }
    var b = document.createElement('div'); b.className = 'banner';
    b.innerHTML = ntHtml(n, 'glass');
    els.banners.appendChild(b);
    if(!islandState){
      els.island.classList.add('receiving');
      setTimeout(()=>els.island.classList.remove('receiving'),510);
    }
    var gone = false, timer;
    var kill = function (immediate) {
      if (gone) return;
      gone = true; clearTimeout(timer);
      activeBanner = null;
      b.classList.remove('on');
      if (immediate === true) { b.remove(); nextBanner(); }
      else setTimeout(function () { b.remove(); nextBanner(); }, 400);
    };
    activeBanner = { n: n, kill: kill };
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (!gone) b.classList.add('on'); }); });
    var sy = null;
    b.addEventListener('pointerdown', function (e) { sy = e.clientY; });
    b.addEventListener('pointerup', function (e) { if (sy !== null && sy - e.clientY > 20) { kill(); sy = null; } });
    b.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); goNotif(n); kill(true); });
    timer = setTimeout(kill, n.kind === 'device' ? 6500 : 4800);
  }
  function goNotif(n) {
    if (!n) return;
    n.read = true; NS.save();
    if (n.go) ui.go(n.go); else if (n.app === 'evidence') ui.openEvidence();
  }

  /* ---------------- toast / dialogs / sheets / context menu ---------------- */
  var toastT;
  ui.toast = function (txt, icon) {
    var t = root.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast glass'; root.appendChild(t); }
    t.innerHTML = (icon || '') + esc(txt);
    t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1900);
  };
  function closeLayer() {
    var l = els.layer;
    NS.player?.stopWithin(l);
    var closing = Array.from(l.children);
    l.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); });
    setTimeout(function () {
      closing.forEach(function (node) { if (node.parentNode === l) node.remove(); });
    }, 260);
  }
  ui.closeLayer = closeLayer;
  ui.dialog = function (o) {
    var l = els.layer;
    NS.player?.stopWithin(l);
    l.innerHTML = '<div class="dlg' + (o.systemAlert ? ' ios-alert' : '') + '" role="' + (o.systemAlert ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-labelledby="dlgTitle"><div class="db glass"><h4 id="dlgTitle">' + esc(o.title || '') + '</h4>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') + (o.input ? '<input id="dlgIn" type="' + (o.input.type || 'text') + '" placeholder="' + esc(o.input.ph || '') + '" autocomplete="off">' : '') +
      '<div class="bts' + ((o.buttons || []).length > 2 ? ' stack' : '') + '">' + (o.buttons || [{ label: 'OK', pri: true }]).map(function (b, i) { return '<button class="' + (b.pri ? 'pri' : '') + (b.destructive ? ' destructive' : '') + '" data-i="' + i + '">' + esc(b.label) + '</button>'; }).join('') + '</div></div></div>';
    var d = l.querySelector('.dlg');
    requestAnimationFrame(function () { d.classList.add('on'); var inp = $('#dlgIn', l); if (inp) inp.focus(); });
    $$('.bts button', d).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var b = (o.buttons || [{}])[+btn.dataset.i] || {};
        var val = $('#dlgIn', l) ? $('#dlgIn', l).value : null;
        var keep = b.fn ? b.fn(val) === false : false;
        if (!keep) closeLayer();
      });
    });
    var inp = $('#dlgIn', l);
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var pri = d.querySelector('.bts .pri'); if (pri) pri.click(); } });
  };
  ui.confirmRestart = function () {
    var fr = NS.language() === 'fr';
    ui.dialog({
      systemAlert: true,
      title: fr ? 'Recommencer l’enquête ?' : 'Restart the investigation?',
      text: fr ? 'Toute ta progression, tes preuves enregistrées et tes notes seront perdues. Cette action est irréversible.' : 'You’ll lose all your progress, saved evidence and notes. This cannot be undone.',
      buttons: [
        { label: fr ? 'Annuler' : 'Cancel' },
        { label: fr ? 'Recommencer' : 'Restart', pri: true, destructive: true, fn: function () { NS.resetGame(); location.reload(); } }
      ]
    });
  };
  ui.sheet = function (o) {
    var l = els.layer;
    NS.player?.stopWithin(l);
    l.innerHTML = '<div class="scrim" data-a="closeLayer"></div><div class="sheet' + (o.glass ? ' glass' : '') + '"><div class="grab"></div><div class="sh"><h3>' + esc(o.title || '') + '</h3><button class="circbtn" data-a="closeLayer" aria-label="Close">' + NS.ic.close + '</button></div><div class="sb">' + (o.html || '') + '</div></div>';
    requestAnimationFrame(function () { $$('.scrim,.sheet', l).forEach(function (x) { x.classList.add('on'); }); });
    if (o.after) o.after(l.querySelector('.sheet'));
    return l.querySelector('.sheet');
  };
  ui.ctxMenu = function (x, y, items, preview) {
    var l = els.layer;
    NS.player?.stopWithin(l);
    var rect = root.getBoundingClientRect(), sc = rect.width / root.offsetWidth;
    var lx = (x - rect.left) / sc, ly = (y - rect.top) / sc;
    var W = root.offsetWidth, H = root.offsetHeight;
    l.innerHTML = '<div class="scrim" data-a="closeLayer"></div>' + (preview ? '<div class="ctxprev">' + preview + '</div>' : '') + '<div class="ctx glass">' + items.map(function (it, i) { return it === '-' ? '<hr>' : '<button data-i="' + i + '" class="' + (it.red ? 'red' : '') + '"><span>' + esc(it.label) + '</span>' + (it.icon || '') + '</button>'; }).join('') + '</div>';
    var m = l.querySelector('.ctx');
    var mh = items.length * 46 + 12;
    var left = Math.max(12, Math.min(W - 262, lx - 125)), top = Math.max(60, Math.min(H - mh - 30, ly + 10));
    m.style.left = left + 'px'; m.style.top = top + 'px';
    var pv = l.querySelector('.ctxprev'); if (pv) { pv.style.left = Math.max(12, Math.min(W - 312, lx - 150)) + 'px'; pv.style.top = Math.max(60, top - 10 - Math.min(160, pv.offsetHeight || 80)) + 'px'; }
    requestAnimationFrame(function () { $$('.scrim,.ctx', l).forEach(function (x2) { x2.classList.add('on'); }); });
    $$('.ctx button', l).forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var it = items[+b.dataset.i]; closeLayer(); if (it && it.fn) setTimeout(it.fn, 30); }); });
    ui.haptic(15);
  };
  /* save-to-evidence menu for any item */
  ui.itemMenu = function (key, x, y, extra) {
    if (key === 'practice:ticket' && NS.guideMenu) { NS.guideMenu(x,y); return; }
    var saved = NS.isSaved(key);
    var info = NS.itemInfo(key);
    var items = [];
    items.push({ label: saved ? 'Remove from Evidence' : 'Save to Evidence', icon: NS.ic.bookmarkFill, red: saved, fn: function () { if (saved) { NS.unsaveItem(key); ui.toast('Removed from Evidence'); } else { NS.saveItem(key); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.rerender(); } });
    if (saved) items.push({ label: 'Add a note…', icon: NS.ic.edit, fn: function () { ui.dialog({ title: 'Note on this item', input: { ph: 'What does it suggest?' }, buttons: [{ label: 'Cancel' }, { label: 'Save', pri: true, fn: function (v) { if (v) { NS.S.saved[key].note = v; NS.save(); ui.toast('Note added'); } } }] }); } });
    if (info && info.text) items.push({ label: 'Copy', icon: NS.ic.copy, fn: function () { try { navigator.clipboard.writeText(NS.tr(info.text)); ui.toast('Copied'); } catch (e) { } } });
    if (saved) items.push({ label: 'Compare with…', icon: NS.ic.compare, fn: function () { ui.openEvidence({ v: 'compare', id: key }); } });
    (extra || []).forEach(function (e) { items.push(e); });
    if (NS.preview.studio && NS.studio) items.push('-', { label: 'Edit in Studio', icon: NS.ic.edit, fn: function () { NS.studio.editKey(key); } });
    var prev = info ? '<div class="glass" style="border-radius:18px;padding:10px 12px;font-size:14px;color:var(--label);max-height:150px;overflow:hidden"><b style="display:block;font-size:12px;color:var(--label2)">' + esc(NS.tr(info.title || '')) + '</b>' + esc(NS.excerpt(info.text,180)) + '</div>' : '';
    ui.ctxMenu(x, y, items, prev);
  };

  /* ---------------- click delegation ---------------- */
  ui.actions = {
    crumbBack: function () { var D = NS.D(), cr = D.crumb; D.crumb = null; NS.save(); if (cr) { saveScroll(); openApp(cr.from); } else renderStatus(); },
    backMain: function () { ui.go({ dev: NS.mainDev(), app: 'evidence', r: { v: 'devices' } }); },
    back: function () { ui.back(true); },
    phoneBack: function () { ui.back(true); },
    openApp: function (el) { NS.D().crumb = null; var r = el.dataset.r ? JSON.parse(el.dataset.r) : null; openApp(el.dataset.app, r ? Object.assign({ reset: true }, r) : null); },
    openFolder: function (el) { var f = JSON.parse(el.dataset.f); els.folderView.innerHTML = '<h4>' + esc(f.folder) + '</h4><div class="fbox glass-dark">' + f.apps.map(function (a) { return iconHtml(a); }).join('') + '</div>'; els.folderView.classList.add('on'); },
    pk: function (el) { el.classList.add('pr'); setTimeout(function () { el.classList.remove('pr'); }, 120); passKey(el.dataset.k); },
    passCancel: function () { clearPassEntry(); els.pass.classList.remove('on'); els.lock.classList.remove('out'); els.wall.classList.remove('dim'); renderLock(); },
    spotlight: function () { ui.openSpotlight(); },
    closeOv: function () { closeOverlays(); },
    closeLayer: function () { closeLayer(); },
    notifGo: function (el) {
      var id = el.dataset.n;
      var n = NS.S.notifs.filter(function (x) { return x.id === id; })[0];
      if (!n) { var ln = lockNotifs(); n = ln.filter(function (x) { return x.id === id; })[0]; }
      var onLock = !!el.closest('.lock');
      closeOverlays();
      if (onLock) { if (n && n.live) goNotif(n); else ui.unlockAttempt(); return; }
      if (n) { if (n.live) goNotif(n); else if (n.go) ui.go(n.go); else if (n.app && (NS.D().unlocked || NS.preview.all)) openApp(n.app); }
    },
    ncClear: function () { NS.S.notifs = NS.S.notifs.filter(function (n) { return !n.live; }); NS.save(); ui.openNC(); },
    ccDark: function () { var D = NS.D(); D.theme = ui.isDark() ? 'light' : 'dark'; NS.save(); applyTheme(); ui.openCC(); ui.rerender(); renderStatus(); },
    ccMute: function () { NS.S.settings.mute = !NS.S.settings.mute; NS.player?.syncVolume(); NS.save(); ui.openCC(); },
    ccMotion: function () { NS.S.settings.motion = !NS.S.settings.motion; NS.save(); applyTheme(); ui.openCC(); },
    ccText: function () { var s = NS.S.settings; var steps = [0.9, 1, 1.1, 1.2, 1.35]; var i = steps.indexOf(s.text || 1); s.text = steps[(i + 1) % steps.length]; NS.save(); applyTheme(); ui.openCC(); },
    switcher: function () { ui.openSwitcher(); },
    swDev: function (el) { var id = el.dataset.d; closeOverlays(); ui.switchDevice(id); },
    openEvidenceCC: function () { closeOverlays(); ui.openEvidence(); },
    noop: function () { }
  };
  function onClick(e) {
    var el = e.target.closest('[data-a]');
    if (!el || !root.contains(el)) return;
    if (lpFired) { lpFired = false; e.preventDefault(); return; }
    var a = el.dataset.a;
    var D = NS.D();
    var A = D.app && NS.apps[D.app];
    var inApp = el.closest('.appwin');
    if (inApp && A && A.act && A.act[a]) { A.act[a](el, e); return; }
    if (ui.actions[a]) { ui.actions[a](el, e); return; }
    if (A && A.act && A.act[a]) A.act[a](el, e);
  }

  /* ---------------- long press ---------------- */
  var lpT = null, lpFired = false, lpStart = null;
  function bindLongPress() {
    root.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('[data-lp]'); if (!el) return;
      lpStart = { x: e.clientX, y: e.clientY };
      lpFired = false;
      lpT = setTimeout(function () { lpFired = true; el.style.transform = 'scale(1.03)'; setTimeout(function () { el.style.transform = ''; }, 200); ui.itemMenu(el.dataset.lp, lpStart.x, lpStart.y); }, 480);
    });
    root.addEventListener('pointermove', function (e) { if (lpT && lpStart && (Math.abs(e.clientX - lpStart.x) > 8 || Math.abs(e.clientY - lpStart.y) > 8)) { clearTimeout(lpT); lpT = null; } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { root.addEventListener(ev, function () { clearTimeout(lpT); lpT = null; }); });
    root.addEventListener('contextmenu', function (e) {
      var el = e.target.closest('[data-lp]'); if (!el) return;
      e.preventDefault(); clearTimeout(lpT); ui.itemMenu(el.dataset.lp, e.clientX, e.clientY);
    });
  }

  /* ---------------- gestures ---------------- */
  function drag(el, handlers) {
    var st = null;
    el.addEventListener('pointerdown', function (e) {
      if (st || !e.isPrimary || e.button !== 0 || handlers.ignore?.(e.target)) return;
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), scale: scaleF(), moved: false };
      try { e.target.setPointerCapture(e.pointerId); } catch (x) { }
    });
    el.addEventListener('pointermove', function (e) {
      if (st?.id !== e.pointerId) return;
      var dx = (e.clientX - st.x) / st.scale, dy = (e.clientY - st.y) / st.scale;
      st.moved = st.moved || Math.abs(dx) >= 6 || Math.abs(dy) >= 6;
      handlers.move?.(dx, dy);
    });
    el.addEventListener('pointerup', function (e) {
      if (st?.id !== e.pointerId) return;
      var s = st; st = null;
      handlers.end((e.clientX - s.x) / s.scale, (e.clientY - s.y) / s.scale, Date.now() - s.t, s.moved);
    });
    function cancel(e) {
      if (st?.id !== e.pointerId) return;
      st = null;
      handlers.cancel?.();
    }
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
  }
  function scaleF() { var r = root.getBoundingClientRect(); return r.width / root.offsetWidth || 1; }
  function bindGestures() {
    var holdT = null, held = false;
    function cancelHold() { clearTimeout(holdT); holdT = null; held = false; }
    drag(els.homezone, {
      end: function (dx, dy, dt, moved) {
        var wasHeld = held; cancelHold();
        if (dy < -40 && wasHeld) { ui.openSwitcher(); return; }
        if (dy < -40 || (!moved && Math.abs(dy) < 6 && Math.abs(dx) < 6)) {
          if (!NS.D().unlocked && !NS.preview.all) ui.unlockAttempt();
          else if (dy < -40 && dt > 520) ui.openSwitcher();
          else ui.home();
        }
      },
      move: function (dx, dy) {
        if (dy >= -50) cancelHold();
        else if (!holdT && !held) holdT = setTimeout(function () { held = true; ui.haptic(20); }, 420);
      },
      cancel: cancelHold
    });
    els.homezone.addEventListener('dblclick', function () { ui.openSwitcher(); });
    drag(els.lock, {
      ignore: function (target) { return target.closest('.lnotifs'); },
      end: function (dx, dy) { if (dy < -50) ui.unlockAttempt(); }
    });
    els.lock.addEventListener('dblclick', function (e) { if (!e.target.closest('.lnotifs')) ui.unlockAttempt(); });

    // A tap opens on click. After a swipe, discard its trailing click if the
    // browser retargets it to the overlay that just appeared under the finger.
    var discardSwipeClick = false;
    root.addEventListener('pointerdown', function () { discardSwipeClick = false; }, true);
    root.addEventListener('click', function (e) {
      if (!discardSwipeClick || !e.detail) return;
      discardSwipeClick = false;
      e.stopImmediatePropagation();
    }, true);
    function topGesture(el, open) {
      drag(el, { end: function (dx, dy, dt, moved) {
        if (!moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        discardSwipeClick = true;
        if (dy > 20 && dy > Math.abs(dx)) open();
      } });
      el.addEventListener('click', open);
    }
    topGesture(els.tzL, ui.openNC);
    topGesture(els.tzR, ui.openCC);
    drag(els.ncenter, {
      ignore: function (target) { return !target.closest('.nc-dismiss'); },
      end: function (dx, dy) {
        if (dy < -40) { discardSwipeClick = true; closeOverlays(); }
      }
    });
    drag(els.edge, { end: function (dx, dy) { if (dx > 50 && Math.abs(dy) < 80) ui.back(); } });
  }

  /* ---------------- incoming call ---------------- */
  ui.incomingCall = function (c) {
    var who = NS.char(c.from);
    els.call.innerHTML = h.av(c.from, 110) + '<div class="cn">' + esc(who.name) + '</div><div class="cs">' + esc(c.label || 'mobile') + '</div>' +
      '<div class="csubs glass-dark" style="display:none"></div>' +
      '<div class="cbt"><button class="decline" data-a="callDecline">' + NS.ic.phone.replace('<path', '<path transform="rotate(135 12 12)"') + '</button><button class="accept" data-a="callAccept">' + NS.ic.phone + '</button></div>';
    els.call.classList.add('on');
    ui._call = c;
    ui.sound('ring'); ui.haptic([200, 100, 200]);
    ui.island({ kind: 'call', text: who.name });
    var ringT = setInterval(function () { if (!els.call.classList.contains('on') || ui._callLive) { clearInterval(ringT); return; } ui.sound('ring'); }, 2600);
  };
  ui.actions.callDecline = function () {
    var c = ui._call; els.call.classList.remove('on'); ui.island(null); ui._callLive = false;
    if (c && !c.answered) { if (c.missed) NS.pushThread(c.missedThread || c.from, { from: c.from, x: c.missed }); NS.runActions([{ d: c.retry || 7, call: Object.assign({}, c, { answered: false }) }], 'callRetry'); }
    if (c && c.answered) { NS.flag('heard:' + c.audio); if (c.flag) NS.flag(c.flag); }
    ui._call = null; ui.rerender();
  };
  ui.actions.callAccept = function () {
    var c = ui._call; if (!c) return;
    c.answered = true; ui._callLive = true;
    var a = NS.rec('audio', c.audio);
    var box = els.call.querySelector('.csubs'); box.style.display = '';
    els.call.querySelector('.cs').textContent = '00:00';
    els.call.querySelector('.cbt').innerHTML = '<span></span><button class="decline" data-a="callDecline">' + NS.ic.phone.replace('<path', '<path transform="rotate(135 12 12)"') + '</button><span></span>';
    var lines = (a && a.lines) || [], i = 0, t0 = Date.now();
    var timer = setInterval(function () {
      if (!els.call.classList.contains('on')) { clearInterval(timer); return; }
      var sec = (Date.now() - t0) / 1000;
      els.call.querySelector('.cs').textContent = NS.dur(sec);
      var cur = null; lines.forEach(function (l) { if (l.s <= sec) cur = l; });
      if (cur) box.innerHTML = '<div class="who">' + esc(NS.char(cur.who).name || cur.who) + '</div>' + esc(cur.x);
      var end = a ? (a.dur || (lines.length ? lines[lines.length - 1].s + 6 : 10)) : 5;
      if (sec > end) { clearInterval(timer); NS.flag('heard:' + c.audio); setTimeout(function () { ui.actions.callDecline(); }, 600); }
    }, 250);
  };

  /* ---------------- scaling ---------------- */
  ui.fit = function () {
    var mobile = window.innerWidth <= 520 || (window.matchMedia && matchMedia('(pointer:coarse)').matches && window.innerWidth < 900 && window.innerHeight > window.innerWidth);
    document.body.classList.toggle('mobile', !!mobile);
    var fr = $('#frame'); if (!fr) return;
    if (mobile) { fr.style.transform = ''; return; }
    var studioW = document.body.classList.contains('studio-on') && !document.body.classList.contains('st-phone') ? Math.min(620, window.innerWidth * .52) : 0;
    var availW = window.innerWidth - studioW - 140, availH = window.innerHeight - 40;
    var sc = Math.min(1, availH / 876, availW / 417);
    fr.style.transform = 'scale(' + Math.max(.45, sc).toFixed(3) + ')';
  };
  // iOS may shrink only the visual viewport while a keyboard is shown.
  let resizeFrame;
  function fitViewport() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(function(){
      ui.fit();
      const bounds=window.visualViewport;
      if(!bounds || bounds.scale!==1)return;
      const style=document.documentElement.style;
      style.setProperty('--phone-height', Math.round(bounds.height)+'px');
      style.setProperty('--phone-top', Math.round(bounds.offsetTop)+'px');
    });
  }
  window.addEventListener('resize',fitViewport);
  window.visualViewport?.addEventListener('resize',fitViewport);
  window.visualViewport?.addEventListener('scroll',fitViewport);
  fitViewport();
})();

