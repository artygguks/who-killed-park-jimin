/* Run against _site/ after bash scripts/check.sh. BASE_URL, PLAYWRIGHT and CHROME
   are optional. Set BROWSER=webkit for WebKit. Uses an unlocked work-phone checkpoint. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await engine.launch(engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.S);
    await page.evaluate(() => {
      const save = NS.freshState();
      save.started = save.warned = save.introDone = true;
      save.settings.tutorialSeen = true;
      save.flags.introDone = save.flags['in:seokjin_work'] = true;
      save.fired = Object.fromEntries(NS.list('events').map(event => [event.id, true]));
      NS.S = save;
      Object.assign(NS.D('seokjin_work'), { auth: true, unlocked: true, lockSeen: true, app: null });
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(element => element.remove());
      NS.setLanguage('en');
      NS.ui.renderAll();
    });
    await page.locator('.app-ic[data-app=safari]').first().tap();
    const address = page.locator('.urlbar input');
    const result = page.locator('.sresult[data-value=w_bamboo]');
    const search = async () => {
      await address.fill('bamboo');
      await address.press('Enter');
      await page.waitForFunction(() => NS.ui.route().v === 'search');
    };
    for (const language of ['en', 'fr']) {
      await page.evaluate(language => NS.setLanguage(language), language);
      await search();
      assert.equal(await result.count(), 0, 'Unpublished board must not appear in ' + language);
    }

    await page.evaluate(() => NS.setClock('2026-02-12T00:40'));
    await search();
    await result.tap();
    await page.locator('.bb-list').waitFor();
    const expectedIds = ['#1184', '#1185', '#1183', '#1179', '#1120', '#0861', '#0862', '#0863', '#0602'];
    const englishDates = ['2026.02.11', '2026.02.11', '2026.02.10', '2026.01.27', '2025.11.24', '2025.02.17', '2025.02.17', '2025.02.17', '2024.10.09'];
    const frenchDates = ['11 février 2026', '11 février 2026', '10 février 2026', '27 janvier 2026', '24 novembre 2025', '17 février 2025', '17 février 2025', '17 février 2025', '9 octobre 2024'];
    for (const [language, expectedDates] of [['fr', frenchDates], ['en', englishDates]]) {
      await page.evaluate(language => NS.setLanguage(language), language);
      assert.deepEqual(await page.locator('.bb-post .bb-h b').allTextContents(), expectedIds);
      assert.deepEqual(await page.locator('.bb-post .bb-h small').allTextContents(), expectedDates);
      const quotes = await page.evaluate(() => NS.tr(NS.rec('web', 'w_bamboo').body).split('\n').filter(Boolean)
        .map(line => line.split('** — ').at(-1)));
      assert.deepEqual(await page.locator('.bb-post p').allTextContents(), quotes);
      assert.equal(await page.evaluate(() => NS.ui.route().id), 'w_bamboo');
    }
    assert.deepEqual(errors, []);
    console.log('PASS ' + engine.name() + ' all nine Bamboo Forest records, quotes and dates display in English and French after the publication gate');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
