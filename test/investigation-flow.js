/* Investigation flow (14 Dec): one active suspect lead at a time, discovering is not pursuing,
   every handover and every line from Namjoon has a source, and fictional timestamps stay fictional.
   Runs on the Reader projection of test/story.plain.json (node build.js first). */
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const ctx = { console, Date, setTimeout: () => 0, clearTimeout: () => 0, setInterval: () => 0, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['util', 'core']) vm.runInContext(fs.readFileSync(path.join(root, 'src', f + '.js'), 'utf8'), ctx);
const project = require('../src/reader-release.js');
const plain = JSON.parse(fs.readFileSync(path.join(root, 'test/story.plain.json'), 'utf8'));
const N = ctx.NS; N.BASE = project(plain); N.mergeStory();
const ST = N.ST, rec = (t, id) => ST[t][id];
const LEADS = ['photo', 'yoongi', 'tae', 'hoseok'];
const RECORDING = { photo: 'a_int_jk', yoongi: 'a_int_yoongi', tae: 'a_int_tae', hoseok: 'a_int_hoseok' };
const REPORT = { photo: 'r_photo', yoongi: 'r_yoongi', tae: 'r_alibi', hoseok: 'r_hoseok' };
const FOLLOW = { photo: 'iv_jaehyun', yoongi: 'iv_yoongi', tae: 'iv_taehyung', hoseok: 'iv_hoseok' };
function fresh(flags) { N.S = N.freshState(); N.S.clock = { t: '2026-02-13T23:10', at: Date.now() }; Object.assign(N.S.flags, flags || {}); }
let checks = 0; const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Every action list in the story, with where it lives.
const lists = [];
for (const r of Object.values(ST.requests)) lists.push(['requests/' + r.id, r.success || []]);
for (const e of Object.values(ST.events)) lists.push(['events/' + e.id, e.do || []]);
for (const d of Object.values(ST.dialogues)) (d.opts || []).forEach((o, i) => lists.push(['dialogues/' + d.id + '/' + i, o.then || [], o]));

// 1. Suspect phones arrive only with their own lead, from a reader's choice.
for (const [where, acts, opt] of lists) for (const a of acts) {
  if (a.device === 'hoseok') ok(opt && opt.lead === 'hoseok', 'Hoseok’s backup handed over outside his lead: ' + where);
  if (a.device === 'taehyung') ok(opt && opt.lead === 'tae', 'Taehyung’s phone handed over outside his lead: ' + where);
}
for (const l of LEADS) {
  const options = lists.filter(([, , o]) => o && o.lead === l);
  ok(options.length >= 2 && options.every(([, acts]) => acts.some(a => [].concat(a.flag || []).includes('lead_' + l + '_open'))), l + ' opens only through a choice');
}

// 2. One active lead: with any one lead open, only its recording, report and follow-up can open.
for (const l of LEADS) {
  const flags = { 'req:r_last': 1, 'phase:2': 1, 'in:jimin': 1, ['lead_' + l + '_open']: 1 };
  if (l === 'tae') Object.assign(flags, { lead_photo_open: 1, lead_photo_reported: 1, 'req:r_photo': 1, 'in:taehyung': 1, 'dev:taehyung': 1 });
  fresh(flags);
  for (const other of LEADS.filter(x => x !== l && !(l === 'tae' && x === 'photo'))) {
    ok(!N.visible(rec('audio', RECORDING[other]), 'seokjin_work'), other + ' recording locked while ' + l + ' is active');
    // Even with every exhibit already flagged and the recording heard, the branch stays closed.
    for (const key of [...(rec('requests', REPORT[other]).groups || []).flatMap(g => g.any), ...rec('interviews', FOLLOW[other]).steps.flatMap(s => s.accept || [])]) {
      N.S.flags['saved:' + key] = N.S.flags['seen:' + key] = 1;
    }
    N.S.flags['heard:' + RECORDING[other]] = 1;
    ok(!N.okReal(rec('requests', REPORT[other]).req), other + ' report stays closed while ' + l + ' is active');
    ok(!N.okReal(rec('interviews', FOLLOW[other]).req), other + ' follow-up stays closed while ' + l + ' is active');
    delete N.S.flags['heard:' + RECORDING[other]];
  }
}

