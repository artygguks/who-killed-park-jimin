'use strict';
/* Every branch of every interactive conversation, walked with the real interview engine.
   It checks state and sequence. Whether a reply makes sense is an editorial question: docs/canon/DIALOGUE-2027-01.md. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = n => JSON.parse(read('content/' + n + '.json'));
const interviews = T('interviews'), dialogues = T('dialogues'), events = T('events'), requests = T('requests');
const src = read('src/interact.js'), core = read('src/core.js');
const rule = core.slice(core.indexOf('/* addendum-rule:start */'), core.indexOf('/* addendum-rule:end */'));
function game() {
  const flags = new Set();
  const ok = q => [].concat(q || []).every(c => String(c).split('|').some(x => x[0] === '!' ? !flags.has(x.slice(1)) : !x.startsWith('iv:') || flags.has(x)));
  const NS = {
    S: { iv: {}, savedOrder: [], evidenceUsed: {} }, M: {}, apps: { evidence: { act: {}, render() {}, after() {} } },
    ui: { actions: {}, closeLayer() {}, rerender() {}, sound() {}, toast() {} }, h: { nav: () => '', empty: () => '', av: () => '', portrait: () => '' },
    view: x => x, big: () => '', esc: x => String(x ?? ''), tr: x => x, char: name => ({ name }), ic: {}, save() {},
    rec: (t, id) => t === 'interviews' ? interviews[id] : null, okReal: ok, list: () => Object.values(interviews),
    markEvidenceUsed() {}, flag: k => flags.add(k), has: k => flags.has(k), itemInfo: k => ({ title: k })
  };
  new Function('NS', rule)(NS);
  new Function('window', 'document', 'setTimeout', src)({ NS }, { querySelector: () => null }, () => 0);
  const E = NS.apps.evidence;
  return { NS, flags, render: id => E.render({ v: 'interview', id }, {}), st: id => NS.S.iv[id],
    act: (id, name, i) => E.act[name]({ dataset: { id, i: String(i) } }),
    show: (id, k) => { NS.S.savedOrder = [k]; NS.ui.actions.ivShow({ dataset: { id, k } }); } };
}
const offered = html => [...html.matchAll(/data-a="ivApproach"[^>]*data-i="(\d+)"/g)].map(m => +m[1]);
const said = s => s.log.filter(l => l.w !== 'sys' && l.w !== 'ev').map(l => l.w + ': ' + l.x);
function noEcho(s, where) {
  const t = said(s).filter(x => !x.startsWith('me: ')); // the reader may ask again after a break
  assert.equal(new Set(t).size, t.length, where + ': a line is said twice: ' + t.find((x, i) => t.indexOf(x) !== i));
}
let paths = 0;
// Walk the clarification round completely: every order of every offered reply until the topic closes.
function clarify(iv, step, seed, where) {
  const queue = [seed];
  while (queue.length) {
    const g = game(); g.NS.S.iv = structuredClone(queue.shift());
    let s = g.st(iv.id);
    if (s.paused) { g.act(iv.id, 'ivResume'); s = g.st(iv.id); }
    const html = g.render(iv.id), now = offered(html);
    assert(now.length, where + ': no reply is offered (softlock)');
    for (const i of now) {
      const h = game(); h.NS.S.iv = structuredClone(g.NS.S.iv);
      const before = h.st(iv.id).log.length; h.act(iv.id, 'ivApproach', i);
      const t = h.st(iv.id), opt = step.challenge.rounds[1][i];
      assert(t.log.length >= before + 2, where + ': a chosen line gets an answer');
      assert.equal(t.log[before].x, opt.label, where + ': the line sent is the line chosen');
      assert(t.log[before + 1].w === iv.who || t.log[before + 1].w === 'sys', where + ': the witness answers it');
      if (t.broke[step.id]) { noEcho(t, where); paths++; } else queue.push(h.NS.S.iv);
    }
  }
}
for (const iv of Object.values(interviews)) {
  const id = iv.id;
  assert(iv.steps.some(x => JSON.stringify(x).includes('"w":"namjoon"')), id + ': Namjoon takes part');
  const ask = iv.steps[0];
  // every optional question, in both directions
  for (const order of [ask.qs.map((_, i) => i), ask.qs.map((_, i) => i).reverse()]) {
    const g = game(); g.render(id); order.forEach(i => g.act(id, 'ivAsk', i)); noEcho(g.st(id), id + ' questions');
    for (const q of ask.qs) assert.equal(q.a[0].w, iv.who, id + ': the witness answers the question first');
  }
  const reach = (g, target) => {
    g.render(id); g.act(id, 'ivAsk', 0); g.act(id, 'ivNext');
    for (const p of iv.steps.filter(x => x.type === 'press')) { if (p === target) return; solve(g, p); }
  };
  const solve = (g, p) => {
    g.show(id, p.accept[0]);
    for (let n = 0; n < 9 && !g.st(id).broke[p.id]; n++) {
      if (g.st(id).paused) g.act(id, 'ivResume');
      const o = offered(g.render(id)), c = g.st(id).confrontation;
      g.act(id, 'ivApproach', c.round ? o.find(i => p.challenge.rounds[1][i].resolve && p.challenge.rounds[1][i].maxStrain == null && p.challenge.rounds[1][i].minTrust == null) : o[0]);
    }
    assert(g.st(id).broke[p.id], id + ' ' + p.id + ': can be solved');
  };
  for (const step of iv.steps.filter(x => x.type === 'press')) {
    assert(step.revisit && step.again && step.again[0].w === iv.who, id + ' ' + step.id + ': reopening has its own opening');
    for (const key of step.accept) for (const pressed of [false, true]) {
      const g = game(); reach(g, step); if (pressed) g.act(id, 'ivPress');
      const from = g.st(id).log.length; g.show(id, key);
      const reaction = g.st(id).log.slice(from + 1).filter(l => l.w === iv.who);
      assert(reaction.length >= 1 && reaction.length <= 2, id + ' ' + key + ': one reaction, written for this exhibit');
      const first = offered(g.render(id));
      assert(first.length === 4 || pressed && first.length === 3, id + ' ' + key + ': ' + first.length + ' replies');
      for (const i of first) {
        const h = game(); h.NS.S.iv = structuredClone(g.NS.S.iv); h.flags = g.flags; h.act(id, 'ivApproach', i);
        assert.equal(h.st(id).confrontation.round, 1);
        clarify(iv, step, h.NS.S.iv, [id, step.id, key, pressed ? 'pressed' : 'not pressed', i].join(' / '));
      }
    }
    // leaving it alone discloses nothing and is not replayed when reopened
    const g = game(); reach(g, step); g.act(id, 'ivSkip');
    const s = g.st(id), log = said(s).join('\n');
    assert(!s.broke[step.id] && !g.flags.has('iv:' + id));
    for (const l of step.ok) assert(!log.includes(l.x), id + ': "' + l.x + '" was never said');
    for (const other of iv.steps) if (other.needs === step.id) assert(!log.includes(other.claim[1].x), id + ': a dependent topic waits');
    for (const a of iv.addenda || []) if ([].concat(a.req || []).includes('iv:' + id)) {
      g.NS.S.savedOrder = a.sources.map(x => x[0]); g.act(id, 'ivAddendum', a.id); assert(!s.addenda[a.id], id + ' ' + a.id + ': waits for the admission it relies on');
    }
    g.act(id, 'ivRevisit', iv.steps.indexOf(step)); solve(g, step); noEcho(g.st(id), id + ' ' + step.id + ' reopened');
  }
}
// Jaehyun's supplements in either order: nobody denies what he has already admitted
for (const order of [['account_pressure', 'lx_calls', 'lx_counsel'], ['lx_counsel', 'account_pressure', 'lx_calls']]) {
  const g = game(), iv = interviews.iv_jaehyun, s = { s: 9, asked: {}, log: [], tries: 0, help: 0, pressed: {}, broke: { posted: 1, caption: 1 }, skipped: {}, done: true };
  g.flags.add('iv:iv_jaehyun'); g.NS.S.iv.iv_jaehyun = s;
  for (const a of order) { const r = iv.addenda.find(x => x.id === a); g.NS.S.savedOrder = r.sources.map(x => x[0]); g.act('iv_jaehyun', 'ivAddendum', a); assert(s.addenda[a]); }
  const t = said(s), admitted = t.findIndex(x => /I called him from her office/.test(x)), denied = t.findIndex(x => /I went back to the game|I said I was logged in/.test(x));
  assert(denied < admitted, 'no denial after the admission'); noEcho(s, order.join(' > '));
}

