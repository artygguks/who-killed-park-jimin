'use strict';
/* Finish the investigation, then open every app and press every control on every phone in French and Spanish.
   Reports English left on screen, broken pictures, script errors and raw template output.
   LANGS=es,fr ENDING=canon|alt  OUT=/path/report.json */
const fs = require('node:fs');
const { route, engine } = require('./full-investigation.spec.js');
async function crawl(page) {
  page.setDefaultTimeout(0);
  return page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), ui = NS.ui, lang = NS.language();
    const english = new Map();
    const pack = window.NS_LANGUAGE_PACK, same = s => s.replace(/\s+/g, ' ').trim();
    for (const e of NS.catalog.entries().values()) { const v = e[lang] || e.en; if (same(v) !== same(e.en)) for (const part of e.en.split('\n')) if (same(part).length > 3) english.set(same(part), e.key); }
    for (const k of Object.keys(pack.ui.es)) { const v = NS.tr(k); if (same(v) !== same(k)) english.set(same(k), 'ui/' + k); }
    // A phrase that is also a legitimate translation somewhere (names, loan words) is not English left behind.
    for (const e of NS.catalog.entries().values()) for (const part of String(e[lang] || '').split('\n')) english.delete(same(part));
    for (const k of Object.keys(pack.ui.es)) english.delete(same(NS.tr(k)));
    const words = /\b(the|and|you|your|with|this|from|is|not|has|was|were|what|when|there|have|of)\b/i, out = {}, seen = new Set(), raw = /\[object Object\]|undefined|\bNaN\b|\uFFFD|@@/;
    const note = (kind, text, where) => { const k = kind + '|' + text; if (!out[k]) out[k] = { kind, text: text.slice(0, 220), where, n: 0 }; out[k].n++; };
    const look = where => {
      const os = document.querySelector('#os') || document.body, w = document.createTreeWalker(os, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const n = w.currentNode, p = n.parentElement; if (!p || p.closest('script,style,#studio,[lang="en"],.arc-work,.arc')) continue;
        const t = same(n.data); if (t.length < 3) continue;
        if (!known.has(t) && /\p{L}{3}/u.test(t) && !loose[t]) loose[t] = where;
        if (raw.test(t)) note('raw', t, where);
        if (english.has(t)) note('english', t, where + ' ' + english.get(t)); else if (words.test(t) && !/^[“«"]/.test(t) && (t.match(new RegExp(words, 'gi')) || []).length > 1) note('maybe', t, where);
      }
      for (const el of os.querySelectorAll('[aria-label],[placeholder],[title],img[alt]')) for (const a of ['aria-label', 'placeholder', 'title', 'alt']) { const t = same(el.getAttribute(a) || ''); if (t && !known.has(t) && /\p{L}{3}/u.test(t) && !loose[t]) loose[t] = a + ' ' + where; if (t && english.has(t)) note('english-' + a, t, where + ' ' + english.get(t)); if (raw.test(t)) note('raw-' + a, t, where); }
      for (const im of os.querySelectorAll('img')) if (im.complete && !im.naturalWidth && im.getAttribute('src')) note('broken', im.getAttribute('src').slice(0, 120), where);
    };
    const skip = /^(back|home|restart|import|export|lang|setLang|erase|studio|call|dial|play|seek|speed|audio|wipe|reset|new|signout|extern)/i;
    // The report also lists every visible string that no reviewed field accounts for.
    const known = new Set(), loose = {}; for (const e of NS.catalog.entries().values()) for (const part of String(e[lang] || e.en).split('\n')) known.add(same(part)); for (const k of Object.keys(pack.ui.es)) known.add(same(NS.tr(k)));
    let screens = 0;
    for (const dv of Object.values(NS.ST.devices).filter(d => NS.devAuthorized(d.id))) {
      await new Promise(r => { ui.switchDevice(dv.id, r); setTimeout(r, 900); }); NS.D().unlocked = true; ui.renderAll(); await wait(60); look(dv.id + '/home');
      const apps = [...new Set([...(dv.apps || []), ...(dv.id === NS.mainDev() ? ['evidence'] : [])])];
      for (const app of apps) {
        const queue = [{ v: 'root' }];
        while (queue.length && screens < 6000) {
          const r = queue.shift(), key = dv.id + app + JSON.stringify(r); if (seen.has(key)) continue; seen.add(key); screens++;
          const show = () => { ui.closeLayer(); ui.openApp(app, Object.assign({ reset: true }, r), true); };
          try { show(); } catch (e) { note('error', String(e), dv.id + '/' + app + ' ' + JSON.stringify(r)); continue; }
          await wait(8); const where = dv.id + '/' + app + ' ' + JSON.stringify(r); look(where);
          for (const el of document.querySelectorAll('[data-r]')) try { queue.push(JSON.parse(el.dataset.r)); } catch {}
          const total = document.querySelectorAll('.appwin [data-a]').length, pressed = new Set();
          for (let i = 0; i < Math.min(total, 400); i++) {
            const el = document.querySelectorAll('.appwin [data-a]')[i]; if (!el || skip.test(el.dataset.a)) continue;
            const sig = el.dataset.a + '|' + (el.dataset.id || el.dataset.t || el.dataset.k || el.dataset.q || ''); if (pressed.has(sig) || seen.has(dv.id + app + sig)) continue; pressed.add(sig); seen.add(dv.id + app + sig);
            try { el.click(); } catch (e) { note('error', String(e), where + ' press ' + sig); }
            await wait(4); look(where + ' > ' + sig);
            if (NS.S.active !== dv.id) { await wait(700); await new Promise(r2 => { ui.switchDevice(dv.id, r2); setTimeout(r2, 900); }); }
            const now = ui.route(); if (now && NS.D().app === app) queue.push(JSON.parse(JSON.stringify(now)));
            document.querySelectorAll('.toast,.banner').forEach(t => t.remove()); show(); await wait(2);
          }
        }
      }
    }
    return { screens, found: Object.values(out), loose };
  });
}
(async () => {
  const browser = await engine.launch(), report = {};
  try {
    for (const language of (process.env.LANGS || 'es,fr').split(',')) for (const ending of (process.env.ENDING || 'canon').split(','))
      await route(browser, { language, ending, explore: true }, async page => { const errors = []; page.on('pageerror', e => errors.push(String(e))); const r = await crawl(page); r.errors = [...new Set(errors)]; report[language + '/' + ending] = r; console.log(language, ending, 'screens', r.screens, 'notes', r.found.length, 'script errors', r.errors.length); });
  } finally { await browser.close(); }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(report, null, 1));
  const bad = Object.entries(report).flatMap(([k, r]) => [...r.found.filter(f => f.kind !== 'maybe').map(f => k + ' ' + f.kind + ': ' + f.text + '  @' + f.where), ...r.errors.map(e => k + ' script: ' + e)]);
  if (bad.length) { console.error(bad.slice(0, 80).join('\n')); process.exitCode = 1; } else console.log('PASS no English, broken picture or script error left on any screen');
})().catch(e => { console.error(e); process.exitCode = 1; });
