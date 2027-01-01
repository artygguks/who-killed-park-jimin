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

// 1. Suspect phones arrive only inside their own lead, after a step that gives Seokjin a reason to ask.
const handover = { hoseok: ['events/e_hoseok_backup', 'lead_hoseok_open', 'heard:a_int_hoseok'], taehyung: ['events/e_tae_phone', 'lead_tae_open', 'heard:a_int_tae'],
  mingyu: ['events/e_mingyu_phone', 'lead_mingyu_open', 'iv:iv_mingyu'] };
for (const [where, acts, opt] of lists) for (const [i, a] of acts.entries()) {
  if (handover[a.device]) {
    const [src, open, step] = handover[a.device];
    ok(where === src, a.device + ' handed over outside its lead step: ' + where);
    const when = rec('events', src.split('/')[1]).when;
    ok(when.includes(open) && when.includes(step), a.device + ' needs its lead and the step before it');
    ok(acts.findIndex(x => x.me) === 0, 'Seokjin asks for ' + a.device + '’s phone before it arrives');
  }
  if (a.device === 'jaehyun') ok(opt && opt.lead === 'jae', 'Jaehyun’s phone outside his second-round lead: ' + where);
}
for (const l of [...LEADS, 'jae', 'mingyu']) {
  const options = lists.filter(([, , o]) => o && o.lead === l);
  ok(options.length >= 2 && options.every(([, acts]) => acts.some(a => [].concat(a.flag || []).includes('lead_' + l + '_open'))), l + ' opens only through a choice');
  ok(options.every(([, acts]) => acts.filter(a => a.device).length <= 1), l + ': at most one phone per choice');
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
// Choosing a lead whose evidence is already flagged starts it; it does not finish it.
{
  const keys = [...rec('requests', 'r_photo').groups.flatMap(g => g.any), ...rec('interviews', 'iv_jaehyun').steps.flatMap(s => s.accept || [])];
  fresh({ introDone: 1, 'in:jimin': 1, 'req:r_last': 1, 'phase:2': 1, ask_leads: 1 });
  N.S.reqDone.r_last = 1;
  for (const k of keys) { N.S.flags['saved:' + k] = N.S.flags['seen:' + k] = 1; N.S.saved[k] = {}; N.S.savedOrder.push(k); }
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => N.okReal(ST.events[id].when)).map(id => [id, 1]));
  const before = N.storyPoints().earned;
  N.S.flags['c:dl_leads'] = 1; N.S.flags.lead_photo_open = 1;
  N.checkEvents();
  ok(N.S.pending.length === 0, 'no message cascade when a pre-flagged lead is chosen');
  ok(N.storyPoints().earned === before, 'no progress jump when a pre-flagged lead is chosen');
  ok(!N.okReal(rec('requests', 'r_photo').req) && !N.visible(rec('audio', 'a_int_jaehyun'), 'seokjin_work'), 'Seokjin still has to hear Jungkook before the photo lead');
  N.S.flags['heard:a_int_jk'] = 1;
  ok(N.okReal(rec('requests', 'r_photo').req) && !N.S.reqDone.r_photo && !N.has('lead_photo_reported'), 'the report is still Seokjin’s to file');
  ok(N.evidenceStatus('m:c_center:post', 'r_photo') === 'green', 'and his early finds are ready to attach');
}

