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
  var MERGE = window.NS_WRITER_MERGE, same = MERGE.same;
  function live(rec) { return rec && rec.__deleted ? undefined : rec; }
  function split(k) { var i = k.indexOf('/'); return [k.slice(0, i), k.slice(i + 1)]; }
  function loadPub() { try { return JSON.parse(get(LS.pub) || '{}'); } catch (e) { return {}; } }
  function savePub(p) { put(LS.pub, Object.keys(p).length ? JSON.stringify(p) : ''); }

  /* A picture published a minute ago is on GitHub but not yet inside this Writer's own copy. */
  var safeUrl = NS.safeUrl, beside = new Set(window.NS_SEPARATE_MEDIA || []);
  NS.safeUrl = function (u) {
    var url = safeUrl(u);
    if (beside.has(url) || !/^media\/writer-[a-z0-9_-]+\.(?:webp|jpe?g|png)$/i.test(url)) return url;
    var c = conf();
    return 'https://raw.githubusercontent.com/' + c.repo + '/' + encodeURIComponent(c.branch) + '/' + url;
  };
  var stage = function () {};
  /* Ask GitHub which pictures really exist, so the Missing photos panel never reports one that is only newer than this build. */
  function checkMedia() {
    var used = mediaIn(NS.ST, new Set()), here = window.NS_EMBEDDED_MEDIA || {};
    if (Array.from(used).every(function (p) { return beside.has(p) || Object.prototype.hasOwnProperty.call(here, p); })) return Promise.resolve();
    var c = conf();
    return fetch('https://api.github.com/repos/' + c.repo + '/git/trees/' + encodeURIComponent(c.branch) + '?recursive=1').then(function (r) { return r.ok ? r.json() : null; }).then(function (t) {
      if (!t || t.truncated) return;
      NS.author.publishedMedia = new Set(t.tree.filter(function (e) { return e.size !== 0; }).map(function (e) { return e.path; }));
      refresh();
    }).catch(function () {});
  }
  setTimeout(checkMedia, 4000);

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

  /* Every published version of one story file, oldest first. Returns null if the full history
     cannot be read, because a partial history could hide a change made on GitHub. */
  function fileHistory(path, head) {
    var commits = [], LIMIT = 400;
    function page(n) {
      return api('/commits?sha=' + head + '&path=' + encodeURIComponent(path) + '&per_page=100&page=' + n).then(function (list) {
        commits = commits.concat(list);
        if (list.length < 100) return true;
        return commits.length >= LIMIT ? false : page(n + 1);
      });
    }
    return page(1).then(function (complete) {
      if (!complete || !commits.length) return null;
      var versions = [], read = new Set();
      return commits.reverse().reduce(function (chain, c) {
        return chain.then(function () {
          return api('/contents/' + path + '?ref=' + c.sha).then(function (file) {
            if (read.has(file.sha)) return;
            read.add(file.sha);
            return readJson(file).then(function (obj) { versions.push(obj); });
          }, function (e) { if (e.status !== 404) throw e; });
        });
      }, Promise.resolve()).then(function () { return versions; });
    }).catch(function (e) {
      if (e.status === 401 || e.status === 403 || e.status === 404) return null;
      throw e;
    });
  }
  /* Drafts saved before starting points were recorded, or imported from an old backup. */
  function originOf(draft, id, versions) {
    if (!versions) return { base: MERGE.UNKNOWN };
    var records = versions.map(function (v) { return v[id]; });
    if (records.every(function (r) { return r === undefined; })) return { base: undefined };
    /* A deletion does not show what it was made from. */
    return draft.__deleted ? { base: MERGE.UNKNOWN } : { base: MERGE.closest(draft, records), history: records };
  }
  /* The author's answers to real conflicts. An answer only counts for the GitHub value it was given about. */
  var answers = {};
  function answerFor(k, avatars) {
    return function (path, theirs, mine) {
      var a = answers[k + '\n' + path];
      if (!a || !same(a.theirs, theirs) || !same(a.mine, mine)) return null;
      if (path === 'avatar') avatars[k] = { value: a.choice === 'mine' ? mine : theirs };
      return a.choice;
    };
  }
  function restoreImages(value, originals) {
    if (typeof value === 'string') return Object.prototype.hasOwnProperty.call(originals, value) ? originals[value] : value;
    if (Array.isArray(value)) return value.map(function (v) { return restoreImages(v, originals); });
    if (value && typeof value === 'object') { var out = {}; Object.keys(value).forEach(function (k) { out[k] = restoreImages(value[k], originals); }); return out; }
    return value;
  }
  function mediaIn(value, out) {
    if (typeof value === 'string') { if (/^media\/[^/]+\.(?:webp|jpe?g|png)$/i.test(value)) out.add(value); }
    else if (value && typeof value === 'object') Object.keys(value).forEach(function (k) { mediaIn(value[k], out); });
    return out;
  }
  var blobs = {};   // pictures already sent, so that a retry does not upload them again
  function asDraft(rec) { return rec === undefined ? { __deleted: true } : rec; }

  function publishOnce(drafts, bases) {
    var c = conf(), keys = Object.keys(drafts);
    var byTable = {}; keys.forEach(function (k) { var t = split(k)[0]; (byTable[t] = byTable[t] || []).push(k); });
    return headTree().then(function (h) {
      var entries = [], done = [], conflicts = [], open = [], images = {}, published = {}, left = {}, merged = [], written = [], needed = new Set(), chosen = {}, startedFrom = {};
      return Object.keys(byTable).reduce(function (chain, t) {
        return chain.then(function () {
          var path = 'content/' + t + '.json';
          if (!h.files[path]) { byTable[t].forEach(function (k) { conflicts.push(k + ' — ' + path + ' is not in the repository'); }); return; }
          return readJson(h.files[path]).then(function (obj) {
            var beforeProfiles = t === 'profiles' ? {...obj} : null;
            var changed = false, old = byTable[t].some(function (k) { return bases[k] === UNKNOWN_BASE; });
            return (old ? fileHistory(path, h.head) : Promise.resolve(null)).then(function (versions) {
              return byTable[t].reduce(function (inner, k) {
                return inner.then(function () {
                  var id = split(k)[1], draft = drafts[k], remote = obj[id], scratch = {};
                  return Promise.all([externalize(live(NS.clone(draft)), images), externalize(NS.clone(bases[k]) ?? undefined, scratch)]).then(function (both) {
                    var mine = both[0], base = both[1]; if (mine) mine.id = id;
                    var origin = base === UNKNOWN_BASE ? originOf(mine || draft, id, versions) : { base: base };
                    base = origin.base;
                    if (base && base !== MERGE.UNKNOWN && !base.id) base = Object.assign({}, base, { id: id });
                    if (remote && !remote.id) remote = Object.assign({}, remote, { id: id });
                    var r = MERGE.merge(base, mine, remote, answerFor(k, chosen), origin.history);
                    if (base && base !== MERGE.UNKNOWN) startedFrom[k] = { avatar: base.avatar };
                    published[k] = asDraft(r.publish);
                    if (!same(r.publish, remote)) {
                      if (r.publish === undefined) delete obj[id]; else obj[id] = r.publish;
                      changed = true; written.push(k);
                      if (!beforeProfiles) { var had = mediaIn(remote, new Set()); mediaIn(r.publish, new Set()).forEach(function (p) { if (!had.has(p)) needed.add(p); }); }
                      if (!same(r.publish, mine)) merged.push(k);
                    }
                    if (!r.conflicts.length) { done.push(k); return; }
                    left[k] = { draft: r.draft, base: r.base };
                    open.push({ key: k, fields: r.conflicts });
                    conflicts.push(k + ' — changed differently here and on GitHub: ' + r.conflicts.map(function (x) { return x.path || 'whole record'; }).join(', '));
                  });
                });
              }, Promise.resolve());
            }).then(function () {
              if (beforeProfiles) {
                // Three-way merge can accept fields independently. Treat a linked
                // avatar as one image: never commit two different resulting pictures.
                for (const [a,b] of NS.profileAvatarPairs) {
                  const ak = 'profiles/'+a, bk = 'profiles/'+b;
                  if (!obj[a] || !obj[b] || obj[a].app !== 'glimpse' || obj[b].app !== 'chirp' ||
                      obj[a].char !== obj[b].char || obj[a].avatar === obj[b].avatar ||
                      (!drafts[ak] && !drafts[bk])) continue;
                  const sides = [[a,ak,b],[b,bk,a]];
                  const waiting = open.some(o => (o.key === ak || o.key === bk) && o.fields.some(f => f.path === 'avatar'));
                  // 1. The author chose a picture for a conflict: that answer is for both accounts.
                  const picks = sides.filter(([,key]) => chosen[key]).map(([,key]) => chosen[key]);
                  let shared = picks.length && picks.every(p => same(p.value, picks[0].value)) ? picks[0] : null;
                  // 2. Only one account has a draft, and the other still shows the picture this
                  // draft started from: nobody else changed it, so it follows.
                  if (!picks.length && !!drafts[ak] !== !!drafts[bk]) {
                    const [id,key,other] = drafts[ak] ? sides[0] : sides[1], was = beforeProfiles[other];
                    if (was && (same(beforeProfiles[id]?.avatar, was.avatar) || startedFrom[key] && same(startedFrom[key].avatar, was.avatar)))
                      shared = { value: obj[id].avatar };
                  }
                  if (!waiting && shared) {
                    // Every field except the picture keeps its own merged value.
                    for (const [id,key] of sides) {
                      obj[id] = {...obj[id]};
                      if (shared.value === undefined) delete obj[id].avatar; else obj[id].avatar = shared.value;
                      published[key] = obj[id];
                      const pos = written.indexOf(key), differs = !same(obj[id], beforeProfiles[id]);
                      if (differs && pos < 0) written.push(key);
                      if (!differs && pos >= 0) written.splice(pos,1);
                    }
                    continue;
                  }
                  // Both pictures changed differently, or a conflict was only
                  // resolved on one side. Preserve both drafts and the conflict
                  // chooser, and let unrelated records publish normally.
                  for (const [id,key] of [[a,ak],[b,bk]]) {
                    if (beforeProfiles[id]) obj[id] = beforeProfiles[id]; else delete obj[id];
                    delete published[key]; delete left[key];
                    for (const list of [done,written,merged]) {
                      const pos = list.indexOf(key); if (pos >= 0) list.splice(pos,1);
                    }
                  }
                  conflicts.push(ak+' / '+bk+' — shared profile picture has conflicting values; choose the same avatar for both accounts or reapply it after Get latest.');
                }
                changed = written.some(k => split(k)[0] === 'profiles');
                for (const k of written.filter(k => split(k)[0] === 'profiles')) {
                  const id = split(k)[1], had = mediaIn(beforeProfiles[id], new Set());
                  mediaIn(obj[id], new Set()).forEach(p => { if (!had.has(p)) needed.add(p); });
                }
              }
              if (changed) entries.push({ path: path, mode: '100644', type: 'blob', content: JSON.stringify(obj, null, 2) + '\n' });
            });
          });
        });
      }, Promise.resolve()).then(function () {
        var text = entries.map(function (e) { return e.content; }).join('');
        var used = Object.keys(images).filter(function (p) { return text.indexOf(JSON.stringify(p)) >= 0; });
        if (!entries.length) return null;
        var fresh = used.filter(function (p) { return !h.files[p]; });
        return fresh.reduce(function (chain, p, i) {
          return chain.then(function () {
            stage('Uploading picture ' + (i + 1) + ' of ' + fresh.length + '…');
            return blobs[p] || api('/git/blobs', { method: 'POST', body: { content: images[p], encoding: 'base64' } }).then(function (b) { return (blobs[p] = b.sha); });
          }).then(function (sha) { entries.push({ path: p, mode: '100644', type: 'blob', sha: sha }); });
        }, Promise.resolve()).then(function () {
          stage('Publishing to GitHub…');
          return api('/git/trees', { method: 'POST', body: { base_tree: h.tree, tree: entries } }).catch(function (e) { blobs = {}; throw e; });
        }).then(function (tree) {
          /* Every picture these records point to must really be there before the branch moves. */
          if (!needed.size) return tree;
          return api('/git/trees/' + tree.sha + '?recursive=1').then(function (all) {
            var there = new Set(all.tree.filter(function (e) { return e.size !== 0; }).map(function (e) { return e.path; }));
            var missing = Array.from(needed).filter(function (p) { return !there.has(p); });
            if (missing.length) { blobs = {}; throw new Error('Not published: GitHub does not have ' + missing.join(', ') + '. Your drafts are still here.'); }
            return tree;
          });
        }).then(function (tree) {
          var msg = 'Writer: update ' + written.length + ' record' + (written.length === 1 ? '' : 's') + '\n\n' + written.join('\n');
          return api('/git/commits', { method: 'POST', body: { message: msg, tree: tree.sha, parents: [h.head] } });
        }).then(function (commit) {
          /* Fast-forward only: if the branch moved meanwhile GitHub refuses, and nothing is overwritten. */
          return api('/git/refs/heads/' + encodeURIComponent(c.branch), { method: 'PATCH', body: { sha: commit.sha, force: false } }).then(function () { return commit.sha; });
        });
      }).then(function (commit) {
        /* Local state changes only after GitHub accepted the commit. */
        var pub = loadPub(), originals = {};
        Object.keys(images).forEach(function (p) { originals[p] = 'data:image/' + (/\.jpg$/.test(p) ? 'jpeg' : p.slice(p.lastIndexOf('.') + 1)) + ';base64,' + images[p]; });
        /* An unpublished picture exists only here, so the comparison must show the draft's own copy. */
        open.forEach(function (c) { c.fields.forEach(function (f) { f.preview = restoreImages(f.mine, originals); }); });
        Object.keys(published).forEach(function (k) {
          pub[k] = published[k]; NS.PUB[k] = published[k];
          var untouched = same(NS.DRAFT[k], drafts[k]);
          if (left[k]) {
            /* What is still open stays a draft, starting from the version it was really based on. */
            if (untouched) {
              NS.DRAFT[k] = asDraft(restoreImages(left[k].draft, originals));
              draftBases[k] = left[k].base === MERGE.UNKNOWN ? UNKNOWN_BASE : NS.clone(left[k].base) ?? null;
            }
          } else if (untouched) delete NS.DRAFT[k];
          /* Edited again while publishing: the newer draft grew out of the one just sent. */
          else if (NS.DRAFT[k] && same(draftBases[k], bases[k])) draftBases[k] = NS.clone(live(drafts[k])) ?? null;
        });
        savePub(pub);
        openConflicts = open;
        if (commit) track({ sha: commit, at: Date.now(), n: written.length, media: Array.from(needed), state: 'pending' });
        return Promise.resolve(NS.author.store(NS.DRAFT)).then(function () { refresh(); if (commit) checkMedia(); return { done: done, merged: merged, conflicts: conflicts, open: open, commit: commit || undefined }; });
      });
    });
  }
  var openConflicts = [];
  function publish() {
    if (!conf().token) return Promise.reject(new Error('Add your GitHub token first.'));
    if (!Object.keys(NS.DRAFT).length) return Promise.reject(new Error('There are no drafts to publish.'));
    rememberDraftBases(NS.DRAFT, seen);
    var drafts = NS.clone(NS.DRAFT), bases = NS.clone(draftBases);
    return NS.author.snapshot('Before publishing', NS.author.exportDrafts()).then(function () { return (function attempt(n) {
      return publishOnce(drafts, bases).catch(function (e) {
        if (e.status === 422 && n < 3) return attempt(n + 1); // merge the same drafts again, with the branch’s new head
        throw e;
      });
    })(1); });
  }
  /* After the commit: is it on the public Reader? Only the Reader itself can answer that. */
  var LAST = 'wkpj.writer.lastPublish', timer = null;
  function last() { try { return JSON.parse(get(LAST) || 'null'); } catch (e) { return null; } }
  function track(p) { put(LAST, p ? JSON.stringify(p) : ''); showLast(); clearTimeout(timer); if (p && p.state === 'pending') timer = setTimeout(check, 20000); }
  function readerUrl() { var r = conf().repo.split('/'); return 'https://' + r[0].toLowerCase() + '.github.io/' + r[1] + '/'; }
  function getJson(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }, function () { return null; }); }
  function check() {
    var p = last(); if (!p) return Promise.resolve(null);
    function set(state, note) { var now = last(); if (now && now.sha === p.sha) track(Object.assign({}, p, { state: state, note: note || '', checked: Date.now() })); return last(); }
    return getJson(readerUrl() + 'version.json?' + Date.now()).then(function (v) {
      if (!v || !v.commit) return false;
      if (v.commit === p.sha) return true;
      return getJson('https://api.github.com/repos/' + conf().repo + '/compare/' + p.sha + '...' + v.commit).then(function (c) { return !!c && (c.status === 'ahead' || c.status === 'identical'); });
    }).then(function (there) {
      if (there) return Promise.all((p.media || []).map(function (m) {
        return fetch(readerUrl() + m, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok ? null : m; }, function () { return m; });
      })).then(function (bad) { bad = bad.filter(Boolean); return bad.length ? set('failed', 'The Reader is updated but cannot load: ' + bad.join(', ')) : set('live'); });
      return getJson('https://api.github.com/repos/' + conf().repo + '/actions/runs?event=push&head_sha=' + p.sha).then(function (r) {
        var bad = r && (r.workflow_runs || []).find(function (x) { return x.status === 'completed' && /failure|cancelled|timed_out/.test(x.conclusion); });
        if (bad) return set('failed', 'The checks stopped the update. Your changes are safe on GitHub. ' + bad.html_url);
        return Date.now() - p.at > 45 * 60000 ? set('failed', 'No update after 45 minutes. Your changes are safe on GitHub.') : set('pending');
      });
    });
  }
  function lastText() {
    var p = last(); if (!p) return '';
    var n = p.n + ' change' + (p.n === 1 ? '' : 's'), when = new Date(p.at).toLocaleString();
    return p.state === 'live' ? '✅ Live on the public Reader: ' + n + ' published ' + when + '.'
      : p.state === 'failed' ? '⚠️ Saved on GitHub, but NOT live: ' + n + ' from ' + when + '. ' + p.note
      : '⏳ Saved on GitHub (' + n + ', ' + when + '). Waiting for the public Reader to update…';
  }
  function showLast() { var el = document.querySelector('[data-gh-last]'); if (el) el.textContent = lastText(); }
  if (last() && last().state === 'pending') timer = setTimeout(check, 3000);

  /* Drafts from a backup file. Each keeps the starting point saved with it; without one it is worked out
     from GitHub when publishing, never assumed to be today's version. */
  NS.author.exportDrafts = function () {
    rememberDraftBases(NS.DRAFT, seen);
    return { writerDraftFormat: 1, records: NS.clone(NS.DRAFT), bases: NS.clone(draftBases) };
  };
  NS.author.importDrafts = function (data) {
    var versioned = data && data.writerDraftFormat === 1, records = versioned ? data.records || {} : data, bases = versioned && data.bases || {};
    var added = 0, kept = [];
    Object.keys(records).forEach(function (k) {
      var p = split(k); if (k.indexOf('/') < 1 || NS.TABLES.indexOf(p[0]) < 0 || !p[1] || !records[k] || typeof records[k] !== 'object') return;
      if (Object.prototype.hasOwnProperty.call(NS.DRAFT, k)) {
        if (!same(NS.DRAFT[k], records[k])) kept.push(k);
        return;
      }
      NS.DRAFT[k] = NS.clone(records[k]);
      draftBases[k] = Object.prototype.hasOwnProperty.call(bases, k) ? bases[k] : UNKNOWN_BASE;
      added++;
    });
    return { added: added, kept: kept };
  };
  /* Get latest: bring records changed on GitHub (by another device or a code change) into this Writer. */
  function pull() {
    if (!conf().token) return Promise.reject(new Error('Add your GitHub token first.'));
    return NS.author.snapshot('Before getting the latest', NS.author.exportDrafts()).then(headTree).then(function (h) {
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
      }, Promise.resolve()).then(function () { 
        /* A draft is a whole record, so it would hide what GitHub changed in its other fields. Merge those in. */
        savePub(pub); NS.PUB = Object.assign({}, pub);
        Object.keys(NS.DRAFT).forEach(function (k) {
          if (!Object.prototype.hasOwnProperty.call(draftBases, k) || draftBases[k] === UNKNOWN_BASE) return;
          var r = MERGE.merge(draftBases[k] ?? undefined, live(NS.DRAFT[k]), seen(k));
          if (!r.conflicts.length && same(r.draft, seen(k))) { delete NS.DRAFT[k]; return; }
          NS.DRAFT[k] = NS.clone(asDraft(r.draft));
          draftBases[k] = NS.clone(r.conflicts.length ? r.base : seen(k)) ?? null;
        });
        return Promise.resolve(NS.author.store(NS.DRAFT)).then(function () { refresh(); return changed; });
      });
    });
  }

  function shown(v) {
    if (v === undefined) return '<i>deleted or empty</i>';
    var url = typeof v === 'string' && /^(data:image\/|media\/)/.test(v) && NS.safeUrl(v);
    if (url) return '<img src="' + esc(url) + '" alt="picture" style="max-height:84px;max-width:100%;border-radius:8px">';
    var t = typeof v === 'string' ? v : JSON.stringify(v, null, 1);
    return '<span style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(t.length > 600 ? t.slice(0, 600) + '…' : t) + '</span>';
  }
  function conflictCard() {
    var rows = [];
    openConflicts.forEach(function (c, i) { c.fields.forEach(function (f, j) {
      if (!f.choice) rows.push('<div data-gh-conflict style="border-top:1px solid #ddd;padding:10px 0"><b>' + esc(c.key) + '</b> · ' + esc(f.path || 'whole record') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 0;font-size:13px"><div><small>Your draft</small><br>' + shown(f.preview) + '</div><div><small>On GitHub now</small><br>' + shown(f.theirs) + '</div></div>' +
        '<button class="st-btn sm" data-gh-pick="mine" data-c="' + i + '" data-f="' + j + '">Keep mine</button> <button class="st-btn sm" data-gh-pick="theirs" data-c="' + i + '" data-f="' + j + '">Use GitHub’s</button></div>');
    }); });
    return rows.length ? '<div data-gh-conflicts style="margin-top:12px"><h4 style="margin:0 0 4px">' + rows.length + ' to choose</h4><p style="font-size:13px;margin:0 0 6px">These were changed both here and on GitHub. Nothing is lost: your version stays a draft until you choose.</p>' + rows.join('') + '</div>' : '';
  }
  NS.github = {
    publish: publish, pull: pull, config: conf, checkMedia: checkMedia, check: check, last: last,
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
        '<button class="st-btn" data-gh-act="forget"' + (c.token ? '' : ' disabled') + '>Forget token</button>' +
        '<button class="st-btn" data-gh-act="restore">Bring back earlier drafts</button></div>' +
        '<p style="margin-top:8px;font-size:13px">📝 ' + (n ? n + ' unpublished draft' + (n === 1 ? '' : 's') + ', saved in this browser only.' : 'No unpublished drafts.') + '</p>' +
        '<p data-gh-last style="margin-top:4px;font-size:13px;overflow-wrap:anywhere">' + esc(lastText()) + '</p>' +
        '<p data-gh-status style="margin-top:4px;font-size:13px"></p>' + conflictCard() + '</div>';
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
    var p = e.target.closest && e.target.closest('[data-gh-pick]');
    if (p) {
      var c = openConflicts[p.dataset.c], f = c && c.fields[p.dataset.f]; if (!f) return;
      f.choice = p.dataset.ghPick; answers[c.key + '\n' + f.path] = { choice: f.choice, mine: f.mine, theirs: f.theirs };
      var box = p.closest('[data-gh-card]'); redraw(box);
      if (!document.querySelector('[data-gh-conflict]')) status(document.querySelector('[data-gh-card]'), 'All chosen. Press Publish to send them.');
      return;
    }
    var b = e.target.closest && e.target.closest('[data-gh-act]'); if (!b) return;
    var card = b.closest('[data-gh-card]'), act = b.dataset.ghAct;
    if (act === 'forget') { put(LS.token, ''); redraw(card); return; }
    if (act === 'restore') {
      NS.author.snapshots().then(function (list) {
        var total = 0, kept = 0;
        list.forEach(function (s) { var r = NS.author.importDrafts(s.data); total += r.added; kept += r.kept.length; });
        return Promise.resolve(NS.author.store(NS.DRAFT)).then(function () {
          refresh(); redraw(card);
          status(document.querySelector('[data-gh-card]'), list.length ? total + ' draft' + (total === 1 ? '' : 's') + ' brought back from ' + list.length + ' automatic backups' + (kept ? '; drafts already here were kept' : '') + '. Anything already on GitHub will simply be skipped when you publish.' : 'There are no automatic backups yet.');
        });
      });
      return;
    }
    b.disabled = true;
    stage = function (text) { status(document.querySelector('[data-gh-card]'), text); };
    status(card, act === 'publish' ? 'Publishing…' : 'Getting the latest version…');
    var job = act === 'publish' ? publish().then(function (r) {
      var text = r.done.length ? r.commit ? 'Published ' + r.done.length + ' change' + (r.done.length === 1 ? '' : 's') + '. The line above tells you when it is on the public Reader.' : 'These changes were already on GitHub.' : r.commit ? 'Published the fields that could be combined.' : 'Nothing was published.';
      if (r.conflicts.length) text += r.open.length ? ' Some fields were changed both here and on GitHub. Choose a version for each below, then publish again.' : ' Kept as drafts: ' + r.conflicts.join('; ') + '.';
      if (r.merged.length) text += ' ' + r.merged.length + ' record' + (r.merged.length === 1 ? ' was' : 's were') + ' combined with newer changes from GitHub.';
      return text;
    }) : pull().then(function (n) { return n ? n + ' record' + (n === 1 ? '' : 's') + ' updated from GitHub.' : 'This Writer is up to date.'; });
    job.then(function (text) { redraw(card); status(document.querySelector('[data-gh-card]'), text); })
      .catch(function (err) {
        var msg = err.status === 401 || err.status === 403 ? 'GitHub refused the token. Check that it is for this repository and has Contents: Read and write.' : err.status === 404 ? 'Repository or branch not found, or the token cannot see it.' : (err.message || String(err));
        b.disabled = false; status(card, 'Failed: ' + msg + (act === 'publish' ? ' Nothing was lost: your drafts are still here.' : ''));
      });
  });

})(window.NS);
