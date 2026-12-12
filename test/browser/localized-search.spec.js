/* Run against _site/ after bash scripts/check.sh. BASE_URL, PLAYWRIGHT and CHROME
   are optional. Set BROWSER=webkit for WebKit. Uses an unlocked Sehyun checkpoint. */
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
      save.active = 'sehyun';
      save.flags.introDone = save.flags['dev:sehyun'] = save.flags['in:sehyun'] = true;
      save.fired = Object.fromEntries(NS.list('events').map(event => [event.id, true]));
      NS.S = save;
      Object.assign(NS.D('sehyun'), { auth: true, unlocked: true, lockSeen: true, app: null });
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(element => element.remove());
      NS.setLanguage('fr');
      NS.ui.renderAll();
    });

    const assertMatches = async (input, row, queries) => {
      for (const query of queries) {
        await input.fill(query);
        assert.ok(await row.isVisible(), 'Search should match: ' + query);
      }
    };
    await page.locator('.app-ic[data-app=notes]').first().tap();
    await page.locator('[data-a=folder][data-id=All]').first().tap();
    const notesSearch = page.locator('[data-nfilter]');
    const seoulNote = page.locator('[data-a=note][data-id=n_s_seoul]');
    const quietNote = page.locator('[data-a=note][data-id=n_s_quiet]');
    const seoulTitle = await seoulNote.locator('.rt').innerText();
    assert.notEqual(seoulTitle, 'things i like about seoul');
    await assertMatches(notesSearch, seoulNote, [seoulTitle, 'things i like about seoul', 'le fleuve', 'river at 6am']);
    for (const query of ['le couloir principal', 'the main corridor']) {
      await notesSearch.fill(query);
      assert.equal(await quietNote.isVisible(), false, 'Locked note body should not be indexed');
    }

    await page.evaluate(() => NS.ui.home());
    await page.locator('.app-ic[data-app=mail]').first().tap();
    await page.locator('[data-a=box][data-id=sent]').first().tap();
    const mailSearch = page.locator('[data-mfilter]');
    const transferMail = page.locator('[data-a=mail][data-id=ml_s_transfer]');
    const transferTitle = await transferMail.locator('.rt').last().innerText();
    assert.notEqual(transferTitle, 'Request for transfer');
    await assertMatches(mailSearch, transferMail, [transferTitle, 'Request for transfer', 'ma demande signée', 'my signed request']);
    await page.evaluate(() => NS.setLanguage('en'));
    await assertMatches(mailSearch, transferMail, ['Request for transfer', 'my signed request']);
    assert.deepEqual(errors, []);
    console.log('PASS ' + engine.name() + ' localized Notes and Mail search keeps English queries and excludes locked note bodies');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