// 4. Information has a source. Seokjin names Hoseok before Namjoon does; Namjoon quotes Hoseok's
//    interview only once the case clock has passed it; the early "Alone." slip still predates the librarian.
{
  const s = rec('requests', 'r_last').success;
  const firstNj = s.findIndex(a => a.msg && /Hoseok/.test(a.x)), firstSj = s.findIndex(a => a.me && /Hoseok/.test(a.x));
  ok(firstSj >= 0 && firstSj < firstNj, 'Seokjin reports the Hoseok connection he found');
  const clockAt = s.findIndex(a => a.clock), arrival = s.findIndex(a => a.msg && /told us the same/.test(a.x));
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
  if (!/dl_(leads|next_\d|round2(_next)?)\//.test(where)) spoken.push(...lines.map(x => [x, where]));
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
// Nothing written, sent, photographed or answered by either victim after the fall (an unsent draft
// typed before it is the one exception the story relies on).
for (const c of Object.values(ST.convs)) for (const m of c.msgs || []) if (dead[m.f] && m.t) ok(m.t <= dead[m.f], 'posthumous message ' + c.id + '/' + m.id);
for (const k of Object.values(ST.calls)) if (dead[k.device]) ok(k.t <= dead[k.device] || k.dir === 'missed', 'posthumous call on ' + k.device + ': ' + k.id);
for (const t of ['photos', 'notes']) for (const r of Object.values(ST[t])) if (dead[r.device] && r.t) ok(r.t <= dead[r.device], 'posthumous ' + t + ' ' + r.id);
for (const m of Object.values(ST.mails)) if (dead[m.device] && m.box === 'sent') ok(m.t <= dead[m.device], 'posthumous mail ' + m.id);
// The 2025 night in order: the group goes up, Sehyun follows on camera, he falls, the group deletes.
const center = Object.fromEntries(rec('convs', 'c_center').msgs.map(m => [m.id, m.t]));
ok(center.roof1 < center.insane && center.insane < '2025-02-15T23:23' && center.deletethat < center.ambulances, 'the rooftop messages bracket the fall');
ok(Object.values(ST.convs).flatMap(c => (c.msgs || []).filter(m => m.f === 'sehyun')).every(m => m.t <= '2025-02-15T23:23'), 'Sehyun’s last message precedes the fall');
// Every statement is dated after the recording it follows, and phones are imaged before their handover.
for (const iv of Object.values(ST.interviews)) {
  const doc = rec('docs', 'd_iv_' + iv.id.replace(/^iv_/, ''));
  const rec0 = Object.values(ST.audio).find(a => a.id === 'a_int_' + ({ jaehyun: 'jaehyun', yoongi: 'yoongi', taehyung: 'tae', hoseok: 'hoseok', mingyu: 'mingyu', jungkook: 'jk' })[iv.id.replace(/^iv_/, '')]);
  if (doc && rec0 && doc.t && rec0.t) ok(doc.t > rec0.t, iv.id + ': the follow-up statement is dated after the first interview');
}

// 7. Older saves keep what they had and never replay a handover.
{
  const old = JSON.parse(JSON.stringify(N.freshState())); old.sequenceRevision = 2;
  Object.assign(old.flags, { 'req:r_last': 1, 'phase:2': 1, 'dev:hoseok': 1, 'req:r_photo': 1, lead_photo_open: 1, lead_photo_reported: 1, 'dev:taehyung': 1, lead_yoongi_open: 1 });
  const store = new Map([['nsfp_save_v2', JSON.stringify(old)]]);
  ctx.localStorage.getItem = k => store.get(k) ?? null;
  ok(N.load() && N.S.sequenceRevision === 5, 'old save loads');
  // The old build opened Yoongi's lead and handed over Taehyung's phone with the photo report: Yoongi stays the one active lead.
  const active = ['photo', 'yoongi', 'tae', 'hoseok'].filter(l => N.has('lead_' + l + '_open') && !N.has('lead_' + l + '_reported'));
  ok(active.join() === 'yoongi' && N.has('hidden_album_open'), 'one active lead after the upgrade: ' + active);
  ok(N.has('dev:taehyung') && N.S.fired.e_tae_phone, 'Taehyung’s phone stays browsable and is never asked for again');
  ok(N.S.chosen.dl_next_1 !== undefined && !N.S.fired.e_next_2, 'Namjoon’s next question is the second one, after Yoongi');
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => !/^e_(next_2|done_yoongi)$/.test(id)).map(id => [id, 1])); N.S.pending = [];
  Object.assign(N.S.flags, { 'heard:a_int_yoongi': 1, 'req:r_yoongi': 1, 'iv:iv_yoongi': 1 }); N.S.reqDone.r_yoongi = 1;
  for (let i = 0; i < 12; i++) { N.checkEvents(); for (const id of Object.keys(N.S.replyDrafts)) N.sendReplyDraft(id, 0); N.S.pending.forEach(p => { p.due = 0; }); N.tick(); }
  ok(N.has('lead_yoongi_reported') && N.S.fired.e_next_2, 'Yoongi concludes, then Namjoon asks what next');
  const shown = rec('dialogues', 'dl_next_2').opts.filter(o => N.okReal(o.req)).map(o => o.lead);
  ok(shown.join() === 'tae,hoseok', 'Taehyung and Hoseok are still the reader’s to choose: ' + shown);
}
{
  // Mid-follow-up with Hoseok on an old build (both later recordings had arrived at once): Hoseok stays active.
  const old = JSON.parse(JSON.stringify(N.freshState())); old.sequenceRevision = 2;
  Object.assign(old.flags, { 'req:r_last': 1, 'req:r_photo': 1, 'req:r_yoongi': 1, lead_photo_open: 1, lead_yoongi_open: 1, 'dev:hoseok': 1, 'dev:taehyung': 1, secondary_recordings_open: 1, 'heard:a_int_hoseok': 1, 'seen:m:c_jh:n13': 1 });
  old.iv = { iv_hoseok: { s: 1, asked: { '0:0': 1 } } };
  ctx.localStorage.getItem = k => k === 'nsfp_save_v2' ? JSON.stringify(old) : null;
  ok(N.load(), 'old mid-interview save loads');
  const active = ['photo', 'yoongi', 'tae', 'hoseok'].filter(l => N.has('lead_' + l + '_open') && !N.has('lead_' + l + '_reported'));
  ok(active.join() === 'hoseok' && N.S.reqDone.r_hoseok && N.okReal(rec('interviews', 'iv_hoseok').req), 'the interview in progress stays open: ' + active);
  ok(N.S.chosen.dl_next_2 !== undefined && !N.S.fired.e_next_3, 'after Hoseok, Namjoon names the last lead');
}
// Second round from an old save (review of #173, P1). The old release interviewed Mingyu, then handed both witness phones
// over at once (e_witness_phones). Both phones stay; exactly one unfinished lead is active; the other is reached and finished
// through Namjoon's "That leaves the other one"; no handover or question is replayed.
{
  const late = { 'req:r_last': 1, 'req:r_photo': 1, 'req:r_yoongi': 1, 'req:r_alibi': 1, 'req:r_sehyun': 1, 'req:r_inst': 1, 'req:r_social': 1, footage_delivered: 1, 'view:d_cctv_2025': 1,
    'iv:iv_jaehyun': 1, 'iv:iv_yoongi': 1, 'iv:iv_taehyung': 1, 'iv:iv_hoseok': 1, 'iv:iv_mingyu': 1, 'heard:a_int_mingyu': 1, 'dev:taehyung': 1, 'dev:hoseok': 1, 'phase:6': 1, 'ev:e_witness_phones': 1,
    'view:d_access_log': 1, 'heard:a_int_kang': 1, 'heard:a_int_hoseok': 1, 'heard:a_int_tae': 1, 'heard:a_int_jk': 1, 'heard:a_int_yoongi': 1, 'heard:a_int_jaehyun': 1 };
  const reqs = ['r_last', 'r_photo', 'r_yoongi', 'r_alibi', 'r_sehyun', 'r_inst', 'r_social'];
  const upgrade = (flags, extra = {}) => {
    const old = JSON.parse(JSON.stringify(N.freshState())); old.sequenceRevision = 2;
    Object.assign(old.flags, late, flags); for (const r of reqs) old.reqDone[r] = 1; old.fired.e_witness_phones = 1; Object.assign(old, extra);
    ctx.localStorage.getItem = k => k === 'nsfp_save_v2' ? JSON.stringify(old) : null;
    ok(N.load() && N.S.sequenceRevision === 5, 'old second-round save loads');
  };
  const active = () => ['jae', 'mingyu'].filter(l => N.has('lead_' + l + '_open') && !N.has('lead_' + l + '_reported'));
  const settle = () => { for (let i = 0; i < 14; i++) { N.checkEvents(); for (const id of Object.keys(N.S.replyDrafts)) N.sendReplyDraft(id, 0); N.S.pending.forEach(p => { p.due = 0; }); N.tick(); } };
  const thread = () => (N.S.threads.namjoon || []).map(m => m.id || m.x);
  const finishJae = () => { Object.assign(N.S.flags, { 'in:jaehyun': 1, 'seen:m:c_lx_squad:lx_sq_wait': 1 }); N.S.reqDone.r_jae_night = 1; N.runActions(rec('requests', 'r_jae_night').success, 'req:r_jae_night'); N.flag('req:r_jae_night'); settle(); };
  const finishMingyu = () => { N.S.flags['seen:m:c_jimin_mingyu:mot_m4'] = 1; ok(N.okReal(rec('requests', 'r_mingyu').req), 'Mingyu’s report is reachable'); N.S.reqDone.r_mingyu = 1; N.runActions(rec('requests', 'r_mingyu').success, 'req:r_mingyu'); N.flag('req:r_mingyu'); settle(); };

  // 1. Both phones handed over and Mingyu interviewed, neither new report filed.
  upgrade({ 'dev:jaehyun': 1, 'dev:mingyu': 1 });
  ok(active().join() === 'jae', 'exactly one active second-round lead after the upgrade (Jaehyun): ' + active());
  ok(N.has('dev:jaehyun') && N.has('dev:mingyu') && N.has('iv:iv_mingyu'), 'both phones and Mingyu’s interview are kept');
  ok(N.S.fired.e_mingyu_phone && N.S.fired.e_footage_three && N.S.chosen.dl_round2 !== undefined && !N.okReal(rec('dialogues', 'dl_round2').req), 'no handover, footage question or first choice is replayed');
  ok(!N.okReal(rec('requests', 'r_mingyu').req), 'Mingyu’s report waits for his lead');
  let before = thread().length;
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => !/^e_(round2_next(_jae)?|y_alibi)$/.test(id)).map(id => [id, 1])); N.S.pending = [];
  settle();
  ok(thread().length === before, 'loading the old save sends nothing');
  finishJae();
  ok(N.has('lead_jae_reported') && N.S.fired.e_round2_next, 'Jaehyun concludes, then Namjoon names the other one');
  const left = rec('dialogues', 'dl_round2_next').opts.filter(o => N.okReal(o.req)).map(o => o.lead);
  ok(left.join() === 'mingyu' && N.okReal(rec('dialogues', 'dl_round2_next').req), 'only Mingyu is left to name: ' + left);
  N.choose('dl_round2_next', rec('dialogues', 'dl_round2_next').opts.findIndex(o => o.lead === 'mingyu')); settle();
  ok(active().join() === 'mingyu' && !N.S.pending.some(p => p.a.device), 'Mingyu’s lead opens without handing his phone over again');
  finishMingyu();
  ok(N.has('lead_mingyu_reported') && N.okReal(rec('requests', 'r_contra').req), 'both reports filed: the cross-check opens ' + JSON.stringify(rec('requests', 'r_contra').req.filter(f => !N.okReal([f]))));

  // 2. Jaehyun's (optional, old) report already filed, cross-check not yet: Mingyu is the one active lead.
  upgrade({ 'dev:jaehyun': 1, 'dev:mingyu': 1, 'in:jaehyun': 1, 'req:r_jae_night': 1 }, { reqDone: Object.fromEntries([...reqs, 'r_jae_night'].map(r => [r, 1])) });
  ok(N.has('lead_jae_reported') && active().join() === 'mingyu', 'Jaehyun concluded, Mingyu active: ' + active());
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => !/^e_(round2_next(_jae)?|y_alibi)$/.test(id)).map(id => [id, 1])); N.S.pending = [];
  finishMingyu();
  ok(N.okReal(rec('requests', 'r_contra').req), 'and the cross-check opens after his report');

  // 2b. Mid-way through Mingyu's follow-up with both phones in the case: Mingyu stays active; Jaehyun comes next without a second handover.
  upgrade({ 'dev:jaehyun': 1, 'dev:mingyu': 1, 'in:mingyu': 1, 'iv:iv_mingyu': 0 }, { iv: { iv_mingyu: { s: 1, asked: { '0:0': 1 } } } });
  delete N.S.flags['iv:iv_mingyu'];
  ok(active().join() === 'mingyu', 'the interview under way keeps Mingyu active: ' + active());
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => !/^e_(round2_next(_jae)?|y_alibi)$/.test(id)).map(id => [id, 1])); N.S.pending = [];
  N.flag('iv:iv_mingyu'); finishMingyu();
  const jaeNext = rec('dialogues', 'dl_round2_next').opts.map((o, i) => [o, i]).filter(([o]) => N.okReal(o.req));
  ok(jaeNext.length === 1 && jaeNext[0][0].lead === 'jae' && !jaeNext[0][0].then.some(a => a.device), 'Jaehyun is named next, and his phone is not handed over again');
  before = (N.S.threads.namjoon || []).length;
  N.choose('dl_round2_next', jaeNext[0][1]); settle();
  ok(active().join() === 'jae' && !(N.S.threads.namjoon || []).slice(before).some(m => /father/.test(m.x || '')), 'no second consent message');
  finishJae();
  ok(N.okReal(rec('requests', 'r_contra').req), 'the cross-check opens after both');

  // 3. The old handover fired but its phone deliveries were still queued when the reader left.
  const queued = [{ a: { d: 1, device: 'jaehyun', x: 'Lee Jaehyun’s iPhone: limited extraction added to the case.' }, due: 1, src: 'e_witness_phones' },
    { a: { d: 2, device: 'mingyu', x: 'Kim Mingyu’s iPhone: limited extraction added to the case.' }, due: 2, src: 'e_witness_phones' }];
  upgrade({}, { pending: queued });
  ok(active().join() === 'jae' && N.S.fired.e_mingyu_phone, 'queued phones count as handed over: one active lead, no second request for Mingyu’s phone');
  N.S.fired = Object.fromEntries(Object.keys(ST.events).filter(id => !/^e_(round2_next(_jae)?|y_alibi)$/.test(id)).map(id => [id, 1]));
  settle();
  ok(N.has('dev:jaehyun') && N.has('dev:mingyu') && active().join() === 'jae', 'the queued deliveries land once and change nothing else');
}
console.log('PASS: investigation flow, ' + checks + ' checks: one active lead, staged steps, flagged clues inert, sourced knowledge, no repeats, fictional clocks, old saves.');
