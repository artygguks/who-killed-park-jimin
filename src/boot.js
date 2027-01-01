
/* boot.js — loading, capabilities (db/user/assets), opening sequence, ending card */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, ui = NS.ui, $ = NS.$;
  NS.canEdit = NS.author.local;
  NS.cap = { db: null, user: null, assets: null };

  function introHtml() {
    var M = NS.M;
    return '<div class="intro" id="intro"><div class="cw">CONTENT WARNING</div><h1>' + esc(M.title || 'No Signs of Foul Play') + '</h1>' +
      '<p>' + esc(M.warnIntro || '') + '</p><ul>' + (M.warnings || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' +
      '<p style="font-size:13px">' + esc(M.fictionNote || '') + '</p>' +
      '<div class="ib">' + (NS.S.introDone ? '<button data-i="continue">Continue investigation</button><button class="sec" data-i="new">Start a new investigation</button>' : '<button data-i="start">I understand · begin</button>') + '</div>' +
      '<div class="small">' + esc(M.supportNote || '') + '</div></div>';
  }
  function showIntro(done) {
    var scr = $('#os');
    var wrap = document.createElement('div'); wrap.innerHTML = introHtml(); var el = wrap.firstChild; scr.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var a = b.dataset.i;
      if (a === 'new') { ui.confirmRestart(); return; }
      NS.S.warned = true; NS.save(true);
      ui.sound('unlock');
      el.classList.add('out'); setTimeout(function () { el.remove(); }, 650);
      var proceed = function () { if (!NS.S.introDone) showBrief(done); else done(); };
      if (!NS.S.settings.tutorialSeen) { el.remove(); NS.showTutorial(proceed,false); } else proceed();
    });
  }
  function showBrief(done) {
    var M = NS.M, lines = M.brief || [];
    var scr = $('#os');
    var el = document.createElement('div'); el.className = 'brief';
    el.innerHTML = '<div class="bh">' + esc(M.caseNo || '') + '</div><h2>' + esc(M.briefTitle || 'Incoming') + '</h2>' + lines.map(function (l) { return l.from === 'narrator' || !l.from ? '<div class="bm nar"><div class="bb">' + esc(l.x) + '</div></div>' : '<div class="bm">' + NS.h.av(l.from, 34) + '<div class="bb"><small>' + esc(NS.char(l.from).name) + '</small>' + esc(l.x) + '</div></div>'; }).join('') + '<button class="go">' + esc(M.briefCta || 'Open the device') + '</button>';
    scr.appendChild(el);
    var bms = el.querySelectorAll('.bm'), i = 0;
    (function next() { if (i < bms.length) { bms[i].classList.add('on'); if (!bms[i].classList.contains('nar')) ui.sound('live'); i++; setTimeout(next, 1600); } else el.querySelector('.go').classList.add('on'); })();
    el.querySelector('.go').addEventListener('click', function () {
      NS.S.introDone = true; NS.save(true);
      (lines || []).forEach(function (l, j) { if (l.from && l.from !== 'narrator') NS.pushThread(l.from, { id: 'brief' + j, from: l.from, x: l.x, localeKey:NS.catalog?.key(l,'x'), silent: true, t: NS.caseNow() }); });
      NS.S.unread = {};
      NS.flag('introDone');
      el.style.transition = 'opacity .6s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 650);
      done();
    });
  }

  /* ending card */
  ui.showEnd = function (force) {
    var E = NS.rec('endings', NS.S.ending); if (!E) return;
    var scr = $('#os');
    var old = scr.querySelector('.endcard'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'endcard';
    el.innerHTML = '<h1>' + esc(E.title || 'CASE CLOSED.') + '</h1><h2>' + esc(E.sub || '') + '</h2>' + (NS.field(E,'body') || '').split('\n').filter(Boolean).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<button data-e="stay">Return to the devices</button>';
    scr.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
    el.querySelector('[data-e=stay]').addEventListener('click', function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 1200); NS.flag('endSeen'); });
  };
  NS.on('flag', function (f) { if (f === 'epilogueDone') setTimeout(function () { ui.showEnd(); }, 2500); });

  /* desk chrome */
  function desk() {
    var M = NS.M;
    $('#deskLabel').innerHTML = '<b>' + esc(M.title || '') + '</b><br>' + esc(M.caseNo || '') + ' · <span>interactive fiction</span><br>You’re holding Det. Kim Seokjin’s phone.<br>Drag up from the bottom bar for Home · hold to switch phones';
    var ctl = $('#sideCtl');
    ctl.innerHTML = [['home', NS.ic.home, 'Home'], ['switcher', NS.ic.devices, 'Switch phones'], ['evidence', NS.ic.shield, 'Evidence'], ['nc', NS.ic.bell, 'Notifications'], ['cc', NS.ic.sliders, 'Control Centre']].map(function (b) { return '<button data-s="' + b[0] + '" aria-label="' + b[2] + '">' + b[1] + '<span class="tip">' + b[2] + '</span></button>'; }).join('') + '<button data-s="studio" id="studioBtn" style="display:none" aria-label="Story Studio">' + NS.ic.edit + '<span class="tip">Story Studio</span></button>';
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return;
      var s = b.dataset.s;
      if (s === 'home') { if (NS.D().unlocked) ui.home(); else ui.unlockAttempt(); }
      if (s === 'switcher') ui.openSwitcher();
      if (s === 'evidence') ui.openEvidence();
      if (s === 'nc') ui.openNC();
      if (s === 'cc') ui.openCC();
      if (s === 'studio' && NS.studio) NS.studio.open();
    });
  }

  /* published overrides from the shared database */
  function applyPublished(snapDocs) {
    var pub = {};
    snapDocs.forEach(function (d) { var data = d.data(); if (data && data.k && data.rec !== undefined) pub[data.k] = data.rec; });
    NS.PUB = pub;
    NS.mergeStory();
  }
  function connect() {
    if (!window.claude || !window.claude.use) return Promise.resolve();
    var pUser = window.claude.use('user').then(function (u) {
      NS.cap.user = u;
      if (!u) return;
      return Promise.resolve(u.canEdit ? u.canEdit() : false).then(function (ce) { NS.canEdit = !!ce; if (ce) { var b = $('#studioBtn'); if (b) b.style.display = ''; NS.emit('canEdit'); } }).catch(function () { });
    }).catch(function () { });
    var pDb = window.claude.use('db').then(function (db) {
      NS.cap.db = db; if (!db) return;
      return new Promise(function (res) {
        var done = false, t = setTimeout(function () { if (!done) { done = true; res(); } }, 4500);
        try {
          db.collection('story').limit(1000).onSnapshot(function (snap) {
            applyPublished(snap.docs);
            if (!done) { done = true; clearTimeout(t); res(); }
            else { NS.emit('published'); if (ui.renderAll && NS.S && NS.S.introDone) { ui.rerender(); } }
          }, function () { if (!done) { done = true; clearTimeout(t); res(); } });
        } catch (e) { done = true; clearTimeout(t); res(); }
      });
    }).catch(function () { });
    window.claude.use('assets').then(function (a) { NS.cap.assets = a; }).catch(function () { });
    return Promise.all([pUser, pDb]);
  }

  function start() {
    desk();
    ui.mount();
    ui.fit();
    var hadSave = NS.load();
    NS.S.settings = Object.assign(NS.freshState().settings, NS.S.settings || {});
    if (!NS.S.dev[NS.S.active] && NS.M.startDevice) NS.S.active = NS.M.startDevice;
    // An older save may have closed on an app that its device no longer has.
    for (const dev of NS.list('devices')) {
      const state = NS.D(dev.id);
      if (state.app && state.app !== 'evidence' && !dev.apps.includes(state.app)) state.app = null;
      for (const app of Object.keys(state.nav || {})) if (app !== 'evidence' && !dev.apps.includes(app)) delete state.nav[app];
    }
    if (NS.author.local) {
      NS.preview.studio = NS.preview.all = NS.preview.quiet = true;
      NS.setLanguage(NS.S.settings.language || NS.lsGet('nsfp_language') || 'en');
      ui.renderAll();
      return;
    }
    ui.renderAll();
    NS.checkEvents();
    var go = function () { ui.renderAll(); NS.checkEvents(); if (NS.S.ending && NS.has('epilogueDone') && !NS.has('endSeen')) ui.showEnd(); };
    NS.readerStart(function(){showIntro(go);});
    /* keep typing indicators and relative times fresh */
    var lastTyping = null;
    setInterval(function () {
      var th = ui.viewingThread && ui.viewingThread();
      if (th) { var t = NS.typingFor(th); if (t !== lastTyping) { lastTyping = t; ui.rerender(); } }
    }, 700);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) try { window.claude.hot.snapshot(function () { return NS.S; }); } catch (e) { }
  }

  function boot() {
    const storySource = window.NS_STORY_ROWS ? Promise.resolve(window.NS_STORY_ROWS) : fetch('story.json').then(function (r) { if (!r.ok) throw new Error('story ' + r.status); return r.json(); });
    storySource.then(function (arr) {
      NS.BASE = NS.decodeStory(arr);
      NS.mergeStory();
      return connect().then(async function () {
        if (NS.canEdit) {
          if (NS.author.local) NS.DRAFT = await NS.author.load();
          else { try { NS.DRAFT = JSON.parse(NS.lsGet('nsfp_studio_draft')) || {}; } catch {} }
          NS.mergeStory();
        }
        start();
        if (NS.studio && NS.canEdit) NS.studio.init();
      });
    }).catch(function (e) {
      console.error(e);
      document.getElementById('screen').innerHTML = '<div style="color:#fff;padding:120px 30px;font:15px/1.5 system-ui;text-align:center">The case file could not be loaded.<br><span style="opacity:.6">' + esc(e.message || e) + '</span></div>';
    });
  }
  NS.bootDev = function (story) { NS.BASE = story; NS.mergeStory(); start(); };
  if (!window.NS_NO_AUTOBOOT) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})();

