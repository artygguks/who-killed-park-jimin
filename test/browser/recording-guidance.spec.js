/* Release-build help regression, using first-lead checkpoints. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;

(async () => {
  const browser = await engine.launch(engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    for (const language of ['en', 'fr']) {
      const page = await browser.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(process.env.BASE_URL || 'http://127.0.0.1:13062/');
      await page.waitForFunction(() => window.NS?.S);
      await page.evaluate(language => {
        const save = NS.freshState();
        save.started = save.warned = save.introDone = true;
        save.settings.tutorialSeen = true;
        save.flags.introDone = save.flags['in:seokjin_work'] = true;
        save.fired = Object.fromEntries(NS.list('events').map(event => [event.id, true]));
        NS.S = save;
        NS.setLanguage(language);
        Object.assign(NS.D(), { auth: true, unlocked: true });
        document.querySelectorAll('.language-panel,.intro,.brief').forEach(element => element.remove());
        NS.ui.openEvidence({ v: 'files' });
      }, language);
      const prompt = page.locator('.view [data-a=reviewCaseRecordings]');
      assert.equal(await prompt.count(), 0, 'guidance must not anticipate the first lead');
      await page.evaluate(() => {
        for (const flag of ['ev:e_unlock', 'dev:jimin', 'in:jimin', 'req:r_last', 'phase:2', 'ask_leads', 'c:dl_leads', 'lead_photo_open']) {
          NS.S.flags[flag] = true;
        }
        NS.S.clock = { t: '2026-02-13T23:10', at: Date.now() };
        NS.ui.rerender();
      });
      await prompt.waitFor();
      assert.equal(await page.locator('[data-id=d_stmt_jk]').count(), 0, 'unreviewed summary stays inaccessible');
      await prompt.tap();
      await page.waitForFunction(() => NS.D().app === 'voicememos');
      await page.locator('[data-a=memo][data-id=a_int_jk]').waitFor();
      assert.equal(await page.evaluate(() => NS.has('heard:a_int_jk')), false, 'navigation does not grant review');
      await page.evaluate(() => NS.ui.openEvidence({ v: 'root' }));
      await page.locator('.view [data-a=hint]').tap();
      const sheet = page.locator('.sheet.on');
      // Since the stall fix (audit, 12 Dec) Stuck? names the exact recording that blocks the next lead.
      await sheet.locator('[data-a=hintItem][data-k="audio:a_int_jk"]').tap();
      await page.waitForFunction(() => NS.D().app === 'voicememos' && NS.ui.route()?.id === 'a_int_jk');
      await sheet.waitFor({ state: 'hidden' });
      assert.equal(await page.evaluate(() => NS.has('heard:a_int_jk')), false, 'opening the recording does not grant review');
      await page.evaluate(() => {
        NS.S.flags['heard:a_int_jk'] = true;
        NS.ui.openEvidence({ v: 'files' });
      });
      await page.locator('[data-id=d_stmt_jk]').waitFor();
      await page.evaluate(() => {
        for (const id of ['a_int_jk', 'a_int_tae', 'a_int_hoseok', 'a_int_yoongi']) NS.S.flags['heard:' + id] = true;
        NS.ui.rerender();
      });
      assert.equal(await prompt.count(), 0, 'interviews without a matching summary must not keep the prompt open');
      assert.deepEqual(errors, []);
      console.log('PASS ' + engine.name() + ' ' + language + ' recording guidance and existing summary gate');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
