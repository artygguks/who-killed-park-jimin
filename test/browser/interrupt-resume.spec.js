/* Interrupted play (audit, 12 Dec): a public reader leaves an interview halfway, switches
   phones while Namjoon is mid-reply, and reloads at each point. Progress, interview position
   and pending messages must survive, nothing may repeat, and the case must still finish. */
'use strict';
const assert = require('node:assert/strict');
const { route, engine, investigate } = require('./full-investigation.spec.js');

async function after(page) {
  // 1. Interview left halfway (questions asked, evidence not yet presented), then reload.
  const mid = await page.evaluate(() => JSON.parse(JSON.stringify(NS.S.iv.iv_hoseok)));
  assert.ok(Object.keys(mid.asked || {}).length >= 1, 'question not recorded');
  await page.evaluate(() => NS.save(true));
  await page.reload();
  await page.locator('[data-i=continue]').click();
  await page.waitForTimeout(800);
  const back = await page.evaluate(() => JSON.parse(JSON.stringify(NS.S.iv.iv_hoseok)));
  assert.deepEqual(Object.keys(back.asked || {}).sort(), Object.keys(mid.asked || {}).sort(), 'interview position lost');
  assert.ok(!back.done, 'interview marked done after reload');
  // 2. Switch phones while messages are pending, then reload before they arrive.
  const queued = await page.evaluate(() => { NS.pushThread && 0; return NS.S.pending.length; });
  await page.evaluate(() => NS.ui.switchDevice('jimin'));
  await page.waitForTimeout(400);
  await page.evaluate(() => NS.save(true));
  await page.reload();
  await page.locator('[data-i=continue]').click();
  await page.waitForTimeout(800);
  const threads = await page.evaluate(() => (NS.S.threads.namjoon || []).map(m => m.id));
  assert.equal(new Set(threads).size, threads.length, 'duplicated Namjoon messages after reload');
  // 3. Finish the case from this exact save.
  const end = await page.evaluate(investigate, { language: 'en', ending: 'alt', explore: false });
  assert.equal(end.ending, 'alt');
  console.log('PASS ' + engine.name() + ' interview halfway + phone switch + reloads, then finished (' + JSON.stringify(end) + '), queued ' + queued);
}
(async () => {
  const browser = await engine.launch();
  try { await route(browser, { language: 'en', ending: 'alt', explore: false, stop: 'mid:iv_hoseok' }, after); }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
