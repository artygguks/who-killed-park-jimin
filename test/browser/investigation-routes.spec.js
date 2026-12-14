/* Reader routes for the one-active-lead investigation (14 Dec), run against the public build at BASE_URL.
   A Jungkook first (EN, desktop) · B Yoongi first (FR, phone) · C wandering, flagging and switching language (ES, phone)
   E closing the tab mid-reply and coming back · F every language on a phone: Jimin's post age and the first choice.
   Usage: node test/browser/investigation-routes.spec.js [A|B|C|E|F] [screenshot dir]; no route runs all five. */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const which = process.argv[2], out = process.argv[3] || require('node:os').tmpdir() + '/wkpj-routes';
if (!which) {
  for (const r of ['A', 'B', 'C', 'E', 'F']) {
    const run = require('node:child_process').spawnSync(process.execPath, [__filename, r, out], { stdio: 'inherit' });
    if (run.status) process.exit(run.status);
  }
  process.exit(0);
}
fs.mkdirSync(out, { recursive: true });
const helpers = fs.readFileSync(path.join(__dirname, 'investigation-helpers.js'), 'utf8');
const log = (...a) => console.log('[' + which + ']', ...a);

async function open(browser, { language = 'en', mobile = false, storage } = {}) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 900 }, storageState: storage });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => { window.NS_FAST = 0.02; });
  await page.addInitScript(helpers);
  await page.goto(BASE);
  return { ctx, page, errors };
}
async function begin(page, language) {
  await page.locator('[data-lang=' + language + ']').click();
  await page.locator('[data-i=start]').click();
  await page.locator('[data-guide=menu]').click();
  await page.locator('.ctx button').first().click();
  await page.locator('[data-guide=next]').click(); await page.locator('[data-guide=done]').click();
  await page.locator('.brief .go.on').click();
  await page.locator('.brief').waitFor({ state: 'detached' });
}
const shot = (page, name) => page.screenshot({ path: path.join(out, which + '-' + name + '.png') });
const ev = (page, fn, arg) => page.evaluate(fn, arg);

