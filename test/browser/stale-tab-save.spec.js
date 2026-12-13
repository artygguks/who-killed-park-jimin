/* Player save regression. Build with scripts/check.sh and serve _site/.
   BASE_URL, PLAYWRIGHT and CHROME are optional. Set BROWSER=webkit for WebKit. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const key = 'notes:n_j_todo';

(async () => {
  const options = engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await engine.launch(options);
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const first = await context.newPage(), other = await context.newPage();
    const goto = async page => {
      await page.goto(url);
      await page.waitForFunction(() => window.NS?.S);
    };
    const resume = async page => {
      await page.locator('#intro [data-i=continue]').click();
      await page.locator('#intro').waitFor({ state: 'detached' });
    };
    const openSettings = async page => {
      await page.locator('#sideCtl [data-s=home]').click();
      await page.locator('.home [data-a=openApp][data-app=settings]:visible').first().click();
    };
    const disk = page => page.evaluate(() => JSON.parse(localStorage.getItem('nsfp_save_v2')));
    await goto(first);
    // Share an unlocked starting point. Subsequent actions use ordinary UI.
    await first.evaluate(() => {
      const save = NS.freshState();
      save.clock.t = '2026-02-13T23:10';
      save.started = save.warned = save.introDone = true;
      save.settings.language = 'en'; save.settings.tutorialSeen = true;
      save.active = 'jimin';
      save.flags.introDone = save.flags['dev:jimin'] = save.flags['in:jimin'] = 1;
      for (const event of NS.list('events')) save.fired[event.id] = true;
      NS.S = save;
      Object.assign(NS.D('jimin'), {
        auth: true, unlocked: true, app: 'notes', nav: { notes: [{ v: 'root' }, { v: 'note', id: 'n_j_todo' }] }
      });
      NS.save(true);
    });
    await first.reload();
    await resume(first);
    await goto(other);
    await resume(other);
    await first.bringToFront();
    await first.locator('[data-a=saveNote][data-id=n_j_todo]').click();
    await first.waitForFunction(item => Boolean(JSON.parse(localStorage.getItem('nsfp_save_v2')).saved[item]), key);
    const exportWithBookmark = await first.evaluate(() => NS.exportSave());
    const restored = JSON.parse(Buffer.from(exportWithBookmark.slice(6), 'base64').toString('utf8'));
    restored.settings.text = 1.1;
    const restoreCode = 'NSFP1.' + Buffer.from(JSON.stringify(restored)).toString('base64');

    await other.bringToFront();
    await other.locator('#sideCtl [data-s=home]').click();
    const warning = other.locator('.save-conflict-panel');
    await warning.waitFor();
    assert.match(await warning.innerText(), /Another tab saved this investigation/);
    await warning.locator('[data-save-stay]').click();
    await openSettings(other);
    await other.locator('[data-a=language]').click();
    await other.locator('[data-lang=fr]').click();
    assert.equal(await other.locator('html').getAttribute('lang'), 'fr');
    assert.equal((await disk(other)).settings.language, 'en');
    assert.ok((await disk(other)).saved[key]);
    await first.reload();
    await resume(first);
    assert.ok(await first.evaluate(item => NS.isSaved(item), key));

    // Restoring is an explicit new session even when this tab was stale.
    await other.bringToFront();
    await other.locator('[data-a=go][data-v=game]').click();
    await other.locator('#saveCode').fill(restoreCode);
    await other.locator('[data-a=importSave]').click();
    await other.locator('#intro [data-i=continue]').waitFor();
    await resume(other);
    assert.ok(await other.evaluate(item => NS.isSaved(item), key));
    assert.equal((await disk(other)).settings.text, 1.1);

    // Restart is also explicit. The other tab cannot later resurrect progress.
    await openSettings(other);
    await other.locator('[data-a=go][data-v=game]').click();
    await other.locator('[data-a=restart]').click();
    await other.locator('[role=alertdialog] button.destructive').click();
    await other.locator('.language-panel [data-lang=fr]').click();
    await other.locator('#intro [data-i=start]').waitFor();
    assert.equal((await disk(other)).introDone, false);
    await first.bringToFront();
    await first.locator('#sideCtl [data-s=home]').click();
    await first.locator('[data-save-reload]').click();
    await first.locator('.language-panel [data-lang=fr]').click();
    await first.locator('#intro [data-i=start]').waitFor();
    assert.equal((await disk(first)).introDone, false);
    assert.equal((await disk(first)).saved[key], undefined);
    console.log(`PASS ${engine.name()} two-tab save protection, explicit restore, and no resurrection after restart`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
