'use strict';
// The reader's device must never move the story. The same investigation is played on an ordinary device and on
// devices whose time jumps hours ahead while the game is open (an absence, midnight, days between sessions), in
// other time zones. Every live message, notification and filed statement must carry the same case time.
// Usage: node test/browser/fictional-clock.spec.js [file to write the dated conversation to]
const assert = require('node:assert/strict'), fs = require('node:fs');
const { engine, investigate } = require('./full-investigation.spec');
const RUNS = [
  { name: 'ordinary device', tz: 'Europe/Paris', start: null, jump: 0 },
  { name: 'five-hour absences', tz: 'America/Los_Angeles', start: '2027-01-01T18:14:00Z', jump: 5 },
  { name: 'across midnight, days apart', tz: 'Asia/Seoul', start: '2026-12-31T14:58:00Z', jump: 31 }
];
async function play(browser, run, opt) {
  const ctx = await browser.newContext({ timezoneId: run.tz, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(({ start, jump }) => {
    window.NS_FAST = .002;
    if (!start) return;
    // Real time keeps running for timers; the calendar leaps every second and a half.
    const Real = Date, began = Real.now(), origin = Real.parse(start);
    const now = () => { const ms = Real.now() - began; return origin + ms + Math.floor(ms / 1500) * jump * 3600e3; };
    window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } };
  }, run);
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8765/');
  await page.locator('[data-lang=' + opt.language + ']').click();
  await page.locator('[data-i=start]').click();
  await page.locator('[data-guide=menu]').click(); await page.locator('.ctx button').first().click();
  await page.locator('[data-guide=next]').click(); await page.locator('[data-guide=done]').click();
  await page.locator('.brief .go.on').click(); await page.locator('.brief').waitFor({ state: 'detached' });
  // Playwright's own waits and the helper's timeouts read Date; give them room when the calendar leaps.
  const source = investigate.toString().replace(/Date\.now\(\)/g, 'performance.now()');
  await page.evaluate(({ source, opt }) => (0, eval)('(' + source + ')')(opt), { source, opt });
  const seen = await page.evaluate(() => {
    const main = NS.mainDev(), conv = NS.liveConv('namjoon'); NS.S.active = main;
    return { clock: NS.caseNow(), device: new Date().toString(), filed: NS.S.ivFiledAt,
      chat: NS.msgsFor(conv, main).map(m => [m.t, m.f, (m.live ? NS.tr(m.x) : NS.field(m, 'x')) || m.doc || m.img || '']),
      notifs: NS.S.notifs.filter(n => !n.msg).map(n => [n.t, n.x]) };
  });
  assert.deepEqual(errors, []); await ctx.close();
  return seen;
}
(async () => {
  const browser = await engine.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  try {
    const opt = { language: process.env.LANGUAGE || 'en', ending: process.env.ENDING || 'canon', explore: false };
    const [base, ...others] = await Promise.all(RUNS.map(r => play(browser, r, opt)));
    for (let i = 1; i < base.chat.length; i++) assert(base.chat[i - 1][0] <= base.chat[i][0], 'conversation out of order at ' + base.chat[i]);
    const opening = base.chat.find(m => /school office|secr[ée]tariat|secretar[ií]a/.test(m[2]));
    assert(opening && opening[0] >= '2026-02-11T14:14' && opening[0] < '2026-02-11T15:00', 'the opening report stays in the afternoon: ' + opening);
    for (const t of Object.values(base.filed)) { const h = +t.slice(11, 13); assert(h >= 9 && h < 20, 'a formal interview was filed at ' + t); }
    if (process.argv[2]) fs.writeFileSync(process.argv[2], base.chat.map(m => m.join(' | ')).join('\n') + '\n\n' + JSON.stringify(base.filed, null, 1));
    others.forEach((o, i) => {
      const name = RUNS[i + 1].name, mins = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 60000;
      const rows = x => x.map(r => [r[r.length - 1], r[0]]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1);
      // Two short batches that fall due together may interleave, a matter of minutes. Nothing may drift further.
      for (const k of ['chat', 'notifs']) {
        const a = rows(o[k]), b = rows(base[k]); assert.equal(a.length, b.length, name + ': ' + k);
        // On 4 March several unsent replies can be waiting at once; the reader sends them in the order offered that day.
        a.forEach((r, j) => { assert.equal(r[0], b[j][0], name); const same = b[j][1] < '2026-03-04' ? mins(r[1], b[j][1]) <= 10 : r[1].slice(0, 10) === b[j][1].slice(0, 10);
          assert(same, name + ': ' + r + ' against ' + b[j][1]); });
      }
      for (const [id, t] of Object.entries(base.filed)) assert(mins(o.filed[id], t) <= 10, name + ': ' + id);
      for (let j = 1; j < o.chat.length; j++) assert(o.chat[j - 1][0] <= o.chat[j][0], name + ': out of order at ' + o.chat[j]);
      console.log('PASS', RUNS[i + 1].name, RUNS[i + 1].tz, '· device ended at', o.device, '· case clock', o.clock);
    });
    console.log('PASS', base.chat.length, 'messages in order; the case clock never followed the device');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
