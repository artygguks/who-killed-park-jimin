/* Design system regression (iOS 27 pass, 12 Dec).
   - Native app windows carry .native; Instagram, X, Reddit and Spotify never do (they keep their branding).
   - The Evidence tab bar appears on section roots only, navigates, and never on the board or detail screens.
   - Evidence statuses render as class-based capsules.
   - The board zooms with its controls, keeps a tap on a person as a selection, and fits back.
   - No horizontal overflow at 320 px in English or French; reduced motion turns transitions off.
   Uses a mid-game checkpoint from the public playthrough. */
'use strict';
const assert = require('node:assert/strict');
const { route, engine } = require('./full-investigation.spec.js');

async function check(page) {
  const go = fn => page.evaluate(`(${fn})()`).then(() => page.waitForTimeout(500));
  const native = () => page.evaluate(() => { const w = document.querySelector('#os .appwin'); return { app: w.dataset.app, native: w.classList.contains('native') }; });
  await page.evaluate(() => { document.querySelectorAll('.banner').forEach(b => b.remove()); NS.ui.switchDevice(NS.mainDev()); });
  await page.waitForTimeout(500);
  for (const [app, dev, expect] of [['evidence', null, true], ['messages', 'seokjin_work', true], ['settings', 'seokjin_work', true], ['glimpse', 'jimin', false], ['chirp', 'jimin', false], ['reddit', 'seokjin_work', false]]) {
    if (app === 'evidence') await go(() => NS.ui.openEvidence({ v: 'root' }));
    else await page.evaluate(([a, d]) => { NS.D(d).unlocked = true; NS.ui.go({ dev: d, app: a, r: { v: 'root' } }); }, [app, dev]).then(() => page.waitForTimeout(700));
    const n = await native();
    assert.equal(n.app, app); assert.equal(n.native, expect, app + ' native flag');
  }
  // Tab bar: present on roots, absent on detail and board, and it navigates.
  await go(() => NS.ui.openEvidence({ v: 'root' }));
  assert.equal(await page.locator('.evtabs').count(), 1);
  await page.locator('.evtabs [data-v=requests]').click(); await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => NS.ui.route().v), 'requests');
  assert.equal(await page.locator('.evtabs [data-v=requests].on').count(), 1);
  await page.locator('.req').first().click(); await page.waitForTimeout(400);
  assert.equal(await page.locator('.evtabs').count(), 0, 'no tab bar on a lead detail');
  await go(() => NS.ui.openEvidence({ v: 'board' }));
  assert.equal(await page.locator('.evtabs').count(), 0, 'no tab bar on the board canvas');
  // Board zoom.
  await page.locator('.cork-zoom [data-zoom=in]').click(); await page.waitForTimeout(400);
  assert.match(await page.evaluate(() => document.querySelector('.cork-pan').style.transform), /scale\(1\.[1-9]/);
  await page.locator('.pin').first().click(); await page.waitForTimeout(400);
  assert.equal(await page.locator('.pin.sel').count(), 1, 'a tap still selects a person while zoomed');
  await page.locator('.cork-zoom [data-zoom=fit]').click(); await page.waitForTimeout(400);
  assert.match(await page.evaluate(() => document.querySelector('.cork-pan').style.transform), /scale\(1\)/);
  // Status capsules.
  await go(() => NS.ui.openEvidence({ v: 'saved' }));
  assert.ok(await page.locator('.evst').count() > 0, 'status capsules rendered');
  assert.equal(await page.locator('.item small[style*="color:#"]').count(), 0, 'no inline status colours left');
  // Narrow screens, both languages.
  await page.setViewportSize({ width: 320, height: 568 });
  for (const lang of ['en', 'fr']) {
    await page.evaluate(l => NS.setLanguage(l), lang);
    for (const fn of [() => NS.ui.openEvidence({ v: 'root' }), () => NS.ui.openEvidence({ v: 'requests' }), () => NS.ui.go({ dev: NS.mainDev(), app: 'settings', r: { v: 'root' } })]) {
      await go(fn);
      const o = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth, tabs: [...document.querySelectorAll('.evtabs button span')].filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.textContent) }));
      assert.ok(o.doc <= o.vw, lang + ' horizontal overflow ' + JSON.stringify(o));
      assert.deepEqual(o.tabs, [], lang + ' clipped tab labels');
    }
  }
  console.log('PASS ' + engine.name() + ' native/third-party split, Evidence tabs, board zoom, status capsules, 320 px EN/FR');
}
(async () => {
  const browser = await engine.launch();
  try {
    await route(browser, { language: 'en', ending: 'canon', explore: false, stop: 'after:r_inst' }, check);
    // Reduced motion: the system preference disables transitions.
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8765/');
    await page.waitForFunction(() => window.NS?.S);
    const d = await page.evaluate(() => getComputedStyle(document.querySelector('#os .appwin')).transitionDuration);
    assert.ok(d.split(',').every(x => parseFloat(x) < 0.01), 'reduced motion transition ' + d);
    await ctx.close();
    console.log('PASS ' + engine.name() + ' reduced motion');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