// 3. Flagging is not pursuing: bookmarking another suspect's clue fires nothing and opens nothing.
fresh({ introDone: 1, 'in:jimin': 1, 'ev:e_unlock': 1, ask_start: 1, 'req:r_last': 1, 'phase:2': 1, ask_leads: 1, 'c:dl_leads': 1, lead_photo_open: 1 });
N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => N.okReal(ST.events[id].when)).map(id => [id, 1]));
N.S.reqDone.r_last = 1;
for (const key of ['m:c_jh:mot_h4', 'm:c_jh:here', 'm:c_yoongi:favors', 'm:c_jt:saw', 'm:c_hy:sure', 'notes:n_h_motive']) { N.S.saved[key] = {}; N.S.savedOrder.push(key); N.S.flags['saved:' + key] = 1; }
N.checkEvents();
ok(N.S.pending.length === 0, 'flagged clues queue no message from Namjoon');
ok(!LEADS.some(l => l !== 'photo' && N.has('lead_' + l + '_open')) && !N.has('dev:hoseok') && !N.has('dev:taehyung'), 'flagged clues open no branch and no phone');
ok(N.evidenceStatus('m:c_jh:mot_h4') === 'orange' && N.evidenceStatus('m:c_yoongi:favors') === 'orange', 'flagged clues stay orange: worth revisiting');
N.S.flags.lead_yoongi_open = 1; N.S.flags['heard:a_int_yoongi'] = 1;
ok(N.evidenceStatus('m:c_yoongi:favors') === 'green', 'an early bookmark is recognised when its lead opens');

// 4. Information has a source. Seokjin names Hoseok before Namjoon does; Namjoon quotes Hoseok's
//    interview only once the case clock has passed it; the early "Alone." slip still predates the librarian.
{
  const s = rec('requests', 'r_last').success;
  const firstNj = s.findIndex(a => a.msg && /Hoseok/.test(a.x)), firstSj = s.findIndex(a => a.me && /Hoseok/.test(a.x));
  ok(firstSj >= 0 && firstSj < firstNj, 'Seokjin reports the Hoseok connection he found');
  const clockAt = s.findIndex(a => a.clock), arrival = s.findIndex(a => a.msg && /came in/.test(a.x));
  ok(clockAt >= 0 && clockAt < arrival && s[clockAt].clock >= rec('audio', 'a_int_hoseok').t, 'Namjoon cites Hoseok’s interview only after it happened');
  const alone = s.findIndex(a => a.id === 't_alone');
  ok(alone >= 0 && alone < clockAt, 'the slip is sent before the clock moves');
  ok(N.addMin(ST.meta.main.caseStart, 240) < rec('docs', 'd_stmt_librarian').t, 'the slip predates any record of it');
  ok(!s.some(a => a.device), 'reporting the evening hands over no phone');
  ok(rec('requests', 'r_inst').success[0].me, 'Seokjin reports what Sehyun’s phone showed');
}
// Seokjin only asks about what he has seen.
{
  const q = rec('interviews', 'iv_yoongi').steps[0].qs.find(x => /Hoseok/.test(x.q));
  fresh({ lead_yoongi_open: 1, 'heard:a_int_yoongi': 1 });
  ok(q && q.req && !N.okReal(q.req), 'no question about Yoongi’s text to Hoseok before it is found');
  N.S.flags['seen:m:c_hy:sure'] = 1; ok(N.okReal(q.req), 'the question opens once the text is found');
  ok(!rec('interviews', 'iv_jaehyun').steps[0].qs.some(x => /privately/.test(x.q)), 'Seokjin cannot know about private messages he has not read');
}
// The 2025 cover story in the Hidden album waits for the Sehyun stage; the photo report no longer opens it.
fresh({ 'in:jimin': 1, 'req:r_photo': 1, lead_photo_reported: 1 });
ok(!N.okReal(N.dev('jimin').hiddenReq), 'Hidden album closed during the first week');
ok(!rec('requests', 'r_photo').success.some(a => a.notify), 'the photo report sends no lab notice');
ok(rec('events', 'e_sehyun_stage').do.some(a => [].concat(a.flag || []).includes('hidden_album_open')), 'the lab opens it when the first week closes');
ok(LEADS.every(l => rec('requests', 'r_sehyun').req.includes('lead_' + l + '_reported')), 'Choi Sehyun waits for all four first-week leads');

