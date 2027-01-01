/* Private Writer regression. Build with scripts/check.sh and serve writer-preview/.
   WRITER_URL, PLAYWRIGHT and CHROME are optional. GitHub requests are mocked. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.WRITER_URL || 'http://127.0.0.1:13050/';
const note = 'n_j_todo';
const key = 'notes/' + note;
const remoteChange = 'Body independently edited on GitHub';
const localChange = 'Title edited in the Writer';

(async () => {
  const options = engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
    let remote, pendingTree, updates = 0, onUpdateRef, history = [];
    await page.route('https://api.github.com/**', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname.replace('/repos/fake/local-test', '');
      const method = request.method();
      let json;
      if (path === '/git/ref/heads/audit') json = { object: { sha: 'head' } };
      else if (path === '/git/commits/head') json = { tree: { sha: 'tree1' } };
      else if (path === '/git/trees/tree1') json = { tree: [{ path: 'content/notes.json', sha: 'blob1' }] };
      else if (path === '/git/blobs/blob1') json = { content: Buffer.from(JSON.stringify(remote)).toString('base64') };
      else if (path === '/git/trees/tree2') json = { tree: [] };
      else if (path === '/commits') json = history.map((_, i) => ({ sha: 'old' + i })).reverse();
      else if (path === '/contents/content/notes.json') json = { sha: 'history-' + new URL(request.url()).searchParams.get('ref') };
      else if (path.startsWith('/git/blobs/history-old')) json = { content: Buffer.from(JSON.stringify(history[Number(path.slice(22))])).toString('base64') };
      else if (path === '/git/trees' && method === 'POST') {
        pendingTree = JSON.parse(request.postDataJSON().tree[0].content);
        json = { sha: 'tree2' };
      } else if (path === '/git/commits' && method === 'POST') json = { sha: 'fake-commit' };
      else if (path === '/git/refs/heads/audit' && method === 'PATCH') {
        assert.equal(request.postDataJSON().force, false);
        if (onUpdateRef) await onUpdateRef();
        remote = pendingTree;
        updates++;
        json = {};
      } else if (path === '/actions/runs') json = { workflow_runs: [] };
      else throw new Error('Unexpected mocked route ' + method + ' ' + path);
      await route.fulfill({ json });
    });
    await page.route('https://fake.github.io/**', route => route.fulfill({ status: 404, body: '' }));
    const ready = () => page.waitForFunction(() => window.NS?.canEdit && NS.github && NS.studio?.inlineApply && NS.preview?.studio && NS.S?.settings);
    await page.goto(url);
    await ready();
    remote = await page.evaluate(() => JSON.parse(JSON.stringify(NS.BASE.notes)));
    const otherNotes = Object.fromEntries(Object.entries(remote).filter(([id]) => id !== note));
    remote[note].body = remoteChange;
    await page.evaluate(() => {
      localStorage.setItem('wkpj.writer.githubToken', 'offline-test-token');
      localStorage.setItem('wkpj.writer.githubRepo', 'fake/local-test');
      localStorage.setItem('wkpj.writer.githubBranch', 'audit');
    });

    const edit = async title => {
      await page.evaluate(id => NS.studio.editKey('notes:' + id), note);
      await page.locator('.st-field[data-f=title] input').fill(title);
      await page.locator('[data-act=save]').click();
      await page.evaluate(() => NS.author.store(NS.DRAFT));
    };
    const publish = () => page.evaluate(() => NS.github.publish());
    // 1. Different fields of one record: both survive without a question.
    await edit(localChange);
    const first = await publish();
    assert.deepEqual(first.done, [key]);
    assert.deepEqual(first.merged, [key]);
    assert.deepEqual(first.conflicts, []);
    assert.equal(remote[note].title, localChange);
    assert.equal(remote[note].body, remoteChange);
    assert.equal(await page.evaluate(k => k in NS.DRAFT, key), false);

    // 2. The same field on both sides: GitHub's stays, mine stays a draft through pull and reload,
    //    and the other field of the same record is still published.
    await page.evaluate(id => NS.studio.editKey('notes:' + id), note);
    await page.evaluate(k => { const r = NS.clone(NS.rec('notes', k.slice(6))); r.title = 'My title'; r.body = 'My body'; NS.studio.inlineApply({ [k]: r }); return NS.author.store(NS.DRAFT); }, key);
    remote[note].title = 'Their title';
    const clash = await publish();
    assert.deepEqual(clash.done, []);
    assert.ok(clash.conflicts[0].startsWith(key));
    assert.deepEqual(clash.open[0].fields.map(f => f.path), ['title']);
    assert.equal(remote[note].title, 'Their title');
    assert.equal(remote[note].body, 'My body');
    await page.evaluate(() => NS.github.pull());
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), 'My title');
    const before = updates;
    assert.deepEqual((await publish()).open[0].fields.map(f => f.path), ['title']);
    assert.equal(updates, before, 'an unresolved conflict writes nothing');
    // The author chooses in the publishing card.
    await page.evaluate(() => { const host = document.createElement('div'); host.id = 'gh-test'; host.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#fff;color:#111;z-index:99999'; host.innerHTML = NS.github.card(); document.body.append(host); });
    assert.equal(await page.locator('#gh-test [data-gh-conflict]').count(), 1);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await page.locator('#gh-test [data-gh-pick=mine]').click();
    assert.equal(await page.locator('#gh-test [data-gh-conflict]').count(), 0);
    await page.evaluate(() => document.getElementById('gh-test').remove());
    assert.deepEqual((await publish()).done, [key]);
    assert.equal(remote[note].title, 'My title');

    // 3. An edit made while publishing stays a draft.
    const sent = updates;
    await edit(localChange);
    let updateArrived;
    const arriving = new Promise(resolve => { updateArrived = resolve; });
    let finishUpdate;
    onUpdateRef = () => new Promise(resolve => { finishUpdate = resolve; updateArrived(); });
    const publishing = publish();
    try {
      await arriving;
      await edit('A newer local title');
    } finally { finishUpdate?.(); }
    const result = await publishing;
    assert.deepEqual(result.done, [key]);
    assert.deepEqual(result.conflicts, []);
    assert.equal(updates, sent + 1);
    assert.equal(remote[note].body, 'My body');
    assert.equal(remote[note].title, localChange);
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), 'A newer local title');
    assert.deepEqual(Object.fromEntries(Object.entries(remote).filter(([id]) => id !== note)), otherNotes);
    onUpdateRef = null;
    assert.deepEqual((await publish()).done, [key]);
    assert.equal(remote[note].title, 'A newer local title');
    assert.equal(remote[note].body, 'My body');
    // 4. Drafts from before starting points were recorded, and old backup files: the starting point is
    //    worked out from the published history. Today's GitHub fields are never silently replaced.
    const original = await page.evaluate(id => NS.clone(NS.BASE.notes[id]), note);
    history = [{ ...otherNotes, [note]: original }, JSON.parse(JSON.stringify(remote))];
    await page.evaluate(k => {
      const legacy = { [k]: { ...NS.BASE.notes.n_j_todo, title: 'Unversioned local title' } };
      localStorage.setItem('nsfp_author_drafts:' + location.pathname, JSON.stringify(legacy));
    }, key);
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), 'Unversioned local title');
    const legacy = await publish();
    assert.deepEqual(legacy.open[0].fields.map(f => f.path), ['title']);
    assert.equal(remote[note].title, 'A newer local title');
    assert.equal(remote[note].body, 'My body', 'the old body in the draft does not undo the published one');
    // A backup keeps its starting point, and importing never replaces a draft already here.
    const backup = await page.evaluate(() => NS.author.exportDrafts());
    assert.equal(backup.writerDraftFormat, 1);
    const imported = await page.evaluate(({ k, backup }) => {
      const same = NS.author.importDrafts(backup);
      const other = NS.author.importDrafts({ [k]: { title: 'other' } });
      delete NS.DRAFT[k];
      const back = NS.author.importDrafts(backup);
      return [same, other, back, NS.DRAFT[k].title];
    }, { k: key, backup });
    assert.deepEqual(imported, [{ added: 0, kept: [] }, { added: 0, kept: [key] }, { added: 1, kept: [] }, 'Unversioned local title']);
    assert.deepEqual(Object.fromEntries(Object.entries(remote).filter(([id]) => id !== note)), otherNotes);
    console.log(`PASS ${engine.name()} Writer publishing: field merge, conflict kept and chosen, in-flight edit, old drafts and backups`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
