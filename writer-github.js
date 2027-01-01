/* NS_LOCAL_STUDIO = true -- excluded from reader exports */
/* Writer only (added by prepare-writer.py, never part of the public game).
   Publish to GitHub: sends the Writer's drafts to content/*.json in the repository as one commit.
   GitHub Actions then rebuilds the game, runs every check and updates the public site only if they pass.
   The token is kept in this browser's storage and is never written into any file or commit. */
(function (NS) {
  'use strict';
  if (!NS || !NS.author || !NS.author.local) return;

  var LS = { token: 'wkpj.writer.githubToken', repo: 'wkpj.writer.githubRepo', branch: 'wkpj.writer.githubBranch', pub: 'wkpj.writer.published' };
  var DEFAULT_REPO = 'artygguks/who-killed-park-jimin';
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function conf() { return { token: get(LS.token), repo: get(LS.repo) || DEFAULT_REPO, branch: get(LS.branch) || 'main' }; }
  function esc(s) { return NS.esc(String(s == null ? '' : s)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function live(rec) { return rec && rec.__deleted ? undefined : rec; }
  function split(k) { var i = k.indexOf('/'); return [k.slice(0, i), k.slice(i + 1)]; }
  function loadPub() { try { return JSON.parse(get(LS.pub) || '{}'); } catch (e) { return {}; } }
  function savePub(p) { put(LS.pub, Object.keys(p).length ? JSON.stringify(p) : ''); }

  function api(path, opt) {
    var c = conf(); opt = opt || {};
    var headers = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + c.token, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opt.body) headers['Content-Type'] = 'application/json';
    return fetch('https://api.github.com/repos/' + c.repo + path, { method: opt.method || 'GET', headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) {}
          if (!r.ok) { var err = new Error(j.message || ('GitHub answered ' + r.status)); err.status = r.status; throw err; }
          return j;
        });
      });
  }
  function decode64(s) {
    var bin = atob(String(s).replace(/\n/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function sha1(text) {
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(text)).then(function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }
  /* Pictures picked in the Writer are kept as data: URLs. On GitHub they become files in media/,
     so the story files stay small; the build packs them into the page like every other picture. */
  function externalize(value, images) {
    if (typeof value === 'string') {
      var m = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
      if (!m) return Promise.resolve(value);
      return sha1(value).then(function (h) {
        var p = 'media/writer-' + h.slice(0, 16) + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
        images[p] = m[2]; return p;
      });
    }
    if (Array.isArray(value)) return Promise.all(value.map(function (v) { return externalize(v, images); }));
    if (value && typeof value === 'object') {
      var out = {}, keys = Object.keys(value);
      return Promise.all(keys.map(function (k) { return externalize(value[k], images).then(function (v) { out[k] = v; }); })).then(function () { return out; });
    }
    return Promise.resolve(value);
  }
  function builtRecord(k) {
    var p = split(k); return NS.BASE && NS.BASE[p[0]] ? NS.BASE[p[0]][p[1]] : undefined;
  }
  /* Current repository view and the version behind an unpublished draft are
     separate. Pull updates only the view, even when it brings a conflicting edit. */
  function seen(k) {
    var pub = loadPub();
    return Object.prototype.hasOwnProperty.call(pub, k) ? live(pub[k]) : builtRecord(k);
  }
  var draftBases = {};
  var UNKNOWN_BASE = 'unknown legacy draft base';
  function rememberDraftBases(drafts, baseline) {
    Object.keys(draftBases).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(drafts, k)) delete draftBases[k];
    });
    Object.keys(drafts).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(draftBases, k)) draftBases[k] = NS.clone(baseline(k)) ?? null;
    });
  }
  var loadDrafts = NS.author.load, storeDrafts = NS.author.store;
  NS.author.load = async function () {
    var stored = await loadDrafts();
    // Boot merges the published records and drafts immediately after this load.
    // The editor and the conflict check must start from the same pulled version.
    var pub = loadPub();
    Object.keys(pub).forEach(function (k) {
      if (same(builtRecord(k), live(pub[k]))) delete pub[k];
    });
    savePub(pub);
    NS.PUB = pub;
    var versioned = stored && stored.writerDraftFormat === 1;
    var drafts = (versioned ? stored.records : stored) || {};
    draftBases = versioned ? stored.bases || {} : {};
    /* Preserve older drafts but do not assume which release created them.
       They can publish once the author reapplies them to the latest record. */
    rememberDraftBases(drafts, function () { return UNKNOWN_BASE; });
    return drafts;
  };
  NS.author.store = function (drafts) {
    rememberDraftBases(drafts, seen);
    return storeDrafts({ writerDraftFormat: 1, records: drafts, bases: draftBases });
  };
  function refresh() {
    NS.mergeStory();
    try { if (NS.ui && NS.S) { if (NS.D().app) NS.ui.rerender(); else NS.ui.renderAll(); } } catch (e) { console.error(e); }
  }
  function headTree() {
    var c = conf();
    return api('/git/ref/heads/' + encodeURIComponent(c.branch)).then(function (ref) {
      return api('/git/commits/' + ref.object.sha).then(function (commit) {
        return api('/git/trees/' + commit.tree.sha + '?recursive=1').then(function (tree) {
          var files = {}; tree.tree.forEach(function (e) { files[e.path] = e; });
          return { head: ref.object.sha, tree: commit.tree.sha, files: files };
        });
      });
    });
  }
  function readJson(entry) { return api('/git/blobs/' + entry.sha).then(function (b) { return JSON.parse(decode64(b.content)); }); }

  function publishOnce(drafts, bases) {
    var c = conf(), keys = Object.keys(drafts);
    var byTable = {}; keys.forEach(function (k) { var t = split(k)[0]; (byTable[t] = byTable[t] || []).push(k); });
    return headTree().then(function (h) {
      var entries = [], done = [], conflicts = [], images = {}, published = {};
      return Object.keys(byTable).reduce(function (chain, t) {
        return chain.then(function () {
          var path = 'content/' + t + '.json';
          if (!h.files[path]) { byTable[t].forEach(function (k) { conflicts.push(k + ' — ' + path + ' is not in the repository'); }); return; }
          return readJson(h.files[path]).then(function (obj) {
            var changed = false;
            // Do not publish half of a shared avatar edit if one of its two
            // profile records has a remote conflict. Leave both drafts intact.
            var blocked = new Set();
            if (t === 'profiles') for (const [a,b] of NS.profileAvatarPairs) {
              const ak = 'profiles/'+a, bk = 'profiles/'+b;
              if (!drafts[ak] || !drafts[bk]) continue;
              const avatarEdit = [ak,bk].some(k => !drafts[k].__deleted && drafts[k].avatar !== bases[k]?.avatar);
              if (!avatarEdit) continue;
              const stale = [ak,bk].some(k => !same(obj[split(k)[1]], bases[k] ?? undefined) && !same(obj[split(k)[1]],live(drafts[k])));
              if (stale) { blocked.add(ak); blocked.add(bk); }
            }
            return byTable[t].reduce(function (inner, k) {
              return inner.then(function () {
                var id = split(k)[1], draft = drafts[k], remote = obj[id];
                if (blocked.has(k)) { conflicts.push(k + ' — linked profile changed on GitHub; reapply the avatar to the latest profiles'); return; }
                /* Keep a stale draft when the repository record changed after its base. */
                if (!same(remote, bases[k] ?? undefined) && !same(remote, live(draft))) {
                  conflicts.push(k + (bases[k] === UNKNOWN_BASE ? ' — original draft base is unknown' : ' — changed on GitHub since this draft’s base'));
                  return;
                }
                if (draft.__deleted) { delete obj[id]; published[k] = { __deleted: true }; changed = true; done.push(k); return; }
                return externalize(NS.clone(draft), images).then(function (rec) { rec.id = id; obj[id] = rec; published[k] = rec; changed = true; done.push(k); });
              });
            }, Promise.resolve()).then(function () {
              if (changed) entries.push({ path: path, mode: '100644', type: 'blob', content: JSON.stringify(obj, null, 2) + '\n' });
            });
          });
        });
      }, Promise.resolve()).then(function () {
        if (!done.length) return { done: done, conflicts: conflicts };
        return Object.keys(images).filter(function (p) { return !h.files[p]; }).reduce(function (chain, p) {
          return chain.then(function () { return api('/git/blobs', { method: 'POST', body: { content: images[p], encoding: 'base64' } }).then(function (b) { entries.push({ path: p, mode: '100644', type: 'blob', sha: b.sha }); }); });
        }, Promise.resolve()).then(function () {
          return api('/git/trees', { method: 'POST', body: { base_tree: h.tree, tree: entries } });
        }).then(function (tree) {
          var msg = 'Writer: update ' + done.length + ' record' + (done.length === 1 ? '' : 's') + '\n\n' + done.join('\n');
          return api('/git/commits', { method: 'POST', body: { message: msg, tree: tree.sha, parents: [h.head] } });
        }).then(function (commit) {
          /* Fast-forward only: if the branch moved meanwhile GitHub refuses, and nothing is overwritten. */
          return api('/git/refs/heads/' + encodeURIComponent(c.branch), { method: 'PATCH', body: { sha: commit.sha, force: false } }).then(function () {
            var pub = loadPub();
            done.forEach(function (k) {
              pub[k] = published[k]; NS.PUB[k] = published[k];
              if (same(NS.DRAFT[k], drafts[k])) delete NS.DRAFT[k];
              else if (NS.DRAFT[k] && same(draftBases[k], bases[k])) draftBases[k] = NS.clone(live(published[k])) ?? null;
            });
            savePub(pub);
            return Promise.resolve(NS.author.store(NS.DRAFT)).then(function () { refresh(); return { done: done, conflicts: conflicts, commit: commit.sha }; });
          });
        });
      });
    });
  }
  function publish() {
    if (!conf().token) return Promise.reject(new Error('Add your GitHub token first.'));
    if (!Object.keys(NS.DRAFT).length) return Promise.reject(new Error('There are no drafts to publish.'));
    rememberDraftBases(NS.DRAFT, seen);
    var drafts = NS.clone(NS.DRAFT), bases = NS.clone(draftBases);
    return publishOnce(drafts, bases).catch(function (e) {
      if (e.status === 422) return publishOnce(drafts, bases); // recheck the same draft against the branch’s new head
      throw e;
    });
  }
  /* Get latest: bring records changed on GitHub (by another device or a code change) into this Writer. */
  function pull() {
    if (!conf().token) return Promise.reject(new Error('Add your GitHub token first.'));
    return headTree().then(function (h) {
      var pub = loadPub(), changed = 0;
      return NS.TABLES.reduce(function (chain, t) {
        return chain.then(function () {
          var path = 'content/' + t + '.json'; if (!h.files[path]) return;
          return readJson(h.files[path]).then(function (obj) {
            var base = (NS.BASE && NS.BASE[t]) || {};
            Object.keys(obj).forEach(function (id) { var k = t + '/' + id; if (!same(obj[id], base[id])) { if (!same(pub[k], obj[id])) changed++; pub[k] = obj[id]; } else if (k in pub) { delete pub[k]; } });
            Object.keys(base).forEach(function (id) { if (!(id in obj)) { var k = t + '/' + id; if (!same(pub[k], { __deleted: true })) changed++; pub[k] = { __deleted: true }; } });
          });
        });
      }, Promise.resolve()).then(function () { savePub(pub); NS.PUB = Object.assign({}, pub); refresh(); return changed; });
    });
  }

  NS.github = {
    publish: publish, pull: pull, config: conf,
    card: function () {
      var c = conf(), n = Object.keys(NS.DRAFT).length;
      return '<div class="st-card" data-gh-card><h3>Publish to GitHub</h3>' +
        '<p>Sends your drafts to the game on GitHub as one change. GitHub then rebuilds the game, runs every check and updates the public site within a few minutes. If a check fails, the public site stays as it was and your drafts stay here.</p>' +
        '<div class="st-kv"><b>Repository</b><span><input data-gh="repo" value="' + esc(c.repo) + '" style="width:100%"></span>' +
        '<b>Branch</b><span><input data-gh="branch" value="' + esc(c.branch) + '" style="width:100%"></span>' +
        '<b>Token</b><span><input data-gh="token" type="password" autocomplete="off" placeholder="' + (c.token ? 'Saved in this browser' : 'github_pat_…') + '" style="width:100%"></span></div>' +
        '<p style="font-size:12px;color:#777">Make a fine-grained token on GitHub (Settings → Developer settings → Fine-grained tokens) for this repository only, with <b>Contents: Read and write</b>. It is kept in this browser only, never in a file.</p>' +
        '<div class="st-row" style="margin-top:10px"><button class="st-btn pri" data-gh-act="publish"' + (n && c.token ? '' : ' disabled') + '>Publish ' + n + ' change' + (n === 1 ? '' : 's') + ' to GitHub</button>' +
        '<button class="st-btn" data-gh-act="pull"' + (c.token ? '' : ' disabled') + '>Get latest from GitHub</button>' +
        '<button class="st-btn" data-gh-act="forget"' + (c.token ? '' : ' disabled') + '>Forget token</button></div>' +
        '<p data-gh-status style="margin-top:8px;font-size:13px"></p></div>';
    }
  };

  function status(card, text) { var s = card && card.querySelector('[data-gh-status]'); if (s) s.textContent = text; }
  function redraw(card) { if (card) card.outerHTML = NS.github.card(); }
  document.addEventListener('change', function (e) {
    var f = e.target.closest && e.target.closest('[data-gh]'); if (!f) return;
    var k = f.dataset.gh, v = f.value.trim();
    if (k === 'token') { if (v) put(LS.token, v); f.value = ''; }
    else put(LS[k], v);
    redraw(f.closest('[data-gh-card]'));
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gh-act]'); if (!b) return;
    var card = b.closest('[data-gh-card]'), act = b.dataset.ghAct;
    if (act === 'forget') { put(LS.token, ''); redraw(card); return; }
    b.disabled = true;
    status(card, act === 'publish' ? 'Publishing…' : 'Getting the latest version…');
    var job = act === 'publish' ? publish().then(function (r) {
      var text = r.done.length ? 'Published ' + r.done.length + ' change' + (r.done.length === 1 ? '' : 's') + '. The public site updates in a few minutes if every check passes.' : 'Nothing was published.';
      if (r.conflicts.length) text += ' Kept as drafts: ' + r.conflicts.join('; ') + '. Copy or export those edits, get the latest record, discard the conflicting draft, then reapply the edits to the latest record.';
      return text;
    }) : pull().then(function (n) { return n ? n + ' record' + (n === 1 ? '' : 's') + ' updated from GitHub.' : 'This Writer is up to date.'; });
    job.then(function (text) { redraw(card); status(document.querySelector('[data-gh-card]'), text); })
      .catch(function (err) {
        var msg = err.status === 401 || err.status === 403 ? 'GitHub refused the token. Check that it is for this repository and has Contents: Read and write.' : err.status === 404 ? 'Repository or branch not found, or the token cannot see it.' : (err.message || String(err));
        b.disabled = false; status(card, msg);
      });
  });

})(window.NS);