// 5. No repeated or tutorial-style announcements.
const spoken = [];
for (const [where, acts] of lists) {
  const lines = acts.filter(a => a.msg || a.me).map(a => a.x).filter(Boolean);
  ok(new Set(lines).size === lines.length, 'a line repeats inside ' + where);
  if (!/dl_(leads|next_\d)/.test(where)) spoken.push(...lines.map(x => [x, where]));
}
const seen = new Map();
// Replies under different options of one choice are alternatives: only one is ever delivered.
const choiceOf = w => w.replace(/^(dialogues\/[^/]+)\/\d+$/, '$1');
for (const [x, where] of spoken) { ok(!seen.has(x) || x.length < 12 || choiceOf(seen.get(x)) === choiceOf(where), 'same line delivered twice: ' + x + ' (' + seen.get(x) + ', ' + where + ')'); seen.set(x, where); }
for (const gone of ['Check the timestamps in the recovered footage.', 'Check the earlier interviews as well.', 'Start with those two recordings. Then we’ll decide which lead to follow first.',
  'The backup includes his messages and a few other apps. Check his copy of the group chat against Jimin\'s.'])
  ok(!spoken.some(([x]) => x === gone), 'removed announcement is back: ' + gone);
const prompts = [1, 2, 3].map(n => rec('events', 'e_next_' + n).do[0].x);
ok(new Set(prompts).size === 3, 'each transition prompt is different');

// 6. Fictional clocks. A forensic image's social labels read against the phone's own clock, which is
//    never earlier than the moment its feeds were last loaded; nobody posts after they died.
for (const d of Object.values(ST.devices)) if (d.socialNow) ok(d.now && d.now >= d.socialNow, d.id + ' clock is not before its last feed refresh');
ok(N.dev('jimin').now > N.addMin(rec('posts', 'po_j_lib').t, 60), 'Jimin’s last post reads as hours old on his phone, not minutes');
const dead = { jimin: '2026-02-10T21:20', sehyun: '2025-02-15T23:23' };
const owner = Object.fromEntries(Object.values(ST.profiles).map(p => [p.id, p.char]));
for (const p of Object.values(ST.posts)) {
  if (dead[owner[p.by]]) ok(p.t <= dead[owner[p.by]], 'posthumous post ' + p.id);
  for (const c of p.cmts || []) if (dead[owner[c.by]] && c.t) ok(c.t <= dead[owner[c.by]], 'posthumous comment on ' + p.id);
}

// 7. Older saves keep what they had and never replay a handover.
{
  const old = JSON.parse(JSON.stringify(N.freshState())); old.sequenceRevision = 2;
  Object.assign(old.flags, { 'req:r_last': 1, 'phase:2': 1, 'dev:hoseok': 1, 'req:r_photo': 1, lead_photo_open: 1, lead_photo_reported: 1, 'dev:taehyung': 1, lead_yoongi_open: 1 });
  const store = new Map([['nsfp_save_v2', JSON.stringify(old)]]);
  ctx.localStorage.getItem = k => store.get(k) ?? null;
  ok(N.load() && N.S.sequenceRevision === 3, 'old save loads');
  ok(N.has('lead_tae_open') && N.has('hidden_album_open') && !N.has('lead_hoseok_open'), 'phone already handed over stays an open lead; Hoseok waits for a choice');
  const tae = rec('dialogues', 'dl_next_1').opts.find(o => o.lead === 'tae');
  ok(!N.okReal(tae.req), 'Taehyung’s phone is not offered (and handed over) a second time');
}
console.log('PASS: investigation flow, ' + checks + ' checks: one active lead, flagged clues inert, sourced knowledge, no repeats, fictional clocks, old saves.');
