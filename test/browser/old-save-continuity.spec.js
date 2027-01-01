/* Old-save continuity (audit, 12 Dec). A reader who started on an earlier public build
   (OLD_URL, served separately) plays to a mid-game checkpoint; their browser save is then
   opened by the current build (BASE_URL), which must finish the investigation from there.
   Different ports are different origins, so the save is carried over exactly as stored.
   Usage: OLD_URL=http://127.0.0.1:8771/ STOP=after:r_social node test/browser/old-save-continuity.spec.js */
'use strict';
const assert = require('node:assert/strict');
const { engine, investigate } = require('./full-investigation.spec.js');
// The old build must be driven by the route of its own time: OLD_SPEC points to that build's full-investigation.spec.js.
const oldInvestigate = process.env.OLD_SPEC ? require(require('node:path').resolve(process.env.OLD_SPEC)).investigate : investigate;
const OLD = process.env.OLD_URL, NEW = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const STOP = process.env.STOP || 'after:r_social', ENDING = process.env.ENDING || 'canon', LANG = process.env.LANG_CODE || 'en';

async function boot(page, fresh) {
  if (fresh) {
    await page.locator('[data-lang=' + LANG + ']').click();
    await page.locator('[data-i=start]').click();
    await page.locator('[data-guide=menu]').click();
    await page.locator('.ctx button').first().click();
    await page.locator('[data-guide=next]').click(); await page.locator('[data-guide=done]').click();
    await page.locator('.brief .go.on').click();
  } else {
    await page.locator('[data-i=continue]').click();
    await page.waitForTimeout(800);
  }
}
(async () => {
  assert.ok(OLD, 'OLD_URL required');
  const browser = await engine.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const old = await ctx.newPage();
    const oldErrors = []; old.on('pageerror', e => oldErrors.push(String(e)));
    await old.addInitScript(() => { window.NS_FAST = .002; });
    await old.goto(OLD); await boot(old, true);
    // OLD_EXPLORE=1 drives the old build through its optional leads too (its r_jae_night, and the witness phones before r_contra).
    const mid = await old.evaluate(oldInvestigate, { language: LANG, ending: ENDING, explore: !!process.env.OLD_EXPLORE, stop: STOP })
      // A stop inside a second-round lead ends the old route with "lead not concluded": that is the state wanted here.
      .catch(async e => { if (!/lead not concluded/.test(e.message)) throw e; return { stopped: STOP, leads: await old.evaluate(() => Object.keys(NS.S.reqDone)) }; });
    assert.equal(mid.stopped, STOP, 'old build did not reach ' + STOP + ': ' + JSON.stringify(mid));
    await old.evaluate(() => NS.save(true));
    const storage = await old.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
    console.log('old build reached', STOP, 'leads', mid.leads.join(','), 'errors', oldErrors.length);

    const ctx2 = await browser.newContext({ viewport: { width: 375, height: 667 } });
    await ctx2.addInitScript(data => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(JSON.parse(data))) localStorage.setItem(k, v);
      window.NS_FAST = .002;
    }, storage);
    const page = await ctx2.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.goto(NEW); await boot(page, false);
    const before = await page.evaluate(() => ({ leads: Object.keys(NS.S.reqDone), lang: NS.language(), v: NS.S.v, rev: NS.S.sequenceRevision,
      namjoon: (NS.S.threads.namjoon || []).map(m => m.id), open: ['photo', 'yoongi', 'tae', 'hoseok', 'jae', 'mingyu'].filter(l => NS.has('lead_' + l + '_open') && !NS.has('lead_' + l + '_reported')),
      phones: ['taehyung', 'hoseok', 'jaehyun', 'mingyu'].filter(d => NS.has('dev:' + d) || NS.S.pending.some(p => p.a.device === d)) }));
    // Reports filed on the old build stay filed; a report the new build now counts as automatic (r_hoseok, the second round) may be added.
    assert.ok(mid.leads.every(id => before.leads.includes(id)), 'progress lost on upgrade');
    assert.equal(new Set(before.namjoon).size, before.namjoon.length, 'duplicated Namjoon messages after the upgrade');
    assert.ok(before.open.length <= 1, 'more than one lead active after the upgrade: ' + before.open);
    console.log('upgraded save: revision', before.rev, 'reports', before.leads.join(','), 'active lead', before.open.join(',') || 'none', 'phones', before.phones.join(','));
    const end = await page.evaluate(investigate, { language: LANG, ending: ENDING, explore: false });
    assert.equal(end.ending, ENDING); assert.deepEqual(errors, []);
    console.log('PASS old save (' + OLD + ', ' + STOP + ') finished on the current build:', JSON.stringify(end));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
