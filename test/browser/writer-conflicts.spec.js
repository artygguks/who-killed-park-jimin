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
    let remote, pendingTree, updates = 0, onUpdateRef;
    await page.route('https://api.github.com/**', async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname.replace('/repos/fake/local-test', '');
      const method = request.method();
      let json;
      if (path === '/git/ref/heads/audit') json = { object: { sha: 'head' } };
      else if (path === '/git/commits/head') json = { tree: { sha: 'tree1' } };
      else if (path === '/git/trees/tree1') json = { tree: [{ path: 'content/notes.json', sha: 'blob1' }] };
      else if (path === '/git/blobs/blob1') json = { content: Buffer.from(JSON.stringify(remote)).toString('base64') };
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
      } else throw new Error('Unexpected mocked route ' + method + ' ' + path);
      await route.fulfill({ json });
    });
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
    await edit(localChange);
    const first = await publish();
    assert.equal(first.done.length, 0);
    assert.ok(first.conflicts[0].startsWith(key));
    assert.equal(await page.evaluate(() => NS.github.pull()), 1);
    await page.addInitScript(({key}) => {
      document.addEventListener('DOMContentLoaded', () => {
        const mount = NS.ui.mount;
        NS.ui.mount = function (...args) {
          window.firstPublishedBody = NS.PUB[key]?.body;
          return mount.apply(this, args);
        };
      });
    }, {key});
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(() => window.firstPublishedBody), remoteChange);
    const restoredBody = await page.evaluate(async k => {
      NS.PUB = {};
      NS.DRAFT = await NS.author.load();
      NS.mergeStory();
      return NS.PUB[k]?.body;
    }, key);
    assert.equal(restoredBody, remoteChange);
    const second = await publish();
    assert.deepEqual(second, first);
    assert.equal(updates, 0);
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), localChange);

    // Reapply the title to the newly pulled version. A subsequent edit made
    // while publishing must stay in the local draft after the request finishes.
    await page.evaluate(k => {
      delete NS.DRAFT[k];
      NS.mergeStory();
      return NS.author.store(NS.DRAFT);
    }, key);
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
    assert.equal(updates, 1);
    assert.equal(remote[note].body, remoteChange);
    assert.equal(remote[note].title, localChange);
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), 'A newer local title');
    assert.deepEqual(Object.fromEntries(Object.entries(remote).filter(([id]) => id !== note)), otherNotes);
    onUpdateRef = null;
    assert.deepEqual((await publish()).done, [key]);
    assert.equal(remote[note].title, 'A newer local title');
    assert.equal(remote[note].body, remoteChange);
    // Existing Writers stored plain record maps. Load one in its original
    // storage format and verify an update does not assign a false base.
    await page.evaluate(k => {
      const legacy = { [k]: { ...NS.BASE.notes.n_j_todo, title: 'Unversioned local title' } };
      localStorage.setItem('nsfp_author_drafts:' + location.pathname, JSON.stringify(legacy));
    }, key);
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(k => NS.DRAFT[k].title, key), 'Unversioned local title');
    const legacy = await publish();
    assert.equal(legacy.done.length, 0);
    assert.ok(legacy.conflicts[0].includes('original draft base is unknown'));
    assert.equal(updates, 2);
    console.log(`PASS ${engine.name()} Writer draft conflict across pull/reload, reapply, in-flight edit retention, and legacy draft protection`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
