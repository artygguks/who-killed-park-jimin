/* Full Stuck? guide and the timed help offer (12 Dec).
   At the start of phase 5 the player must read the 2025 case file in Mail.
   1. Stuck? → "Still stuck? Show me where to look" → "Have you checked Mail…?" → "Show the solution"
      names the file, and its button opens it.
   2. With no progress, the game pops up "Need a hand?"; "Show the solution" opens the same answer.
      "Not now" doubles the wait. Settings → Investigation can turn the offer off. EN and FR. */
'use strict';
const assert = require('node:assert/strict');
const { route, engine } = require('./full-investigation.spec.js');

async function check(page, language) {
  const fr = language === 'fr', sheet = page.locator('#layer .sheet');
  const text = async () => (await sheet.innerText()).replace(/\s+/g, ' ');
  await page.evaluate(() => { document.querySelectorAll('.banner').forEach(b => b.remove()); NS.ui.switchDevice(NS.mainDev()); });
  await page.waitForTimeout(500);
  await page.evaluate(() => NS.ui.openEvidence());
  await page.locator('[data-a=hint]').first().click();
  await page.locator('#layer [data-a=guideWhere]').click();
  await page.waitForTimeout(500);
  assert.match(await text(), fr ? /As-tu regardé dans Mail sur le téléphone de travail de Seokjin/ : /Have you checked Mail on Seokjin’s work phone\?/);
  assert.doesNotMatch(await text(), /CSH-2025-0215/, 'first level must not name the item');
  await page.locator('#layer [data-a=guideExact]').click();
  await page.waitForTimeout(500);
  assert.match(await text(), /Solution/);
  assert.match(await text(), /CSH-2025-0215/);
  assert.match(await text(), fr ? /lis-le jusqu’au bout/ : /read it all the way through/);
  await page.locator('#layer [data-a=hintItem]').click();
  await page.waitForFunction(() => NS.ui.route()?.id === 'd_file2025');

  // The timed offer: simulate ten active minutes without progress (ticks of 1 s, threshold 3 s).
  await page.evaluate(() => { NS.ui.closeLayer(); window.NS_STUCK_OFFER_SECS = 3; window.NS_STUCK_TICK_SECS = 1; NS.S.flags = Object.fromEntries(Object.entries(NS.S.flags).filter(([k]) => k !== 'view:d_file2025')); NS.S.stall = null; });
  await page.waitForTimeout(400);
  const tick = n => page.evaluate(n => { for (let i = 0; i < n; i++) { window.dispatchEvent(new PointerEvent('pointerdown')); NS.stallTick(); } }, n);
  await tick(2);
  assert.equal(await page.locator('#layer .dlg').count(), 0, 'no offer before the threshold');
  await tick(1);
  const dlg = page.locator('#layer .dlg');
  await dlg.waitFor();
  assert.match(await dlg.innerText(), fr ? /Un coup de main/ : /Need a hand/);
  await dlg.locator('button', { hasText: fr ? 'Pas maintenant' : 'Not now' }).click();
  await page.waitForTimeout(400);
  await tick(5);
  assert.equal(await page.locator('#layer .dlg').count(), 0, '"Not now" doubles the wait');
  await tick(1);
  await dlg.waitFor();
  await dlg.locator('button', { hasText: fr ? 'Voir la solution' : 'Show the solution' }).click();
  await sheet.waitFor();
  assert.match(await text(), /Solution[\s\S]*CSH-2025-0215/);
  // The offer can be turned off.
  await page.evaluate(() => { NS.ui.closeLayer(); NS.S.settings.noStuckOffer = true; NS.S.stall = null; });
  await page.waitForTimeout(400);
  await tick(20);
  assert.equal(await page.locator('#layer .dlg').count(), 0, 'offer disabled in settings');
  console.log('PASS ' + engine.name() + ' ' + language + ' Stuck? guide (where → solution) and timed solution offer');
}
(async () => {
  const browser = await engine.launch();
  try {
    for (const language of ['en', 'fr']) await route(browser, { language, ending: 'canon', explore: false, stop: 'after:r_inst' }, page => check(page, language));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
