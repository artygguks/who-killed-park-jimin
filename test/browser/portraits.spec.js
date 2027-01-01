'use strict';
/* Official portraits on case-file screens; pictures inside the phones stay the phone owner's own. */
const assert = require('node:assert/strict'), { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium, shots = process.env.SHOTS;
const OFFICIAL = ['jimin', 'hoseok', 'taehyung', 'yoongi', 'seokjin', 'namjoon', 'jungkook', 'mingyu', 'sehyun', 'jaehyun', 'kang'];
(async () => {
  const b = await engine.launch();
  try {
    for (const lang of ['en', 'fr', 'es']) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      await p.goto(process.env.BASE_URL || 'http://127.0.0.1:8765/'); await p.waitForFunction(() => window.NS?.S && document.querySelector('.homezone'));
      await p.evaluate(lang => {
        const N = window.NS, s = N.freshState(); s.started = s.warned = s.introDone = s.settings.tutorialSeen = s.flags.introDone = true; s.settings.mute = true;
        for (const e of N.list('events')) s.fired[e.id] = true; N.S = s; s.phase = 6;
        for (const d of N.list('devices')) { s.flags['dev:' + d.id] = true; Object.assign(N.D(d.id), { auth: true, unlocked: true, app: null, lockSeen: true }); }
        document.querySelectorAll('.language-panel,.intro,.brief').forEach(e => e.remove()); N.setLanguage(lang); s.active = N.mainDev();
        for (const c of N.list('characters')) { s.poiAdded[c.id] = 1; if (c.known) [].concat(c.known).forEach(k => N.flag(k.split('|').pop())); }
        for (let i = 1; i <= 6; i++) N.flag('phase:' + i);
        for (const iv of N.list('interviews')) [].concat(iv.req).forEach(f => N.flag(f.split('|').pop()));
        N.ui.renderAll();
      }, lang);
      const check = async (name, open, expected) => {
        await p.evaluate(open); await p.waitForTimeout(450);
        const seen = await p.evaluate(() => [...document.querySelectorAll('#os [data-portrait]')].filter(x => x.offsetParent).map(x => {
          const i = x.querySelector('img'), c = NS.rec('characters', x.dataset.portrait); return [x.dataset.portrait, i.complete && i.naturalWidth > 0, i.getAttribute('src') === NS.safeUrl(c.portrait)];
        }));
        assert.deepEqual(seen.filter(x => !x[1] || !x[2]), [], lang + ' ' + name);
        for (const who of expected) assert.ok(seen.some(x => x[0] === who), lang + ' ' + name + ' shows ' + who + ', saw ' + seen.map(x => x[0]));
        if (shots) await p.screenshot({ path: shots + '/' + lang + '-' + name + '.png' });
      };
      assert.deepEqual(await p.evaluate(list => list.filter(k => !/^media\/portrait-/.test(NS.rec('characters', k).portrait)), OFFICIAL), []);
      await check('board', () => NS.ui.openEvidence({ v: 'board' }), ['jimin', 'hoseok', 'taehyung']);
      for (const who of OFFICIAL) await check('dossier-' + who, 'NS.ui.openEvidence({v:"person",id:"' + who + '"})', [who]);
      if (lang !== 'en') assert.ok(!/Graduated|Theories/.test(await p.evaluate(() => { const v = [...document.querySelectorAll('#os .scroll.evi')].pop(); return v.innerText + [...document.querySelectorAll('#poiNote')].map(x => x.placeholder); })), lang + ': English left in a dossier');
      await check('devices', () => NS.ui.openEvidence({ v: 'devices' }), ['jimin', 'hoseok', 'taehyung']);
      const ivs = await p.evaluate(() => NS.list('interviews').map(i => [i.id, i.who]));
      for (const [id, who] of ivs) await check('interview-' + id, 'NS.ui.openEvidence({v:"interview",id:"' + id + '"})', OFFICIAL.includes(who) ? [who] : []);
      await check('switcher', () => NS.ui.openSwitcher(), ['jimin', 'hoseok', 'taehyung']);
      // Inside a phone: never the official portrait.
      const leaks = await p.evaluate(() => {
        const out = [], official = new Set(NS.list('characters').map(c => c.portrait).filter(Boolean).map(NS.safeUrl));
        for (const d of NS.list('devices')) { NS.S.active = d.id; for (const c of NS.list('characters')) { const m = /src="([^"]+)/.exec(NS.h.av(c.id, 40)); if (m && official.has(m[1].replace(/&amp;/g, '&'))) out.push(d.id + '/' + c.id); } }
        for (const t of ['contacts', 'profiles', 'convs', 'posts', 'photos']) for (const r of NS.list(t)) if (/media\/portrait-/.test(JSON.stringify(r))) out.push(t + '/' + r.id);
        return out;
      });
      assert.deepEqual(leaks, [], lang + ': official portrait used inside a phone');
      await p.close();
    }
    console.log('PASS portraits: board, dossiers, devices, interviews and phone selection in EN, FR and ES; phone pictures unchanged');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
