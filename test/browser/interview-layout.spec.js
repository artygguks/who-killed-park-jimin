'use strict';
/* A reader must be able to SEE the replies. Other specs click by selector, which also works off screen. */
const assert = require('node:assert/strict'), { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
(async () => {
  const b = await engine.launch(); let n = 0;
  try {
    for (const [width, height] of [[390, 844], [375, 667], [320, 568], [1280, 900]]) for (const lang of ['en', 'fr', 'es']) {
      const p = await b.newPage({ viewport: { width, height } });
      await p.goto(process.env.BASE_URL || 'http://127.0.0.1:8765/'); await p.waitForFunction(() => window.NS?.S && document.querySelector('.homezone'));
      const bad = await p.evaluate(async lang => {
        const N = window.NS, s = N.freshState(), out = []; s.started = s.warned = s.introDone = s.settings.tutorialSeen = s.flags.introDone = true; s.settings.mute = true;
        for (const e of N.list('events')) s.fired[e.id] = true; N.S = s; s.phase = 6;
        for (const d of N.list('devices')) { s.flags['dev:' + d.id] = true; Object.assign(N.D(d.id), { auth: true, unlocked: true, app: null, lockSeen: true }); }
        document.querySelectorAll('.language-panel,.intro,.brief').forEach(e => e.remove()); N.setLanguage(lang); s.active = N.mainDev(); N.ui.renderAll();
        for (const iv of N.list('interviews')) {
          [].concat(iv.req).forEach(f => N.flag(f.split('|').pop()));
          for (const [i, step] of iv.steps.entries()) if (step.type === 'press') for (const round of [-1, 0, 1]) {
            s.iv[iv.id] = { s: i, asked: {}, log: [].concat(iv.intro, step.claim), tries: 0, help: 0, pressed: {}, broke: {}, skipped: {}, addenda: {}, done: false, stance: { trust: 0, strain: 0 },
              confrontation: round < 0 ? null : { id: step.id, round, used: [], evidence: step.accept[0] } };
            N.ui.openEvidence({ v: 'interview', id: iv.id }); await new Promise(r => setTimeout(r, 30));
            const views = [...document.querySelectorAll('.iv-choices')].filter(x => x.offsetParent), box = views.pop()?.getBoundingClientRect(), first = views.length || box ? [...document.querySelectorAll('.iv-choices')].filter(x => x.offsetParent).pop().querySelector('button')?.getBoundingClientRect() : null;
            const heading = [...document.querySelectorAll('.iv-choices')].filter(x => x.offsetParent).pop()?.querySelector('.chiphead')?.getBoundingClientRect().height || 0;
            if (!first || first.bottom > box.bottom + 1 || first.top < box.top - 1 || heading > 40) out.push([iv.id, step.id, round, first && Math.round(first.top), box && Math.round(box.bottom), heading]);
          }
        }
        return out;
      }, lang);
      assert.deepEqual(bad, [], width + 'x' + height + ' ' + lang + ': the first reply is off screen'); n++; await p.close();
    }
    console.log('PASS interview layout: replies visible in ' + n + ' size and language combinations');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