// Opening shared by every route: unlock Jimin's phone with the keypad, tell Namjoon, prove the library evening.
async function opening(page) {
  await ev(page, async () => { await QA.settle(); await QA.phone('jimin'); await QA.phone(QA.N().mainDev()); await QA.settle(o => o.canon); await QA.settle(o => o.canon); });
  const before = await ev(page, () => QA.snapshot());
  await ev(page, async () => { await QA.lead('r_last'); await QA.settle(); });
  const after = await ev(page, () => QA.snapshot());
  return { before, after };
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (which === 'A' || which === 'B') {
      const lang = which === 'A' ? 'en' : 'fr', first = which === 'A' ? 'photo' : 'yoongi';
      const { page, errors } = await open(browser, { language: lang, mobile: which === 'B' });
      await begin(page, lang);
      const { before, after } = await opening(page);
      log('before report', JSON.stringify(before, null, 1));
      log('after report', JSON.stringify(after, null, 1));
      assert.deepEqual(after.memos, [], 'no suspect recording before the choice');
      assert(!after.phones.includes('hoseok'), 'Hoseok backup not handed over by the library report');
      assert.equal(after.choices.length, 0);
      const choices = await ev(page, () => QA.namjoonChoices());
      log('first choice chips', choices); assert.equal(choices.length, 2);
      await shot(page, '1-first-choice');
      await ev(page, async lead => { await QA.settle(lead); await QA.settle(); }, first);
      const active = await ev(page, () => QA.snapshot());
      log('after choosing ' + first, JSON.stringify(active, null, 1));
      assert.deepEqual(active.memos, [first === 'photo' ? 'a_int_jk' : 'a_int_yoongi']);
      assert(!active.phones.includes('hoseok') && !active.phones.includes('taehyung'));
      // Flag a Hoseok clue while this lead is active: saved and orange, nothing opens, Namjoon says nothing.
      const flagged = await ev(page, async () => {
        const N = QA.N(), before = (N.S.threads.namjoon || []).length;
        await QA.collect('m:c_jh:mot_h4'); await QA.collect('m:c_jh:here');
        await QA.wait(1500); N.tick();
        return { saved: N.isSaved('m:c_jh:mot_h4'), status: N.evidenceStatus('m:c_jh:mot_h4'), statusHere: N.evidenceStatus('m:c_jh:here'), newMessages: (N.S.threads.namjoon || []).length - before,
          pending: N.S.pending.length, hoseokPhone: N.devAuthorized('hoseok'), hoseokLead: N.requestsVisible().some(r => r.id === 'r_hoseok'), hoseokMemo: N.visible(N.rec('audio', 'a_int_hoseok'), 'seokjin_work') };
      });
      log('flagged Hoseok clue', JSON.stringify(flagged));
      assert(flagged.saved && flagged.status === 'orange' && flagged.newMessages === 0 && !flagged.pending && !flagged.hoseokPhone && !flagged.hoseokLead && !flagged.hoseokMemo);
      await ev(page, () => { QA.N().ui.openEvidence({ v: 'saved' }); });
      await QA_wait(page, 300); await shot(page, '2-flagged-orange');
      // Work the active lead to its report.
      if (first === 'photo') await ev(page, async () => { await QA.recording('a_int_jk'); await QA.lead('r_photo'); await QA.settle(); });
      else await ev(page, async () => { await QA.recording('a_int_yoongi'); await QA.lead('r_yoongi'); await QA.settle(); });
      const next = await ev(page, () => QA.snapshot());
      log('after first report', JSON.stringify(next, null, 1));
      const chips = await ev(page, () => QA.namjoonChoices());
      log('next-lead chips', chips);
      await shot(page, '3-next-choice');
      assert(!next.phones.includes('hoseok') && !next.phones.includes('taehyung'), 'no phone handed over before its lead is chosen');
      assert.equal(chips.length, first === 'photo' ? 3 : 2);
      if (first === 'photo') assert(next.memos.includes('a_int_jaehyun') && !next.followUps.includes('iv_jaehyun'), 'Jaehyun’s recording follows the proven photo; his follow-up waits until it is reviewed');
      // Same transition after a reload: no repeated message, same choice on screen.
      const count = next.threadLength;
      await page.reload(); await page.waitForFunction(() => window.NS && NS.S && NS.S.introDone);
      const again = await ev(page, async () => { await QA.settle(); return QA.snapshot(); });
      assert.equal(again.threadLength, count, 'reload does not resend Namjoon’s messages');
      assert.deepEqual(await ev(page, () => QA.namjoonChoices()), chips);
      log('reload kept', again.threadLength, 'messages and the same choice');
      assert.deepEqual(errors, []);
      log('PASS');
    }
    if (which === 'C') {
      // Non-linear Spanish reader on a phone: wander, flag everything suspicious, try to reach ahead.
      const { page, errors } = await open(browser, { language: 'es', mobile: true });
      await begin(page, 'es');
      await ev(page, async () => { await QA.settle(); await QA.phone('jimin'); });
      const early = await ev(page, async () => {
        const N = QA.N();
        for (const k of ['m:c_yoongi:favors', 'm:c_center:post', 'm:c_center:cap', 'm:c_jt:saw', 'm:c_jh:mot_h4', 'm:c_center:bitmuch', 'posts:po_j_lib']) await QA.collect(k);
        N.searched('choi sehyun');
        const statuses = Object.fromEntries(['m:c_yoongi:favors', 'm:c_jt:saw', 'm:c_jh:mot_h4'].map(k => [k, N.evidenceStatus(k)]));
        N.openItem('audio:a_int_hoseok'); await QA.wait(200);
        const opened = !!document.querySelector('[data-aid="a_int_hoseok"]');
        return { statuses, progress: N.storyProgress(), points: N.storyPoints(), leads: N.requestsVisible().map(r => r.id), phones: N.devList().map(d => d.id), hoseokOpened: opened,
          board: N.list('board', b => b.type === 'pin' && N.okReal(b.req)).map(b => b.id), namjoon: (N.S.threads.namjoon || []).length };
      });
      log('wandering before any report', JSON.stringify(early));
      assert(early.progress <= 2 && !early.hoseokOpened && early.leads.length === 0 && early.phones.length === 2);
      await ev(page, async () => { await QA.phone(QA.N().mainDev()); await QA.settle(o => o.canon); await QA.settle(o => o.canon); });
      const reported = await ev(page, async () => { await QA.lead('r_last'); await QA.settle(); return QA.snapshot(); });
      log('after report (es)', JSON.stringify(reported, null, 1));
      // Switch language at the decision, then back.
      await ev(page, () => { QA.N().setLanguage ? QA.N().setLanguage('fr') : QA.N().S.settings.language = 'fr'; QA.N().ui.rerender(); });
      const fr = await ev(page, () => QA.namjoonChoices());
      await ev(page, () => { QA.N().setLanguage ? QA.N().setLanguage('es') : QA.N().S.settings.language = 'es'; QA.N().ui.rerender(); });
      const es = await ev(page, () => QA.namjoonChoices());
      log('choices fr', fr, 'es', es);
      await shot(page, '1-es-choice');
      await ev(page, async () => { await QA.settle('yoongi'); await QA.settle(); });
      const yo = await ev(page, () => QA.snapshot());
      log('Yoongi active (es)', JSON.stringify(yo, null, 1));
      assert.deepEqual(yo.memos, ['a_int_yoongi']);
      // The early bookmarks are still there and are recognised now that the lead is open.
      const recog = await ev(page, async () => { await QA.recording('a_int_yoongi'); const N = QA.N(); return { favors: N.evidenceStatus('m:c_yoongi:favors'), saw: N.evidenceStatus('m:c_jt:saw'), lead: N.requestsVisible().map(r => r.id) }; });
      log('early evidence recognised', JSON.stringify(recog));
      assert.equal(recog.favors, 'green'); assert.equal(recog.saw, 'orange');
      // Leave Yoongi's follow-up without pushing: nothing breaks, the follow-up stays available.
      const left = await ev(page, async () => {
        const N = QA.N(); await QA.collect('m:c_yoongi:n5'); await QA.phone(N.mainDev()); N.ui.openEvidence({ v: 'interview', id: 'iv_yoongi' }); await QA.wait(150);
        const reach = async sel => { for (let i = 0; i < 60 && !document.querySelector(sel); i++) { const r = document.querySelector('[data-a=ivReadNow]'); if (r) r.click(); await QA.wait(80); } return document.querySelector(sel); };
        const ask = await reach('.iv-actions [data-a="ivAsk"]'); const asks = [...document.querySelectorAll('.iv-actions [data-a="ivAsk"]')].map(b => b.textContent.trim());
        ask.click(); await QA.wait(80);
        (await reach('.iv-actions [data-a="ivNext"]')).click(); await QA.wait(80);
        (await reach('.iv-actions [data-a="ivSkip"]')).click(); await QA.wait(100);
        return { asks, done: N.has('iv:iv_yoongi'), stillListed: N.okReal(N.rec('interviews', 'iv_yoongi').req) };
      });
      log('left Yoongi follow-up', JSON.stringify(left));
      assert(!left.asks.some(q => /Hoseok/.test(q)), 'Seokjin cannot ask about Yoongi’s text to Hoseok before seeing it');
      await shot(page, '2-interview-left');
      assert.deepEqual(errors, []);
      log('PASS');
    }
    if (which === 'E') {
      // Save and resume: close the tab in the middle of Namjoon's reply, come back later in a new tab.
      const { ctx, page, errors } = await open(browser, { language: 'en' });
      await begin(page, 'en');
      await ev(page, async () => { await QA.settle(); await QA.phone('jimin'); await QA.phone(QA.N().mainDev()); await QA.settle(o => o.canon); await QA.settle(o => o.canon); await QA.lead('r_last'); });
      // Send the first reply, then leave while the rest is still queued.
      await ev(page, async () => { const N = QA.N(); for (let i = 0; i < 40 && !Object.keys(N.S.replyDrafts).length; i++) { await QA.wait(40); N.tick(); }
        window.NS_FAST = 1; // real pacing from here, so Namjoon is still mid-reply when the tab closes
        N.ui.openApp('messages', { reset: true, v: 'conv', id: N.liveConv('namjoon').id }); await QA.wait(80); document.querySelector('[data-a=choose]').click(); await QA.wait(1500); });
      const mid = await ev(page, () => ({ pending: QA.N().S.pending.length, thread: QA.N().S.threads.namjoon.map(m => m.x) }));
      log('left mid-conversation with', mid.pending, 'queued actions');
      await page.close();
      const page2 = await ctx.newPage(); const errors2 = []; page2.on('pageerror', e => errors2.push(String(e)));
      await page2.addInitScript(() => { window.NS_FAST = 0.02; }); await page2.addInitScript(helpers);
      await page2.goto(BASE); await page2.waitForFunction(() => window.NS && NS.S && NS.S.introDone);
      const resumed = await page2.evaluate(async () => { await QA.settle(); const N = QA.N(); const xs = N.S.threads.namjoon.map(m => m.x).filter(Boolean);
        return { dupes: xs.filter((x, i) => xs.indexOf(x) !== i), count: xs.length, choiceOpen: !!N.dialoguesFor('namjoon').length, saved: N.S.savedOrder.length, phones: N.devList().map(d => d.id), memos: N.list('audio', a => a.kind === 'interview' && N.visible(a, 'seokjin_work')).map(a => a.id) }; });
      log('resumed', JSON.stringify(resumed));
      assert.deepEqual(resumed.dupes, []); assert(resumed.choiceOpen && resumed.saved >= 1 && resumed.memos.length === 0 && !resumed.phones.includes('hoseok'));
      // Repeated bookmarking and a second reload do not add anything.
      const re = await page2.evaluate(async () => { const N = QA.N(); const n = N.S.threads.namjoon.length; N.unsaveItem('m:c_jh:here'); await QA.collect('m:c_jh:here'); N.unsaveItem('m:c_jh:here'); await QA.collect('m:c_jh:here'); await QA.wait(800); N.tick(); return { added: N.S.threads.namjoon.length - n, pending: N.S.pending.length }; });
      assert.deepEqual(re, { added: 0, pending: 0 });
      await page2.reload(); await page2.waitForFunction(() => window.NS && NS.S && NS.S.introDone);
      const third = await page2.evaluate(async () => { await QA.settle(); return QA.N().S.threads.namjoon.length; });
      assert.equal(third, resumed.count + 0 + (await page2.evaluate(() => QA.N().S.threads.namjoon.filter(m => !m.x).length)), 'second reload adds nothing');
      assert.deepEqual([...errors, ...errors2], []);
      log('PASS');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
async function QA_wait(page, ms) { await page.waitForTimeout(ms); }
// F: every language on a phone: Jimin's last post label, the language of Namjoon's lead choice and the Leads guidance.
if (which === 'F') (async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['en', 'fr', 'es']) {
      const { page, errors } = await open(browser, { language: lang, mobile: true });
      await begin(page, lang);
      const r = await ev(page, async () => {
        const N = QA.N(); await QA.settle(); await QA.phone('jimin');
        N.ui.openApp('glimpse', { reset: true, v: 'root' }); await QA.wait(300);
        N.openItem('posts:po_j_lib'); await QA.wait(400);
        const el = document.querySelector('article.post[data-lp="posts:po_j_lib"] .ptime, [data-lp="posts:po_j_lib"] time');
        const label = el ? el.textContent.trim() : null;
        await QA.phone(N.mainDev()); await QA.settle(o => o.canon); await QA.settle(o => o.canon); await QA.lead('r_last'); await QA.settle();
        const choices = await QA.namjoonChoices();
        N.ui.openEvidence({ v: 'requests' }); await QA.wait(150);
        return { label, choices, guidance: (document.querySelector('.evi .empty') || {}).textContent };
      });
      await shot(page, 'post-' + lang);
      console.log('[F]', lang, JSON.stringify(r));
      if (!r.label || /min|ago|hace|il y a/i.test(r.label) && /\b[1-9]\d?\s*(min|minute)/i.test(r.label)) throw Error('Jimin’s post still reads minutes old: ' + r.label);
      if (r.choices.length !== 2) throw Error('missing first choice in ' + lang);
      if (errors.length) throw Error(errors.join('\n'));
      await page.context().close();
    }
    console.log('[F] PASS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
