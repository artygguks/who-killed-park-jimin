/* Real, local Writer download. No account or network publishing is used.
   Serve writer-preview/ after scripts/check.sh; WRITER_URL, PLAYWRIGHT and CHROME are optional. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;

(async () => {
  const browser = await engine.launch(engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    await page.goto(process.env.WRITER_URL || 'http://127.0.0.1:13061/');
    await page.waitForFunction(() => window.NS?.canEdit && NS.rec('rposts', 'rp_first_reports'));
    const expected = await page.evaluate(() => {
      const row = NS.clone(NS.rec('rposts', 'rp_first_reports'));
      row.title = 'Public draft title for export check';
      row.authorNote = 'writer-only-export-marker';
      row.comments[0].authorNote = 'nested-writer-only-export-marker';
      NS.studio.inlineApply({ 'rposts/rp_first_reports': row });
      return { title: row.title, comments: row.comments.map(comment => comment.id), cites: row.cites };
    });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(() => NS.author.exportReader())
    ]);
    const html = await fs.readFile(await download.path(), 'utf8');
    assert.doesNotMatch(html, /id="(?:local-author-mode|writer-github|writer-inline)"/);
    const payload = html.match(/window\.NS_STORY_ROWS=(\[.*?\]);/s);
    assert.ok(payload, 'Reader must contain the exported story');
    const story = await page.evaluate(rows => NS.decodeStory(rows), JSON.parse(payload[1]));
    assert.equal(story.bible, undefined);
    const isPrivate = new Set(['rel', 'verifiedBy', 'disprovedBy', 'authorNote']);
    function check(object) {
      if (!object || typeof object !== 'object') return;
      for (const [field, value] of Object.entries(object)) {
        assert.ok(!isPrivate.has(field), 'private Writer field in exported Reader: ' + field);
        check(value);
      }
    }
    check(story.reddit);
    check(story.rposts);
    const post = story.rposts.rp_first_reports;
    assert.equal(post.title, expected.title);
    assert.deepEqual(post.comments.map(comment => comment.id), expected.comments);
    assert.deepEqual(post.cites, expected.cites);
    const pages = await fs.readFile(path.join(__dirname,'../../_site/index.html'),'utf8');
    const pagesRows = JSON.parse(pages.match(/window\.NS_STORY_ROWS=(\[.*?\]);/s)[1]);
    const baseline = await page.evaluate(rows => NS.decodeStory(rows), pagesRows);
    baseline.rposts.rp_first_reports.title = expected.title;
    assert.deepEqual(story, baseline, 'every exported record must match Pages apart from the author edit');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),'wkpj-export-'));
    const offline = await browser.newContext({offline:true});
    try {
      const file = path.join(dir,'reader.html');
      await download.saveAs(file);
      const reader = await offline.newPage(), requests = [], errors = [];
      reader.on('pageerror', e => errors.push(e.message));
      reader.on('request', r => {if (/^https?:/.test(r.url())) requests.push(r.url());});
      await reader.goto(pathToFileURL(file).href);
      await reader.locator('[data-lang=fr]').click();
      await reader.locator('[data-i=start]').waitFor();
      assert.deepEqual(await reader.evaluate(()=>[NS.canEdit,typeof NS.ivQueue,typeof NS.watchTranscript,NS.language(),
        NS.okReal(NS.rec('interviews','iv_kang').req)]),[false,'function','function','fr',false]);
      assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
    } finally {await offline.close();await fs.rm(dir,{recursive:true,force:true});}
    console.log('PASS ' + engine.name() + ' Reader download strips private fields and retains public edits and stable keys');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
