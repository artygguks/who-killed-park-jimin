/* Run against _site/ after bash scripts/check.sh. BASE_URL, PLAYWRIGHT and CHROME
   are optional. Set BROWSER=webkit for WebKit. Uses a work-phone checkpoint. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await engine.launch(engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 548 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.S);
    await page.evaluate(() => {
      const save = NS.freshState();
      save.warned = save.introDone = true;
      save.settings.language = 'en';
      save.settings.tutorialSeen = true;
      save.flags.introDone = save.flags['in:seokjin_work'] = true;
      save.fired = Object.fromEntries(NS.list('events').map(event => [event.id, true]));
      NS.S = save;
      NS.D().unlocked = true;
      NS.save(true);
    });
    const resume = async () => {
      await page.reload();
      await page.locator('#intro [data-i=continue]').tap();
      await page.locator('#intro').waitFor({ state: 'detached' });
    };
    await resume();
    await page.locator('.app-ic[data-app=reddit]').tap();
    await page.getByText('Unverified Information', { exact: true }).waitFor();
    assert.equal(await page.locator('.rd-post').count(), 0);
    await page.getByRole('button', { name: 'I understand' }).tap();
    assert.equal(await page.locator('.rd-post').count(), 2);
    await page.locator('[data-a=rdSort][data-id=new]').tap();
    assert.equal(await page.locator('.rd-post [data-a=rdOpen]').first().getAttribute('data-id'), 'rp_school_statement');
    const search = page.locator('.rd-search input');
    await search.fill('no matching story');
    await page.locator('[data-rd-empty]').waitFor();
    await search.fill('');
    await page.locator('[data-a=rdOpen][data-id=rp_first_reports]').tap();
    assert.ok(await page.locator('.rd-comment .rd-comment').count() > 0);
    const key = 'rposts:rp_first_reports';
    const before = await page.evaluate(() => JSON.stringify(NS.S.flags));
    await page.locator(`[data-a=rdSave][data-k="${key}"]`).tap();
    assert.equal(await page.evaluate(() => JSON.stringify(NS.S.flags)), before);
    assert.ok(await page.evaluate(k => NS.isSaved(k), key));
    await resume();
    assert.equal(await page.getByText('Unverified Information', { exact: true }).count(), 0);
    assert.equal(await page.locator(`[data-a=rdSave][data-k="${key}"]`).getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => { NS.setLanguage('fr'); NS.ui.rerender(); });
    await page.getByText('Commentaires', { exact: true }).waitFor();
    assert.equal(await page.getByText('Informations non vérifiées', { exact: true }).count(), 0);
    await page.locator('.rd-post [data-a=rdSource]').first().tap();
    await page.waitForFunction(() => NS.D().app === 'safari');
    await page.evaluate(() => {
      NS.S.flags['ev:e_unlock'] = NS.S.flags['in:jimin'] = true;
      NS.ui.openEvidence({ v: 'request', id: 'r_last' });
    });
    await page.locator('[data-a=attach][data-id=r_last]').tap();
    await page.locator(`[data-a=toggleSel][data-k="${key}"]`).tap();
    await page.locator('#sendReq').tap();
    await page.getByText('Ça vient d’où, d’un forum ? Il nous faut du solide.', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => NS.S.reqTries.r_last || 0), 0);
    assert.equal(await page.evaluate(() => NS.has('req:r_last')), false);
    await page.evaluate(() => { NS.resetGame(); NS.S.dev.seokjin_work = { unlocked: true, nav: {}, scroll: {} }; NS.ui.openApp('reddit'); });
    await page.getByText('Informations non vérifiées', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS ${engine.name()} Reddit mobile feed, notice, bookmarks, public sources and optional lead feedback.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
