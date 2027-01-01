'use strict';
/* Interactive conversations on a real page: ignored questions are withdrawn, a confrontation survives a reload and a
   language switch, Namjoon's lines are an officer's, and wording from an older save keeps its translation. */
const assert = require('node:assert/strict'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = process.env.BASE_URL || 'http://127.0.0.1:8765/';
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }), errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto(URL); await p.locator('[data-lang=en]').click(); await p.waitForTimeout(400);
    const withdrawn = await p.evaluate(() => {
      const N = window.NS, open = () => N.dialoguesFor('namjoon').map(d => d.id), r = {};
      N.S.pending = []; N.S.replyDrafts = {};
      N.flag('ask_start'); r.start = open();
      N.flag('req:r_last'); N.flag('ask_leads'); r.leads = open();
      N.flag('ask_sehyun'); r.sehyun = open().includes('dl_sehyun'); N.flag('req:r_inst'); r.sehyunLater = open().includes('dl_sehyun');
      N.checkEvents(); N.ivReadNow; for (const x of N.S.pending) if (x.a.flag) [].concat(x.a.flag).forEach(f => N.flag(f));
      r.silence = N.has('nj_doubt2'); return r;
    });
    assert(withdrawn.start.includes('dl_start')); assert(!withdrawn.leads.includes('dl_start') && withdrawn.leads.includes('dl_leads'));
    assert(withdrawn.sehyun && !withdrawn.sehyunLater && withdrawn.silence);
    const setup = () => p.evaluate(() => {
      const N = window.NS, iv = N.rec('interviews', 'iv_jaehyun'); N.S.introDone = true; N.S.phase = 2; N.flag('introDone');
      [].concat(iv.req).forEach(f => N.flag(f.split('|').pop())); N.S.pending = [];
      N.S.iv = { iv_jaehyun: { s: 1, asked: { '0:0': 1 }, log: [{ w: 'jaehyun', x: 'Are we done? My dad has a meeting.' }, { w: 'jaehyun', x: 'Can we go? My dad has a meeting.' },
        { w: 'namjoon', x: iv.steps[0].qs[0].a[2].x }], tries: 0, help: 0, pressed: {}, broke: {}, skipped: {}, addenda: {}, done: false, stance: { trust: 0, strain: 1 },
        confrontation: { id: 'posted', round: 1, used: [2], evidence: 'm:c_center:post' } } };
      N.save();
    });
    const look = () => p.evaluate(() => {
      const N = window.NS, d = document.createElement('div'); d.innerHTML = N.apps.evidence.render({ v: 'interview', id: 'iv_jaehyun' }, {}); N.ui.translate && N.ui.translate(d);
      return { lines: [...d.querySelectorAll('.iv-line')].map(x => x.className + ' | ' + x.textContent), replies: [...d.querySelectorAll('[data-a=ivApproach]')].map(x => x.dataset.i).join() };
    });
    await setup(); const en = await look(); assert.equal(en.replies, '0,1'); assert(/iv-officer \| KIM NAMJOON/.test(en.lines[2]), en.lines[2]);
    await p.reload(); await p.waitForTimeout(600); const again = await look(); assert.deepEqual(again, en, 'a reload changes nothing');
    for (const [lang, old] of [['fr', /On peut y aller \? Mon père a une réunion/], ['es', /¿Nos podemos ir\? Mi padre tiene una reunión/]]) {
      await p.evaluate(l => window.NS.setLanguage(l), lang); const t = await look();
      assert.equal(t.replies, '0,1'); assert(old.test(t.lines[1]), lang + ': ' + t.lines[1]); assert(!/Staff follow it/.test(t.lines[2]));
    }
    assert.deepEqual(errors, []); console.log('PASS dialogue state: withdrawn questions, reload, languages, older wording, officers');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
