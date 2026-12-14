/* Run against the public player built by scripts/check.sh. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;

(async () => {
  const browser = await engine.launch(engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    const mobile = engine === webkit;
    const page = await browser.newPage(mobile
      ? { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.BASE_URL || 'http://localhost:8765/');
    await page.waitForFunction(() => window.NS?.S);
    await page.evaluate(() => {
      NS.S = NS.freshState();
      delete NS.S.theories; // An existing investigation from before this feature.
      NS.S.started = NS.S.introDone = NS.S.warned = NS.S.settings.tutorialSeen = true;
      NS.S.flags.introDone = NS.S.flags['in:seokjin_work'] = true;
      NS.S.fired = Object.fromEntries(NS.list('events').map(event => [event.id, true]));
      Object.assign(NS.D(), { auth: true, unlocked: true, lockSeen: true });
      NS.setLanguage('en');
      NS.save(true);
    });
    async function resume() {
      await page.reload();
      await page.locator('#intro [data-i=continue]').click();
      await page.locator('#intro').waitFor({ state: 'detached' });
    }
    const phase = n => page.evaluate(n => NS.runActions([{ phase: n }]), n);
    const back = () => page.locator('.view .nav [data-a=back]').click();
    const open = () => page.locator('.case-progress button').click();
    const value = () => page.getByRole('progressbar').getAttribute('value');
    const state = () => page.evaluate(() => {
      const { flags, reqDone, deduction, chosen, ending, saved, stats } = NS.S;
      return { flags, reqDone, deduction, chosen, ending, saved, stats };
    });
    const suspect = page.locator('#theory-suspect'), reason = page.locator('#theory-reason');
    const picker = page.locator('#theory-checkpoint');
    const originalReason = 'Timeline\nI wrote “<clue>” & kept the time.';

    await resume();
    await page.locator('[data-a=openApp][data-app=evidence]').click();
    assert.equal(await value(), '0');
    await page.getByRole('progressbar', { name: 'Story progress' }).waitFor();
    const before = await state();
    await open();
    assert.equal(await picker.count(), 0, 'later checkpoints are hidden');
    await page.getByLabel('Who do you suspect?').fill('Evidence');
    await reason.fill(originalReason);
    await resume(); // Unblurred text survives an immediate reload.
    assert.equal(await reason.inputValue(), originalReason);
    await page.evaluate(() => NS.setLanguage('fr'));
    await page.getByLabel('Qui soupçonnez-vous ?').waitFor();
    assert.equal(await suspect.inputValue(), 'Evidence', 'player-written words stay verbatim');
    assert.equal(await reason.inputValue(), originalReason);
    assert.deepEqual(await state(), before, 'typing and translation do not change investigation state');

    await phase(3); // Incoming story actions while writing must not reassign the open entry.
    await reason.fill(originalReason + ' 21 h.');
    await back();
    // Progress counts finished work (#165, investigation-flow overhaul): a phase change on its own earns nothing,
    // and the bar always shows the engine's own figure.
    const shown = await page.evaluate(() => NS.storyProgress());
    assert.equal(shown, 0, 'a bare phase change does not move progress');
    assert.equal(await value(), String(shown));
    await page.getByRole('progressbar', { name: 'Progression de l’enquête' }).waitFor();
    assert.match(await page.locator('.progress-heading span').innerText(), new RegExp('^' + shown + '[\\s\\u202f]+%$'));
    await open();
    assert.equal(await picker.inputValue(), 'second');
    assert.equal(await picker.locator('option').count(), 2);
    assert.equal(await suspect.inputValue(), '');
    await reason.fill('Le témoin est parti tôt.');
    await picker.selectOption('first');
    assert.equal(await reason.inputValue(), originalReason + ' 21 h.');
    await suspect.fill('Quelqu’un d’autre');
    await page.evaluate(() => NS.setLanguage('en'));
    assert.equal(await suspect.inputValue(), 'Quelqu’un d’autre');
    await back();
    await phase(6);
    await open();
    assert.equal(await picker.inputValue(), 'third');
    assert.equal(await picker.locator('option').count(), 3);
    await picker.selectOption('second');
    assert.equal(await reason.inputValue(), 'Le témoin est parti tôt.');
    const code = await page.evaluate(() => NS.exportSave());
    await page.evaluate(code => { NS.resetGame(); NS.importSave(code); }, code);
    await resume();
    assert.equal(await picker.inputValue(), 'second');
    assert.equal(await reason.inputValue(), 'Le témoin est parti tôt.');
    await reason.fill('');
    assert.deepEqual(await page.evaluate(() => Object.keys(NS.S.theories)), ['first']);
    await back();
    // Phase changes alone never move the bar; an ending never reads 100 before the epilogue; the epilogue does.
    let last = Number(await value());
    for (const [action, rule] of [[{ phase: 9 }, v => v === last], [{ ending: 'alt' }, v => v >= last && v <= 99], [{ phase: 10 }, v => v === last], [{ flag: 'epilogueDone' }, v => v === 100]]) {
      await page.evaluate(action => NS.runActions([action]), action);
      const v = Number(await value());
      assert.ok(rule(v), JSON.stringify(action) + ' gave ' + v + ' after ' + last);
      assert.equal(v, await page.evaluate(() => NS.storyProgress()));
      last = v;
    }
    assert.deepEqual(errors, []);
    console.log('PASS ' + engine.name() + ' Evidence milestones, optional private entries, EN/FR, legacy save, reload and import.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
