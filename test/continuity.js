'use strict';
// Continuity rules from the January 2027 overhaul (docs/canon/CONTINUITY-2027-01.md). Each block names the
// player-visible failure it prevents. Needs test/story.plain.json from `node build.js`.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), ST = JSON.parse(fs.readFileSync(path.join(__dirname, 'story.plain.json'), 'utf8'));
let wall = Date.parse('2027-01-01T18:14:00Z'), checks = 0;
const ok = (v, m) => { checks++; assert(v, m); }, store = new Map();
class DeviceDate extends Date { constructor(...a) { super(...(a.length ? a : [wall])); } static now() { return wall; } }
const ctx = { console, Date: DeviceDate, Math, JSON, structuredClone, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, addEventListener() {},
  document: { addEventListener() {}, documentElement: {} }, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
  escape, unescape, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
ctx.window = ctx.globalThis = ctx; vm.createContext(ctx);
const catalog = require('../localization/catalog.cjs').compile(ST);
for (const f of ['util', 'core']) vm.runInContext(fs.readFileSync(path.join(root, 'src', f + '.js'), 'utf8'), ctx, { filename: f });
const N = ctx.NS; N.BASE = ST; N.mergeStory(); N.ui = N.ui || {};
const rec = (t, id) => ST[t][id], fresh = (flags, t) => { N.S = N.freshState(); if (t) N.S.clock.t = t; Object.assign(N.S.flags, flags || {}); };

/* 1. The opening report read "18:14 … I'm in interviews until five": the case clock followed the device for four hours. */
fresh(); const opening = N.caseNow(); wall += 9 * 3600e3; ok(N.caseNow() === opening, 'hours away from the game do not pass in the story');
wall += 40 * 864e5; ok(N.caseNow() === opening, 'nor do weeks');
ok(!/Date\.now/.test(/NS\.caseNow = function[^\n]*/.exec(fs.readFileSync(path.join(root, 'src/core.js'), 'utf8'))[0]), 'caseNow never reads the device');

/* 2. Work moves the clock, never past the next scripted step. */
const stages = ST.meta.main.clockStages, flagsSet = new Set(Object.keys(ST.requests).map(r => 'req:' + r).concat(Object.keys(ST.events).map(e => 'ev:' + e), Object.keys(ST.devices).map(d => 'dev:' + d), ['deduced', 'askwhich', 'ending:canon', 'ending:alt']));
const all = []; for (const t of ['events', 'requests', 'dialogues', 'deduction']) JSON.stringify(ST[t], (k, v) => { if (k === 'flag') [].concat(v).forEach(f => flagsSet.add(f)); if (k === 'phase') flagsSet.add('phase:' + v); if (k === 'clock') all.push(v); return v; });
Object.keys(ST.dialogues).forEach(d => flagsSet.add('c:' + d));
stages.forEach((s, i) => { s.until.split('|').forEach(f => ok(flagsSet.has(f), 'stage flag exists: ' + f)); if (i) ok(stages[i - 1].max < s.max, 'stages run forward'); });
fresh(); for (let i = 0; i < 200; i++) N.advanceClock(7); ok(N.caseNow() === stages[0].max, 'the first afternoon ends before the 13 February step');
ok(stages[0].max < '2026-02-13T23:10' && stages[2].max < rec('calls', 'k_t3').t && rec('calls', 'k_t3').t < '2026-02-14T15:20', 'Namjoon asks Taehyung for his phone before Taehyung brings it in');
fresh({}, '2026-02-11T14:14'); N.pushThread('namjoon', { from: 'namjoon', x: 'a' }); N.pushThread('namjoon', { from: 'me', x: 'b', chatFinal: false }); N.pushThread('namjoon', { from: 'me', x: 'c', chatFinal: true });
ok(N.S.threads.namjoon.map(m => m.t.slice(11)).join() === '14:14,14:15,14:15', 'one minute per message, shared by its bubbles');

/* 3. Formal interviews are held in office hours: Mingyu and his father are not in a police station at 02:58. */
ok(N.officeSlot('2026-02-21T02:58', '2026-03-03T17:00') === '2026-02-21T09:30', 'night moves to the morning');
ok(N.officeSlot('2026-02-21T02:58', '2026-03-03T17:00', true) === '2026-02-23T09:30', 'a school office waits for Monday');
ok(N.officeSlot('2026-02-14T20:10', '2026-02-14T22:30') === '2026-02-14T18:00', 'or was held earlier that day when the story cannot wait');
for (const iv of Object.values(ST.interviews)) { const h = +rec('docs', iv.doc).t.slice(11, 13); ok(h >= 9 && h < 20, iv.doc + ' is dated in working hours'); }
const r2 = [...ST.dialogues.dl_round2.opts, ...ST.dialogues.dl_round2_next.opts].filter(o => !/already in the case/.test(JSON.stringify(o)));
ok(r2.every(o => o.then.some(a => a.clock > '2026-02-23')), 'consents and extractions take days, not minutes');
for (const d of ['jaehyun', 'mingyu']) ok(rec('devices', d).now > rec('docs', 'd_cctv_2025').t, d + '’s phone is extracted after the footage names him');

/* 4. Namjoon's next question comes after a conclusion, not in the gap between choosing a lead and its opening. */
const lead = l => ({ ['lead_' + l + '_open']: 1, ['lead_' + l + '_reported']: 1 });
fresh({ 'c:dl_leads': 1, 'c:dl_next_1': 1, ...lead('photo') }); ok(!N.okReal(rec('events', 'e_next_2').when), 'second question waits for two conclusions');
fresh({ 'c:dl_next_1': 1, 'c:dl_next_2': 1, ...lead('photo'), ...lead('yoongi') }); ok(!N.okReal(rec('events', 'e_next_3').when), '“That leaves one” waits for three');
const L = ['photo', 'yoongi', 'tae', 'hoseok'];
for (const a of L) for (const b of L) if (a !== b) { fresh({ 'c:dl_next_1': 1, ...lead(a), ...lead(b) }); ok(N.okReal(rec('events', 'e_next_2').when), 'second question after ' + a + ' and ' + b); }
for (const out of L) { fresh({ 'c:dl_next_2': 1, ...Object.assign({}, ...L.filter(x => x !== out).map(lead)) }); ok(N.okReal(rec('events', 'e_next_3').when), 'last question when only ' + out + ' is left'); }

/* 5. An unsent reply is dropped once its moment has passed. */
fresh({ 'dev:taehyung': 1 }); N.S.replyDrafts.x = { thread: 'namjoon', line: { me: 'namjoon', x: 'I’m in Taehyung’s phone.', unless: 'req:r_alibi' }, rest: [] };
N.checkEvents(); ok(N.S.replyDrafts.x, 'kept while it still makes sense'); N.S.flags['req:r_alibi'] = 1; N.checkEvents(); ok(!N.S.replyDrafts.x, 'dropped after the report on that phone');

/* 6. Older saves: impossible times are repaired, nothing is lost and the order holds. */
{
  fresh({ introDone: 1, 'in:jimin': 1, 'ev:e_unlock': 1, ask_start: 1, ask_report_jimin: 1 });
  const old = JSON.parse(JSON.stringify(N.S)); old.sequenceRevision = 4; old.clock = { t: '2026-02-11T14:14', at: wall - 6 * 3600e3 };
  old.threads = { namjoon: [['namjoon', '14:14'], ['me', '18:14'], ['namjoon', '18:14'], ['namjoon', '18:14']].map(([from, t], i) => ({ id: 'm' + i, from, x: 'line ' + i, t: '2026-02-11T' + t })) };
  store.set('nsfp_save_v2', JSON.stringify(old)); ok(N.load(), 'old save loads'); const th = N.S.threads.namjoon;
  ok(th.length === 4 && th.every((m, i) => m.x === 'line ' + i && m.t < '2026-02-11T14:30' && (!i || th[i - 1].t <= m.t)), 'the 18:14 messages return to the afternoon');
  ok(N.S.clock.t >= th[3].t && N.S.sequenceRevision === 5, 'and the clock stays at or after the last one');
}

/* 7. Both detectives are in every suspect interview, and speak like it. */
const spoken = []; for (const t of ['events', 'requests', 'dialogues']) JSON.stringify(ST[t], (k, v) => { if (k === 'x' || k === 'label') spoken.push(String(v)); return v; });
for (const line of spoken) ok(!/I'm in interviews|I’m in interviews|on my list\. I’ll ask|(Yoongi|Taehyung|Hoseok) told me/.test(line), 'one detective reports an interview the other attended: ' + line);
for (const id of ['a_int_tae', 'a_int_jk', 'a_int_yoongi', 'a_int_jaehyun', 'a_int_mingyu', 'a_int_hoseok', 'a_int_kang']) ok(['namjoon', 'seokjin'].every(w => rec('audio', id).lines.some(l => l.who === w)), id + ' has both detectives');
ok(!/other detective/.test(JSON.stringify(ST.interviews)), 'no witness tells Seokjin he was not there');

/* 8. The same conversation on two phones matches, line for line, up to the older image. */
{ const a = rec('convs', 'c_sj_nj').msgs, b = rec('convs', 'c_nj_sj').msgs; a.forEach((m, i) => ok(b[i].t === m.t && b[i].f === m.f && b[i].x === m.x, 'Seokjin and Namjoon’s phones disagree at ' + m.t)); }

/* 9. Facts shared between apps. */
ok(rec('cal', 'ev_h_show').start.startsWith('2026-03-20') && /20 March/.test(rec('web', 'w_showcase').body), 'showcase date');
ok(rec('cal', 'ev_w_mg_home').start.startsWith('2026-02-21') && [rec('posts', 'ch6_bb2').x, rec('posts', 'po6_bb2').x, rec('web', 'w_hanseong_sport').body].every(x => /21 February/.test(x)), 'rematch date');
ok(ST.cal.ev_desk_return.start > ST.audio.a_int_jk.t, 'the interview-room keys go back after the last interview');
ok(ST.photos.p_sjw_court.t > '2026-02-11T06:30' && ST.photos.p_sjw_wall.t < ST.notes.n_sjw_roof.t, 'scene photographs: after the removal, before the roof notes');
ok(!/dawn|first light/.test(ST.photos.p_sjw_court.alt + ST.photos.p_sj_scene1.alt), 'it is still dark before seven in February');
ok([].concat(rec('convs', 'c_x_press').msgs.find(m => m.id === 'n7').req).includes('ending:canon'), 'the Courier does not ask an arrested man for comment');
ok(rec('web', 'w_courier_arrest').t > '2026-03-14T12:00' && ST.events.e_epiA1.do.findIndex(a => a.msg) < ST.events.e_epiA1.do.findIndex(a => a.notify), 'his mother hears before the press');

/* 11. The entrance camera worked on the night Jimin died. Seokjin signed the recording out; the file never had it. */
ok(/cam 01\) working/.test(rec('docs', 'd_inc_report').body) && /Entrance camera reviewed/.test(rec('docs', 'd_summary_sj').body), 'his paperwork claims it was reviewed');
ok(/handed to Det\. Kim S\./.test(rec('docs', 'd_parking').body) && /was ever entered/.test(rec('docs', 'd_parking').body), 'the answer arrives with the plate log');
ok(!/signed|only copy/.test(rec('docs', 'd_inc_report').body + rec('docs', 'd_summary_sj').body), 'nothing incriminating before the full extraction');

/* 12. January 2027 audit: docs/audit-2027/CONTINUITY-FINDINGS.md. */
ok(/Residence Hall B only/.test(rec('docs', 'lx_d_doors').body) && /Hall B and the admin wing/.test(JSON.stringify(rec('requests', 'r_jae_night').success)), 'the reader that clears Taehyung exists');
ok(!/residence halls were working/.test(rec('web', 'w_courier_cams').body + JSON.stringify(rec('rposts', 'rp_camera_gap'))), 'no working hall cameras that nobody checks');
ok(/Roof camera out of order that night, according to the school/.test(rec('docs', 'd_file2025').body), 'the 2025 file records the claim the epilogue overturns');
ok(!/No student interviews/.test(rec('docs', 'd_file2025').body + rec('mails', 'ml_sjw_nj').body), 'the roommate was interviewed');
ok(rec('posts', 'ch6_g15').cmts.find(c => c.by === 'pf_x_jaehyun').t > rec('audio', 'a_int_jaehyun').t, 'Jaehyun complains after his interview');
{ const deleted = Object.values(ST.convs).filter(c => c.msgs.some(m => m.delReq === 'fullext' && (m.del || []).includes('jimin'))).map(c => c.id).sort();
  assert.deepEqual([...deleted], ['c_appa', 'c_center', 'c_jimin_jaehyun', 'c_jimin_mingyu', 'c_jt'], 'update the lab note when another thread is restored'); checks++;
  ok(/his father/.test(rec('docs', 'd_fullext').body) && /Kim Mingyu and Lee Jaehyun/.test(rec('docs', 'd_fullext').body), 'the lab note lists every restored thread'); }
for (const [a, b] of [['ct_tae_jae1', 'ct_jae_tae1'], ['ct_tae_jae2', 'ct_jae_tae2'], ['ct_tae_jae3', 'ct_jae_tae3'], ['ct_jm_mg', 'ct_mg_jm'], ['ct_jm_jae', 'ct_jae_jm']]) {
  const x = rec('calls', a), y = rec('calls', b);
  ok(x.t === y.t && x.dur === y.dur && x.device === y.who && y.device === x.who, 'both ends of a call agree: ' + a); }
{ const kept = rec('interviews', 'iv_hoseok').addenda.find(a => a.id === 'kept2025');
  ok(kept.req.includes('view:d_cctv_2025') && kept.req.includes('iv:iv_hoseok'), 'Hoseok is asked about 2025 only after the footage'); }

ok(/already know the school a little/.test(rec('mails', 'ml_sjw_chief').body) && !/November|2025|reopen/.test(rec('mails', 'ml_sjw_chief').body), 'the Chief has an ordinary reason, and nothing points at Seokjin');
ok(/courtyard lights go off at nine/.test(rec('docs', 'd_guard2').body), 'why nobody saw the courtyard');

/* 10. Normal Writer releases report outdated translations. Strict reviews enforce them. */
if (catalog.stale.length) {
  const message = 'Translation review needed for ' + catalog.stale.join(', ');
  if (process.env.WKPJ_STRICT_LOCALIZATION === '1') assert.fail(message);
  console.warn(message);
}
const digits = s => (s.match(/\d+/g) || []).length;
for (const id of ['r_last', 'r_hoseok', 'r_jae_night', 'r_mingyu']) for (const [k, [en, fr, es]] of Object.entries(catalog.entries)) if (k.startsWith('requests/' + id + '/success')) ok(!!fr && !!es && !(digits(en) && (!digits(fr) || !digits(es))), 'a time is missing in translation: ' + k);
console.log('PASS: continuity, ' + checks + ' checks: fictional clock, stage limits, office hours, prompt order, stale replies, old saves, joint interviews, mirrored chats, shared facts.');
