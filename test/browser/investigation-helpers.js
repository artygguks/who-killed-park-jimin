/* In-page reader helpers for investigation-routes.spec.js. Adapted from full-investigation.spec.js:
   every step uses the app's own controls (keypad, chips, Evidence screens, bookmarks). */
window.QA = (() => {
  const N = () => window.NS, ui = () => window.NS.ui;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (test, desc, limit = 6000) => { const s = Date.now(); while (!test()) { if (Date.now() - s > limit) throw Error(desc); await wait(25); } };
  const $ = s => document.querySelector(s);
  const click = s => { const el = $(s); if (!el || el.disabled) throw Error('Unavailable control ' + s + ' on ' + N().S.active + ' ' + JSON.stringify(ui().route())); el.click(); };
  const work = () => N().mainDev();
  async function phone(id) {
    if (!N().devAuthorized(id)) return false;
    if (N().S.active !== id) await new Promise(r => ui().switchDevice(id, r));
    if (!N().D().unlocked) {
      ui().unlockAttempt();
      if (N().dev().passcode && !N().has('in:' + id)) for (const d of String(N().dev().passcode)) click('.pass.on [data-a=pk][data-k="' + d + '"]');
      await until(() => N().D().unlocked, 'could not unlock ' + id);
    }
    return true;
  }
  // Wait for Namjoon to finish; answer only with the reply the caller names (by lead or label text), or the single offered draft.
  async function settle(pick) {
    await phone(work());
    for (let i = 0; i < 200; i++) {
      await wait(40); N().tick();
      if (N().S.pending.length) continue;
      const drafts = Object.values(N().S.replyDrafts);
      if (drafts.length) { ui().openApp('messages', { reset: true, v: 'conv', id: N().liveConv('namjoon').id }); await wait(80); click('[data-a=choose]'); continue; }
      const item = N().dialoguesFor('namjoon')[0];
      if (!item || item.id === 'dl_final') return item ? item.id : null;
      if (!pick) return item.id;          // leave the decision on screen
      ui().openApp('messages', { reset: true, v: 'conv', id: N().liveConv('namjoon').id }); await wait(120);
      const idx = item.opts.findIndex(o => (!o.req || N().okReal(o.req)) && (typeof pick === 'function' ? pick(o, item) : o.lead === pick));
      if (idx < 0) throw Error('No reply for ' + item.id);
      click('[data-a=choose][data-d="' + item.id + '"][data-i="' + idx + '"]');
      pick = null;
    }
    throw Error('Conversation did not finish');
  }
  async function recording(id) {
    if (N().has('heard:' + id)) return true;
    const rec = N().rec('audio', id); if (!rec || !N().okReal(rec.req)) return false;
    const owner = rec.device === 'evidence' ? work() : rec.device;
    if (!await phone(owner) || !N().visible(rec, owner)) return false;
    N().openItem('audio:' + id);
    await until(() => $('[data-aid="' + id + '"]'), 'recording missing ' + id);
    const root = $('[data-aid="' + id + '"]'), tx = root.querySelector('.tx');
    if (tx.hidden) root.querySelector('[data-a=pTx]').click();
    for (const line of tx.querySelectorAll('[data-i]')) { line.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(d => requestAnimationFrame(() => requestAnimationFrame(d))); await wait(60); }
    await until(() => N().has('heard:' + id), 'incomplete transcript ' + id, 2500);
    return true;
  }
  function devicesFor(key) {
    const [t, id, m] = key.split(':');
    if (t === 't') return N().itemInfo(key) ? [work()] : [];
    if (t === 'm') { const c = N().rec('convs', id); return (c?.devices || []).filter(d => N().devAuthorized(d) && N().convsFor(d, c.app || 'messages').some(x => x.id === id) && (N().msgsFor(c, d).some(x => x.id === m) || c.msgs.some(r => r.id === m && r.draft && r.on === d && N().okReal(r.req) && N().timeOk(r.t, d)))); }
    const r = N().rec(t, id); if (!r || !N().okReal(r.req)) return [];
    if (t === 'posts') return N().devList().filter(d => d.apps.includes(r.app) && N().visible(r, d.id) && r.t <= N().socialNow(d.id)).map(d => d.id);
    if (r.device === 'evidence' || (!r.device && t === 'web')) return [work()];
    return [].concat(r.device || work()).filter(d => N().devAuthorized(d) && N().visible(r, d));
  }
  // Open the item where a reader would find it, then bookmark it with the same action as the long-press menu.
  async function collect(key, save = true) {
    if (save && N().isSaved(key)) return true;
    const [t, id] = key.split(':');
    if (t === 'audio' && !await recording(id)) return false;
    for (const dev of devicesFor(key)) {
      if (!await phone(dev)) continue;
      N().openItem(key); await wait(80);
      const el = $('[data-lp="' + key + '"]');
      if (!el && (t === 'm' || t === 't' || t === 'posts')) continue;
      if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
      await wait(500); // long enough for the reader's "seen" mark
      if (!save) return true;
      if (N().saveItem(key)) return true;
    }
    return false;
  }
  async function first(keys) { for (const k of keys) if (await collect(k)) return k; throw Error('No available exhibit among ' + keys.join(', ')); }
  async function lead(id) {
    if (N().S.reqDone[id]) return;
    const r = N().rec('requests', id);
    if (!N().okReal(r.req)) throw Error('Lead not open: ' + id);
    const picks = [];
    if (r.proofPairs) for (const k of r.proofPairs[1]) picks.push(await first([k]));
    else for (const g of r.groups) picks.push(await first(g.any));
    await phone(work()); ui().openEvidence({ v: 'request', id });
    click('[data-a=attach][data-id="' + id + '"]');
    for (const k of new Set(picks)) click('[data-a=toggleSel][data-k="' + k + '"]');
    click('#sendReq'); await until(() => N().has('req:' + id), 'lead rejected ' + id);
  }
  async function witness(id) {
    if (N().has('iv:' + id)) return;
    const iv = N().rec('interviews', id);
    if (!N().okReal(iv.req)) throw Error('Follow-up not open: ' + id);
    const picks = {};
    for (const step of iv.steps.filter(s => s.type === 'press')) picks[step.id] = await first(step.accept);
    await phone(work()); ui().openEvidence({ v: 'interview', id });
    const second=async()=>{const sel='.iv-actions [data-a="ivApproach"]';await until(()=>{document.querySelector('.iv-actions [data-a="ivReadNow"]')?.click();return document.querySelectorAll(sel).length>1;},'no replies '+id);return +document.querySelectorAll(sel)[1].dataset.i;};
    const action = async (a, i) => { const sel = '.iv-actions [data-a="' + a + '"]' + (i === undefined ? '' : '[data-i="' + i + '"]'); await until(() => $(sel), 'missing ' + id + ' ' + sel); click(sel); await wait(60); };
    const read = async () => { if (N().ivBusy(N().S.iv[id])) await action('ivReadNow'); };
    await read();
    const st = () => N().S.iv[id] || {};
    if (!(st().s > 0)) { const q = $('.iv-actions [data-a="ivAsk"]'); q.click(); await wait(60); await read(); await action('ivNext'); await read(); }
    for (const step of iv.steps.filter((s, i) => s.type === 'press' && i >= (st().s || 0))) {
      await action('ivPresent'); click('[data-a=ivShow][data-k="' + picks[step.id] + '"]'); await wait(60); await read();
      await action('ivApproach',await second());await read();await action('ivApproach',1); await read();
    }
    if (!N().has('iv:' + id)) throw Error('Missing statement ' + id);
  }
  // What the reader can see right now, read from the screens rather than the save.
  async function snapshot() {
    const S = N().S;
    await phone(work());
    ui().openApp('voicememos', { reset: true, v: 'root' }); await wait(150);
    const memos = [...document.querySelectorAll('#os .appwin.on [data-lp^="audio:a_int_"]')].map(e => e.dataset.lp.slice(6));
    ui().openEvidence({ v: 'requests' }); await wait(120);
    const leadCards = [...document.querySelectorAll('[data-a=req]:not(.done)')].map(e => e.dataset.id);
    const guidance = ($('.evi .gf') || $('.evi .empty, .evi .emp'))?.textContent?.trim() || '';
    ui().openEvidence({ v: 'interviews' }); await wait(120);
    const followUps = [...document.querySelectorAll('[data-a=ivOpen]')].map(e => e.dataset.id);
    const thread = (S.threads.namjoon || []).map(m => (m.from === 'me' ? 'SJ: ' : 'NJ: ') + (m.x || (m.doc ? '[doc ' + m.doc + ']' : m.img ? '[photo]' : '')));
    const choices = [...document.querySelectorAll('[data-a=choose]')].map(b => b.textContent.trim());
    return { phones: N().devList().map(d => d.id), memos, leads: leadCards, guidance, followUps, progress: N().storyProgress(),
      clock: N().caseNow(), threadLength: thread.length, lastMessages: thread.slice(-8), choices };
  }
  async function namjoonChoices() {
    await phone(work());
    ui().openApp('messages', { reset: true, v: 'conv', id: N().liveConv('namjoon').id }); await wait(200);
    return [...document.querySelectorAll('[data-a=choose]')].map(b => b.textContent.trim());
  }
  return { wait, until, phone, settle, recording, collect, lead, witness, snapshot, namjoonChoices, N };
})();
