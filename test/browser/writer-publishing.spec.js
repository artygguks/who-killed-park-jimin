/* The author's real failure: pictures uploaded in the Writer must reach GitHub, survive every kind of
   failure, and never be blocked by someone else's edit to the same record. GitHub is simulated in memory. */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), crypto = require('node:crypto');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.WRITER_URL || 'http://127.0.0.1:13050/';
const PROFILE = 'pf_seoyoung', POST = 'po_sy_weekend', OTHER = 'pf_mingyu', PARTNER = 'pf_x_seoyoung';
const small = 'media/writer-57278a1758a7d4c0.jpg', root = __dirname + '/../../';

(async () => {
  const browser = await engine.launch();
  try {
    for (const viewport of [{ width: 1320, height: 900 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      const sha = x => crypto.createHash('sha1').update(x).digest('hex');
      const git = { blobs: {}, trees: {}, commits: {}, head: '', blobPosts: 0, fail: null, live: null, run: null };
      const put = buf => { const s = sha(buf); git.blobs[s] = buf; return s; };
      const commit = (tree, parents) => { const t = 't' + sha(JSON.stringify(tree)); git.trees[t] = tree; const c = 'c' + sha(t + parents); git.commits[c] = { tree: t, parents }; return c; };
      const files = () => git.trees[git.commits[git.head].tree];
      const table = t => JSON.parse(git.blobs[files()['content/' + t + '.json']]);
      const editRemote = (t, id, change) => { const o = table(t); change(o[id]); git.head = commit({ ...files(), ['content/' + t + '.json']: put(Buffer.from(JSON.stringify(o))) }, [git.head]); };
      await page.route('https://api.github.com/**', async route => {
        const q = route.request(), m = q.method(), p = new URL(q.url()).pathname.replace('/repos/fake/wkpj', ''), body = m === 'GET' ? null : q.postDataJSON();
        const step = m + ' ' + p.replace(/\/[a-z]?[0-9a-f]{40}$/, '');
        if (git.fail && git.fail(step)) return git.fail.abort ? route.abort() : route.fulfill({ status: git.fail.status || 500, json: { message: 'Simulated failure' } });
        let j;
        if (p === '/git/ref/heads/main') j = { object: { sha: git.head } };
        else if (m === 'GET' && p.startsWith('/git/commits/')) j = { tree: { sha: git.commits[p.slice(13)].tree } };
        else if (m === 'GET' && p.startsWith('/git/trees/')) j = { tree: Object.entries(p === '/git/trees/main' ? files() : git.trees[p.slice(11)]).map(([path, s]) => ({ path, sha: s, size: git.blobs[s].length })) };
        else if (m === 'GET' && p.startsWith('/git/blobs/')) j = { content: git.blobs[p.slice(11)].toString('base64') };
        else if (p === '/git/blobs') { git.blobPosts++; j = { sha: put(Buffer.from(body.content, 'base64')) }; }
        else if (p === '/git/trees') { const t = { ...git.trees[body.base_tree] }; for (const e of body.tree) t[e.path] = e.sha || put(Buffer.from(e.content)); const k = 't' + sha(JSON.stringify(t)); git.trees[k] = t; j = { sha: k }; }
        else if (p === '/git/commits') { const c = 'c' + sha(JSON.stringify(body)); git.commits[c] = { tree: body.tree, parents: body.parents }; j = { sha: c }; }
        else if (p === '/git/refs/heads/main') { if (git.commits[body.sha].parents[0] !== git.head) return route.fulfill({ status: 422, json: { message: 'Update is not a fast forward' } }); git.head = body.sha; j = {}; }
        else if (p === '/actions/runs') j = { workflow_runs: git.run ? [git.run] : [] };
        else if (p.startsWith('/compare/')) j = { status: 'behind' };
        else throw new Error('Unexpected ' + step);
        await route.fulfill({ json: j });
      });
      await page.route('https://fake.github.io/**', route => {
        const p = new URL(route.request().url()).pathname.replace('/wkpj/', '');
        if (p === 'version.json') return route.fulfill({ json: { commit: git.live || 'older' } });
        return route.fulfill({ status: git.live && git.trees[git.commits[git.live].tree][p] ? 200 : 404, body: '' });
      });
      await page.route('https://raw.githubusercontent.com/**', route => {
        const p = new URL(route.request().url()).pathname.replace('/fake/wkpj/main/', ''), s = files()[p];
        return s ? route.fulfill({ body: git.blobs[s], contentType: 'image/jpeg' }) : route.fulfill({ status: 404, body: '' });
      });
      const ready = () => page.waitForFunction(() => window.NS?.canEdit && NS.github && NS.studio?.inlineApply && NS.preview?.studio && NS.S?.settings);
      await page.goto(url); await ready();
      const start = {}; for (const f of fs.readdirSync(root + 'content')) start['content/' + f] = put(fs.readFileSync(root + 'content/' + f));
      for (const f of fs.readdirSync(root + 'media')) if (/\.(webp|jpe?g|png)$/.test(f)) start['media/' + f] = put(Buffer.from(f));
      git.head = commit(start, []);
      await page.evaluate(() => { localStorage.setItem('wkpj.writer.githubToken', 'offline'); localStorage.setItem('wkpj.writer.githubRepo', 'fake/wkpj'); localStorage.setItem('wkpj.writer.githubBranch', 'main'); });
      // Three different real JPEGs, and a distinct one per upload.
      let n = 0; const original = fs.readFileSync(root + small);
      const jpeg = () => Buffer.concat([original, Buffer.from('upload' + viewport.width + n++)]);
      /* Through the Writer's own Pictures screen, with a real file chooser. */
      const upload = async (group, id, buffer) => {
        await page.evaluate(() => { document.querySelector('#gh-pics')?.remove(); const d = document.createElement('div'); d.id = 'gh-pics'; d.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#fff;color:#111;z-index:99999'; d.innerHTML = NS.author.view('pictures'); document.body.append(d);
          NS.author.bind('pictures', d, { upload(kind, done) { const i = document.createElement('input'); i.type = 'file'; i.onchange = () => NS.author.imageFile(i.files[0]).then(done); i.click(); }, save(lo) { NS.studio.inlineApply(lo); } }); });
        await page.locator('#gh-pics [data-pic-group]').selectOption(group);
        await page.evaluate(id => { const s = document.querySelector('#gh-pics [data-pic-record]'); s.value = [...s.options].find(o => o.value.startsWith(id + ':')).value; s.onchange(); }, id);
        const chooser = page.waitForEvent('filechooser');
        await page.locator('#gh-pics [data-pic-upload]').click();
        await (await chooser).setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
        await page.waitForFunction(() => document.querySelector('#gh-pics [data-pic-status]').textContent === 'Picture updated.');
        await page.evaluate(() => { document.querySelector('#gh-pics').remove(); return NS.author.store(NS.DRAFT); });
      };
      const publish = () => page.evaluate(() => NS.github.publish().catch(e => ({ error: e.message })));
      const drafts = () => page.evaluate(() => NS.clone(NS.DRAFT));
      const bytes = path => git.blobs[files()[path]];
      const tail = b => b.subarray(-12).toString();

      // 1 + 3. A new Instagram avatar while GitHub changes the same account's bio.
      const a1 = jpeg(); await upload('Social profiles', PROFILE, a1);
      editRemote('profiles', PROFILE, r => { r.bio = 'Bio from another agent'; });
      let r = await publish();
      assert.deepEqual(r.done, ['profiles/' + PROFILE], JSON.stringify(r)); assert.deepEqual(r.conflicts, []);
      let rec = table('profiles')[PROFILE];
      assert.equal(rec.bio, 'Bio from another agent'); assert.match(rec.avatar, /^media\/writer-[0-9a-f]{16}\.jpg$/); assert.equal(tail(bytes(rec.avatar)), tail(a1));
      assert.deepEqual(await drafts(), {});
      // 11. The Writer shows the published picture before its own next build.
      assert.match(await page.evaluate(id => NS.safeUrl(NS.rec('profiles', id).avatar), PROFILE), /^https:\/\/raw\.githubusercontent\.com\/fake\/wkpj\/main\/media\/writer-/);
      // ...and the Missing photos panel does not call it missing, but still reports a file GitHub lacks.
      await page.evaluate(() => NS.github.checkMedia());
      assert.deepEqual(await page.evaluate(id => [NS.author.imageReview(NS.rec('profiles', id).avatar), NS.author.imageReview('media/writer-0000000000000000.jpg')], PROFILE), ['', 'missing']);
      // Saved on GitHub is not live. Live only when the public Reader has the commit and its picture.
      assert.equal(await page.evaluate(() => NS.github.last().state), 'pending');
      git.run = { status: 'completed', conclusion: 'failure', html_url: 'https://example.invalid/run' };
      assert.equal(await page.evaluate(() => NS.github.check().then(p => p.state)), 'failed');
      assert.match(await page.evaluate(() => NS.github.card()), /NOT live/);
      git.live = git.head; assert.equal(await page.evaluate(() => NS.github.check().then(p => p.state)), 'live'); git.run = null;

      // 2 + 9. Post picture and another account's avatar in one save.
      const a2 = jpeg(), a3 = jpeg(); await upload('Pictures on individual posts', POST, a2); await upload('Social profiles', OTHER, a3);
      // 5. The connection drops while uploading: nothing is published, both drafts keep their pictures.
      const head = git.head; let hits = 0;
      git.fail = s => s === 'POST /git/blobs' && ++hits === 2; git.fail.abort = true;
      r = await publish(); assert.ok(r.error); assert.equal(git.head, head);
      const pictured = d => JSON.stringify(d).match(/data:image\/jpeg;base64,/g)?.length;
      assert.equal(pictured(await drafts()), 2);
      // 6. GitHub refuses the last step. 7. Then the page is refreshed.
      git.fail = s => s === 'PATCH /git/refs/heads/main';
      r = await publish(); assert.ok(r.error); assert.equal(git.head, head);
      git.fail = null; await page.reload(); await ready(); assert.equal(pictured(await drafts()), 2);
      // 8. Export, lose everything, import.
      const backup = await page.evaluate(async () => { const b = JSON.stringify(NS.author.exportDrafts()); NS.DRAFT = {}; await NS.author.store({}); return b; });
      await page.reload(); await ready(); assert.deepEqual(await drafts(), {});
      assert.ok((await page.evaluate(() => NS.author.snapshots())).length >= 1, 'automatic backups exist');
      assert.equal(await page.evaluate(async b => { const r = NS.author.importDrafts(JSON.parse(b)); await NS.author.store(NS.DRAFT); return r.kept.length; }, backup), 0);
      assert.equal(pictured(await drafts()), 2);
      // The branch moves between reading and writing: merged again, no second upload, nothing overwritten.
      const posted = git.blobPosts; let moved = false;
      git.fail = s => { if (s === 'POST /git/commits' && !moved) { moved = true; editRemote('profiles', OTHER, x => { x.bio = 'Changed meanwhile'; }); } return false; };
      r = await publish(); git.fail = null;
      assert.ok(!r.error, r.error); assert.deepEqual(r.conflicts, []); assert.ok(moved);
      assert.equal(git.blobPosts - posted, 2, 'each picture is uploaded once');
      rec = table('profiles')[OTHER]; assert.equal(rec.bio, 'Changed meanwhile'); assert.equal(tail(bytes(rec.avatar)), tail(a3));
      const photo = table('photos')[table('posts')[POST].imgs[0]]; assert.equal(tail(bytes(photo.src)), tail(a2));
      assert.deepEqual(await drafts(), {});

      // 4. The same picture changed on both sides is asked about, and the original picture stays in the draft.
      const a4 = jpeg(); await upload('Social profiles', PROFILE, a4);
      editRemote('profiles', PROFILE, x => { x.avatar = 'media/jungkook.webp'; });
      r = await publish(); assert.deepEqual(r.open[0].fields.map(f => f.path), ['avatar']);
      assert.equal(table('profiles')[PROFILE].avatar, 'media/jungkook.webp'); assert.match((await drafts())['profiles/' + PROFILE].avatar, /^data:image\/jpeg/);
      await page.evaluate(() => { const d = document.createElement('div'); d.id = 'gh'; d.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#fff;color:#111;z-index:99999'; d.innerHTML = NS.github.card(); document.body.append(d); });
      assert.equal(await page.locator('#gh [data-gh-conflict] img').count(), 2);
      await page.waitForFunction(() => [...document.querySelectorAll('#gh [data-gh-conflict] img')].every(i => i.complete));
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('#gh [data-gh-conflict] img')].every(i => i.naturalWidth > 0)), 'both pictures are visible in the comparison');
      assert.ok(await page.evaluate(() => document.querySelector('#gh').scrollWidth <= innerWidth), 'the comparison fits the screen');
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + viewport.width + '.png' });
      await page.locator('#gh [data-gh-pick=mine]').click(); await page.evaluate(() => document.querySelector('#gh').remove());
      r = await publish(); assert.deepEqual(r.done, ['profiles/' + PROFILE]); assert.equal(tail(bytes(table('profiles')[PROFILE].avatar)), tail(a4));

      // Instagram and X share one picture (#191). Edit both as the Writer does, while GitHub changes only Instagram:
      // either answer must publish, to both accounts, and leave no draft behind.
      assert.equal(table('profiles')[PARTNER].avatar, table('profiles')[PROFILE].avatar, 'the X account follows the chosen picture');
      for (const pick of ['mine', 'theirs']) {
        const a5 = jpeg(); await upload('Social profiles', PROFILE, a5);
        await page.evaluate(id => { const o = NS.profileAvatarPartner(id), live = NS.PUB['profiles/' + o] || NS.BASE.profiles[o]; NS.DRAFT['profiles/' + o] = { ...NS.clone(live), avatar: NS.DRAFT['profiles/' + id].avatar }; return NS.author.store(NS.DRAFT); }, PROFILE);
        const other = pick === 'mine' ? 'media/taehyung.webp' : 'media/jungkook.webp';
        editRemote('profiles', PROFILE, x => { x.avatar = other; });
        r = await publish(); assert.deepEqual(r.open.map(o => o.key), ['profiles/' + PROFILE]);
        assert.deepEqual(Object.keys(await drafts()).sort(), ['profiles/' + PROFILE, 'profiles/' + PARTNER].sort(), 'nothing is lost while it waits');
        await page.evaluate(() => { const d = document.createElement('div'); d.id = 'gh'; d.innerHTML = NS.github.card(); document.body.append(d); });
        await page.locator('#gh [data-gh-pick=' + pick + ']').evaluate(b => b.click()); await page.evaluate(() => document.querySelector('#gh').remove());
        r = await publish(); assert.deepEqual(r.conflicts, [], pick); assert.deepEqual(await drafts(), {}, pick);
        const both = [PROFILE, PARTNER].map(id => table('profiles')[id].avatar); assert.equal(both[0], both[1], pick);
        if (pick === 'mine') assert.equal(tail(bytes(both[0])), tail(a5)); else assert.equal(both[0], other);
      }
      // One account edited alone, the other changed by someone else: ask, never overwrite.
      const a6 = jpeg(); await upload('Social profiles', PROFILE, a6);
      editRemote('profiles', PARTNER, x => { x.avatar = 'media/taehyung.webp'; });
      r = await publish(); assert.equal(r.conflicts.length, 1); assert.equal(table('profiles')[PARTNER].avatar, 'media/taehyung.webp');
      assert.match((await drafts())['profiles/' + PROFILE].avatar, /^data:image\/jpeg/);

      // Location data is removed from a phone photo without touching the image itself.
      const gps = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 16]), Buffer.from('Exif\0\0II*\0\x08\0\0\0', 'latin1'), original.subarray(2)]);
      const clean = Buffer.from(await page.evaluate(b => Array.from(NS.author.withoutLocation(Uint8Array.from(atob(b), c => c.charCodeAt(0))) || []), gps.toString('base64')));
      assert.ok(clean.length && !clean.includes('Exif') && clean.subarray(-2000).equals(original.subarray(-2000)));
      await page.close();
    }
    console.log('PASS ' + engine.name() + ' Writer publishing: uploads, concurrent edits, interrupted and failed saves, refresh, backup, conflict choice and live status, desktop and mobile');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
