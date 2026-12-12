/* Regression for the reported ~70% stall (audit, 12 Dec). A fresh public reader reaches
   "Something doesn't add up", opens Seokjin's personal phone and reviews Taehyung's
   statement, but has not played Sehyun's voicemail. No required lead is open yet.
   "Stuck?" must point at the voicemail (not "Nothing is blocking you"), the button must open
   it, and reading the whole transcript must open "Who was Hyung?". EN and FR.
   Run after scripts/check.sh against _site/ (BASE_URL, PLAYWRIGHT optional). */
'use strict';
const assert = require('node:assert/strict');
const { route, engine } = require('./full-investigation.spec.js');

async function check(page, state, language) {
  assert.equal(state.stopped, true);
  assert.deepEqual(state.pointer && state.pointer.key, 'audio:a_sj_vm_s', 'pointer ' + JSON.stringify(state.pointer));
  assert.ok(!state.open.includes('r_family'), 'lead should still be hidden');
  await page.evaluate(() => { document.querySelectorAll('.banner').forEach(b => b.remove()); NS.ui.openEvidence(); });
  await page.waitForTimeout(400);
  await page.locator('[data-a=hint]').first().click();
  const sheet = page.locator('#layer .sheet');
  await sheet.waitFor();
  const text = (await sheet.innerText()).replace(/\s+/g, ' ');
  assert.ok(!/Nothing is blocking|Rien ne te bloque/.test(text), 'still says nothing is blocking: ' + text);
  assert.ok(language === 'fr' ? /Il reste un enregistrement/.test(text) : /One recording still needs review/.test(text), text);
  await page.locator('#layer [data-a=hintItem]').click();
  await page.waitForFunction(() => NS.S.active === 'seokjin' && NS.ui.route()?.id === 'a_sj_vm_s');
  // Read the whole transcript, as a player can instead of waiting for playback.
  await page.evaluate(async () => {
    const root = document.querySelector('[data-aid="a_sj_vm_s"]');
    const tx = root.querySelector('.tx'); if (tx.hidden) root.querySelector('[data-a=pTx]').click();
    for (const line of tx.querySelectorAll('[data-i]')) { line.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 60)); }
  });
  await page.waitForFunction(() => NS.has('heard:a_sj_vm_s'));
  assert.ok(await page.evaluate(() => NS.requestsVisible().some(r => r.id === 'r_family')), 'r_family did not open');
  console.log('PASS ' + engine.name() + ' ' + language + ' 70% stall now points at the unplayed voicemail and opens r_family');
}

(async () => {
  const browser = await engine.launch(engine.name() === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    for (const language of ['en', 'fr']) {
      await route(browser, { language, ending: 'canon', explore: false, stop: 'after_contra' }, (page, state) => check(page, state, language));
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
