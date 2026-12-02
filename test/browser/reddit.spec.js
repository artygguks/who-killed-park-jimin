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
    await page.getByRole('heading', { name: 'r/WhatHappenedToJimin', exact: true }).waitFor();
    assert.equal(await page.locator('.rd-post').count(), 2);
    await page.setViewportSize({ width: 320, height: 500 });
    assert.ok(await page.locator('.rd-scroll').evaluate(feed => feed.scrollWidth <= feed.clientWidth));
    await page.setViewportSize({ width: 375, height: 548 });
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

    if (await page.evaluate(() => !!NS.apps.spotify)) {
      const track = 'playlists:pl_j_practice:pl_j_practice_t2';
      const actualProof = 'm:c_jh:lib';
      assert.deepEqual(await page.evaluate(({ track, actualProof }) => {
        NS.S.flags['dev:jimin'] = true;
        Object.assign(NS.D('jimin'), { auth: true, unlocked: true });
        const saved = [NS.saveItem(track), NS.saveItem(actualProof)].map(Boolean);
        NS.ui.rerender();
        return saved;
      }, { track, actualProof }), [true, true]);
      const choose = key => page.locator(`[data-a=toggleSel][data-k="${key}"]`).tap();
      await choose(key);
      await choose(track);
      await page.locator('#sendReq').tap();
      await page.getByText('L’historique d’écoute ne nous dit pas ce qui s’est passé. Tu as trouvé autre chose ?', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => NS.S.reqTries.r_last || 0), 0);
      assert.equal(await page.evaluate(() => NS.has('req:r_last')), false);
      await choose(key);
      await choose(actualProof);
      await page.locator('#sendReq').tap();
      await page.waitForFunction(() => NS.has('req:r_last'));
      await page.locator('#layer .dlg button').first().tap();
      await page.locator('#layer .dlg').waitFor({ state: 'detached' });
    }

    for (const ending of ['canon', 'alt']) {
      await page.evaluate(ending => {
        delete NS.S.flags['ending:canon'];
        delete NS.S.flags['ending:alt'];
        delete NS.S.flags.epi1;
        delete NS.S.flags.epiA1;
        NS.S.flags['ending:' + ending] = true;
        NS.S.flags[ending === 'canon' ? 'epi1' : 'epiA1'] = true;
        NS.S.clock = { t: '2026-09-14T22:00', at: Date.now() };
        NS.ui.openApp('reddit', { v: 'root', reset: true });
      }, ending);
      await page.locator('[data-a=rdOpen][data-id=rp_school_review]').waitFor();
      const unique = ending === 'canon' ? 'rp_memorial_plaque' : 'rp_october_trial';
      const other = ending === 'canon' ? 'rp_october_trial' : 'rp_memorial_plaque';
      assert.equal(await page.locator(`[data-a=rdOpen][data-id=${unique}]`).count(), 1);
      assert.equal(await page.locator(`[data-a=rdOpen][data-id=${other}]`).count(), 0);
    }
    await page.evaluate(() => {
      NS.resetGame();
      NS.S.dev.seokjin_work = { unlocked: true, nav: {}, scroll: {} };
      NS.setLanguage('fr');
      NS.ui.openApp('reddit', { v: 'root', reset: true });
    });
    await page.getByText('Informations non vérifiées', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS ${engine.name()} Reddit mobile feed, notice, bookmarks, public sources and optional lead feedback.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