/* Messages: each reply is its own message and gets its own answer. */
for (const d of Object.values(dialogues)) {
  const live = {}; // replies that can be on screen together
  for (const o of d.opts) {
    const key = o.label + JSON.stringify(o.req || ''); assert(!live[key], d.id + ': duplicate reply'); live[key] = 1;
    const answer = (o.then || []).find(a => a.msg); assert(answer, d.id + ' "' + o.label + '": Namjoon answers');
    assert(!/\bgood work\b/i.test(answer.x), d.id + ': no automatic praise');
    if (o.lead) {
      const text = JSON.stringify(o.then), flags = text.match(/lead_\w+_open/g);
      assert.deepEqual([...new Set(flags)], ['lead_' + o.lead + '_open'], d.id + ': one reply opens one lead');
      for (const [lead, name] of Object.entries({ photo: 'Jungkook', yoongi: 'Yoongi', tae: 'Taehyung', hoseok: 'Hoseok', jae: 'Jaehyun', mingyu: 'Mingyu' }))
        assert.equal(o.label.split('.')[0].includes(name), lead === o.lead, d.id + ': the reply names its lead');
    }
  }
  const answers = d.opts.filter(o => !o.lead).map(o => (o.then.find(a => a.msg) || {}).x);
  assert.equal(new Set(answers).size, answers.length, d.id + ': two different replies get the same answer');
}
// a question is withdrawn once the conversation has moved on
for (const [id, end] of Object.entries({ dl_start: '!req:r_last', dl_report_jimin: '!req:r_last', dl_sehyun: '!req:r_inst', dl_photos: '!req:r_family' }))
  assert([].concat(dialogues[id].req).includes(end), id + ' expires');
assert.equal(events.e_sehyun_silence.do[0].flag, dialogues.dl_sehyun.opts.find(o => o.silent).flag, 'not answering is the same silence');
assert(/Mingyu/.test(events.e_round2_next.do[0].x) && events.e_round2_next.when.includes('lead_jae_reported'));
assert(/Jaehyun/.test(events.e_round2_next_jae.do[0].x) && events.e_round2_next_jae.when.includes('lead_mingyu_reported'));
for (const r of Object.values(requests)) for (const a of r.success || []) if (a.msg) assert(!/^(good work|good\.)/i.test(a.x), r.id + ': no automatic praise');
console.log('dialogue branches: ' + paths + ' complete interview paths, ' + Object.values(dialogues).reduce((n, d) => n + d.opts.length, 0) + ' message replies');
