/* Supporting lore (audit, 12 Dec): Jaehyun's Tuesday night and Jimin's father.
   Guards the chronology and gates the false lead depends on, against the release build. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync('_site/index.html', 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const ctx = { console, atob, btoa, Date, setInterval: () => 0, setTimeout: () => 0, clearTimeout: () => {}, clearInterval: () => {}, URL, URLSearchParams, TextEncoder, TextDecoder,
  location: { protocol: 'http:', search: '', hostname: 'localhost' }, navigator: {}, document: { documentElement: {}, querySelector: () => null },
  localStorage: { getItem: () => null, setItem: () => {} }, window: null };
ctx.window = ctx; vm.createContext(ctx);
for (const q of [scripts.find(s => s.startsWith('window.NS_STORY_ROWS=')), scripts.find(s => s.includes('/* util.js')), scripts.find(s => s.includes('/* core.js'))]) vm.runInContext(q, ctx);
const N = ctx.NS; N.BASE = N.decodeStory(ctx.NS_STORY_ROWS); N.mergeStory(); N.S = N.freshState();
const B = N.BASE, ok = m => console.log('ok - ' + m);
const msg = (c, id) => B.convs[c].msgs.find(m => m.id === id);

// 1. Chronology: the calls bracket the fall; the counselling corridor covers it; the alibi request predates the discovery.
const FALL = '2026-02-10T21:20', FOUND = '2026-02-11T05:20';
assert.equal(B.calls.lx_k_jae1.t, '2026-02-10T21:03'); assert.equal(B.calls.lx_k_jae2.t, '2026-02-10T21:19');
assert.ok(B.calls.lx_k_jae1o.t === B.calls.lx_k_jae1.t && B.calls.lx_k_jae2o.t === B.calls.lx_k_jae2.t, 'both phones log the same calls');
const doors = B.docs.lx_d_doors.body;
assert.ok(/\| 21:11 \|[^\n]*4471[^\n]*Entry/.test(doors) && /\| 21:34 \|[^\n]*4471[^\n]*Exit/.test(doors), 'door log brackets the fall');
assert.ok('2026-02-10T21:11' < FALL && FALL < '2026-02-10T21:34');
assert.ok(/not visible|cannot be seen/.test(doors) && /Main Building, are not logged/.test(doors), 'log explains why the Main Building is absent');
assert.ok(msg('c_jaehyun_mingyu', 'lx_al1').t < FOUND, 'alibi asked before anyone knew');
assert.ok(msg('c_lx_squad', 'lx_sq_wait').t <= '2026-02-10T21:02' && msg('c_lx_squad', 'lx_sq_back').t >= '2026-02-10T21:34');
assert.equal(B.notes.lx_n_jh_ahn.t, '2026-02-10T21:24');
ok('Jaehyun chronology: calls 21:03/21:19, corridor 21:11–21:34, alibi request 00:41');

// 2. Gates: nothing about Jaehyun's night appears before his phone, and the lead needs a discovery.
const lead = B.requests.r_jae_night;
assert.ok(!lead.optional, 'Jaehyun’s night is his second-round lead');
assert.ok(lead.req.includes('lead_jae_open') && lead.req.includes('in:jaehyun') && lead.req.some(r => /seen:m:c_lx_squad/.test(r)));
for (const g of lead.groups) for (const k of g.any) { const [, c, id] = k.split(':'); assert.ok(msg(c, id), 'missing ' + k); }
for (const id of ['c_lx_squad']) assert.equal(JSON.stringify(B.convs[id].req), JSON.stringify(['dev:jaehyun|dev:mingyu']), 'the gaming chat arrives with either phone');
assert.ok(B.convs.c_lx_squad.msgs.every(m => m.t <= B.devices.jaehyun.now && m.t <= B.devices.mingyu.now));
for (const d of ['lx_d_doors', 'lx_d_ahn']) assert.ok(B.docs[d].req.includes('req:r_jae_night') && B.docs[d].req.includes(d==='lx_d_doors'?'jae_doors_delivered':'jae_ahn_delivered'));
assert.ok(B.notes.lx_n_jh_ahn.lock.pw.every(p => doors.includes(p)), 'note password is in the door log');
const counsel = B.interviews.iv_jaehyun.addenda.find(a => a.id === 'lx_counsel');
assert.ok(counsel.req.includes('req:r_jae_night')&&counsel.req.includes('view:lx_d_doors')&&counsel.req.includes('view:lx_d_ahn'));
assert.ok(B.interviews.iv_jaehyun.addenda.find(a => a.id === 'lx_calls').sources[1].every(k => !B.convs.c_jimin_jaehyun.msgs.find(m => 'm:c_jimin_jaehyun:' + m.id === k).del), 'early supplement uses messages visible on Jimin’s phone');
ok('Jaehyun gates: his lead after his phone and a discovery; explanation only after the lead');

// 3. Jimin curated his own phone: the threats are deleted there, visible on the recipients' phones.
for (const [c, p, dev] of [['c_jimin_jaehyun', 'mot_j', 'jaehyun'], ['c_jimin_mingyu', 'mot_m', 'mingyu']]) {
  for (const m of B.convs[c].msgs.filter(m => m.id.startsWith(p))) {
    assert.equal(JSON.stringify(m.del), '["jimin"]'); assert.equal(m.delReq, 'fullext');
    assert.ok(B.convs[c].devices.includes(dev));
  }
}
for (const id of ['lx_ap1', 'lx_ap2', 'lx_ap3']) assert.equal(msg('c_appa', id).delReq, 'fullext');
for (const id of ['lx_ap4', 'lx_ap5', 'lx_ap6', 'lx_ap7']) assert.ok(!msg('c_appa', id).del);
assert.ok(msg('c_appa', 'lx_ap6').t < '2026-02-10T18:24' && B.calls.k_j6.t === '2026-02-10T18:20', 'father’s call sits before the threats that follow');
assert.equal(B.notes.lx_n_j_cover.delReq, 'fullext');
ok('Jimin: threats deleted on his phone, father’s order visible, 2025 cover story recovered only by full extraction');

// 4. Required progression is unchanged and both endings still solve.
for (const path of ['canon', 'alt']) {
  const r = N.solve({ path });
  assert.ok(r.flags['ending:' + path], path);
  assert.ok(r.flags['req:r_jae_night'] && r.flags['req:r_mingyu'], 'second-round leads reachable on ' + path);
}
ok('Both endings solve; Jaehyun’s and Mingyu’s leads are reachable');
console.log('PASS: supporting lore chronology, gates and endings.');
