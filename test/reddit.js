/* Reddit contract and privacy checks. Run after building the release and Studio. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const story = require('./story.plain.json');
const clauses = req => [].concat(req || []).map(group => group.split('|'));
const gates = (post, reply) => [...clauses(post.req), ...clauses(reply?.req)];
const privateFields = new Set(['rel', 'verifiedBy', 'disprovedBy', 'authorNote']);
const flair = new Set(['News', 'Discussion', 'Theory', 'Megathread', 'Mod']);
const keyPrefix = /^(?:(?:saved|seen|view):)?rposts:/;
const formatTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const phone = 'seokjin_work';
const posts = Object.values(story.rposts);

assert.deepEqual(Object.values(story.devices).filter(device => device.apps.includes('reddit')).map(device => device.id), [phone]);
assert.ok(story.devices[phone].home.flat().includes('reddit'));
assert.equal(story.reddit.main.name, 'WhatHappenedToJimin');
assert.match(story.reddit.main.name, /^[A-Za-z0-9_]{3,21}$/);
assert.ok(story.reddit.main.description && story.reddit.main.fr.description);
assert.equal(story.reddit.main.rules.length, story.reddit.main.fr.rules.length);
for (const post of posts) {
  assert.ok(post.title && post.fr?.title && flair.has(post.flair), post.id);
  assert.ok(post.cites?.length, post.id + ' missing public sources');
  const replies = new Map((post.comments || []).map(reply => [reply.id, reply]));
  assert.equal(replies.size, (post.comments || []).length, post.id + ' duplicate comment ID');
  for (const row of [post, ...replies.values()]) {
    assert.ok(row.by && row.body && row.fr?.body && formatTime.test(row.t), row.id);
    const req = gates(post, row === post ? null : row);
    for (const citation of row.cites || []) {
      assert.match(citation, /^web:[a-z0-9_]+$/);
      const source = story.web[citation.slice(4)];
      // A hidden page (found only by an exact Safari search) can be cited only behind its own search gate, checked just below.
      assert.ok(source && (!source.hidden || source.req) && source.t <= row.t, `${row.id}: citation unavailable at publication`);
      for (const clause of clauses(source.req)) {
        assert.ok(req.some(group => group.every(flag => clause.includes(flag))), `${row.id}: publication gate must imply source gate`);
      }
    }
    if (row === post) continue;
    assert.ok(post.t <= row.t, row.id + ' is older than its post');
    const seen = new Set([row.id]);
    for (let parent = row.parent; parent; parent = replies.get(parent).parent) {
      assert.ok(replies.has(parent) && !seen.has(parent), row.id + ' has an invalid reply chain');
      assert.ok(replies.get(parent).t <= row.t, row.id + ' predates a parent');
      seen.add(parent);
    }
  }
}
function scan(value, reject) {
  if (!value || typeof value !== 'object') { reject(null, value); return; }
  for (const [field, child] of Object.entries(value)) {
    reject(field, child);
    scan(child, reject);
  }
}
for (const table of ['requests', 'events', 'interviews', 'deduction', 'dialogues', 'hints', 'board']) {
  scan(story[table], (_, value) => assert.ok(typeof value !== 'string' || !keyPrefix.test(value), table + ' requires Reddit evidence'));
}
const ctx = { console, Date, Intl, atob, btoa, TextDecoder, TextEncoder, setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, localStorage: { getItem: () => null } };
ctx.window = ctx;
vm.createContext(ctx);
for (const file of ['util', 'core']) vm.runInContext(fs.readFileSync(`src/${file}.js`, 'utf8'), ctx);
const NS = ctx.NS;
function decoded(path) {
  const payload = fs.readFileSync(path, 'utf8').match(/<script id="ns-story-rows">([\s\S]*?)<\/script>/)[1];
  vm.runInContext(payload, ctx);
  return NS.decodeStory(ctx.NS_STORY_ROWS);
}
NS.BASE = decoded('_site/index.html');
NS.mergeStory();
const writer = decoded('studio.html');
scan(NS.BASE.rposts, field => assert.ok(!privateFields.has(field), 'Public build contains Writer-only Reddit field ' + field));
assert.deepEqual(JSON.parse(JSON.stringify(writer.rposts)), story.rposts);
NS.language = () => 'en';
NS.apps = {};
let route;
NS.ui = { go: data => { route = data; }, toast() {} };
NS.openItem = () => {};
vm.runInContext(fs.readFileSync('src/app-reddit.js', 'utf8'), ctx);
function checkpoint(t, flags = {}) {
  NS.S = NS.freshState();
  NS.S.clock = { t, at: Date.now() };
  NS.S.flags = flags;
  NS.S.dev[phone] = { unlocked: true };
}
checkpoint('2026-02-11T14:14');
assert.deepEqual(posts.filter(post => NS.itemInfo('rposts:' + post.id)).map(post => post.id), ['rp_first_reports', 'rp_school_statement']);
const id = 'rposts:rp_first_reports';
const before = JSON.stringify(NS.S.flags);
assert.equal(NS.saveItem(id), true);
assert.equal(JSON.stringify(NS.S.flags), before);
NS.openItem(id);
assert.equal(route.dev, phone);
assert.equal(route.app, 'reddit');
NS.S.dev[phone].unlocked = false;
assert.equal(NS.itemInfo(id), null);
checkpoint('2026-02-11T15:01');
assert.equal(NS.itemInfo('rposts:rp_hall_a_update'), null);
checkpoint('2026-02-11T15:02');
assert.ok(NS.itemInfo('rposts:rp_hall_a_update'));
assert.equal(NS.itemInfo('rposts:rp_hall_a_update:hall_a_query'), null);
checkpoint('2026-02-13T23:10');
assert.ok(NS.itemInfo('rposts:rp_camera_gap'));
assert.ok(NS.itemInfo('rposts:rp_photo_correction'));
assert.equal(NS.itemInfo('rposts:rp_footage_report'), null);
// The 2025 thread follows the player's own Safari search AND article view.
assert.equal(NS.itemInfo('rposts:rp_2025_student'), null);
checkpoint('2026-02-13T23:10', { 'search:hanseong fall': 1 });
assert.equal(NS.itemInfo('rposts:rp_2025_student'), null, 'searching alone must not reveal the older case discussion');
assert.equal(NS.itemInfo('rposts:rp_bamboo_board:bamboo_0861'), null);
assert.equal(NS.itemInfo('rposts:rp_bamboo_board:bamboo_archive_push'), null);
checkpoint('2026-02-13T23:10', { 'search:hanseong fall': 1, 'view:w_courier_2025': 1, 'view:w_bamboo': 1 });
assert.ok(NS.itemInfo('rposts:rp_2025_student'));
assert.ok(NS.itemInfo('rposts:rp_2025_student:y2025_pattern_push3'));
assert.ok(NS.itemInfo('rposts:rp_bamboo_board:bamboo_0861'));
assert.ok(NS.itemInfo('rposts:rp_bamboo_board:bamboo_archive_push'));
assert.equal(NS.itemInfo('rposts:rp_2025_student:y2025_statement'), null);
checkpoint('2026-02-13T23:10', { 'search:sehyun': 1, 'view:w_courier_2025': 1 });
assert.ok(NS.itemInfo('rposts:rp_2025_student:y2025_statement'));
assert.equal(NS.itemInfo('rposts:rp_camera_gap:camera_notice_push'), null);
checkpoint('2026-02-13T23:10', { 'view:w_hanseong_facilities': 1 });
assert.ok(NS.itemInfo('rposts:rp_camera_gap:camera_notice_push'));
assert.ok(NS.itemInfo('rposts:rp_camera_gap:camera_notice_push_r'));
// Persuasive wrong theories stay savable; their later corrections wait for their sources.
assert.ok(NS.itemInfo('rposts:rp_camera_gap:camera_homepage'));
assert.equal(NS.itemInfo('rposts:rp_camera_gap:camera_revisit'), null);
assert.equal(NS.itemInfo('rposts:rp_politics:politics_wrong_alt'), null);
checkpoint('2026-03-16T08:17', { epi1: 1, 'ending:canon': 1 });
assert.equal(NS.itemInfo('rposts:rp_footage_report'), null);
checkpoint('2026-03-16T08:20', { epi1: 1, 'ending:canon': 1 });
assert.ok(NS.itemInfo('rposts:rp_footage_report:footage_source'));
assert.equal(NS.itemInfo('rposts:rp_school_review'), null);
checkpoint('2026-09-14T22:00', { epi1: 1, 'ending:canon': 1 });
assert.ok(NS.itemInfo('rposts:rp_resignation'));
assert.ok(NS.itemInfo('rposts:rp_school_review'));
assert.ok(NS.itemInfo('rposts:rp_memorial_plaque'));
assert.equal(NS.itemInfo('rposts:rp_october_trial'), null);
assert.equal(NS.itemInfo('rposts:rp_arrest'), null);
checkpoint('2026-09-14T22:00', { epiA1: 1, 'ending:alt': 1 });
assert.ok(NS.itemInfo('rposts:rp_arrest'));
assert.ok(NS.itemInfo('rposts:rp_footage_report'));
assert.ok(NS.itemInfo('rposts:rp_school_review'));
assert.ok(NS.itemInfo('rposts:rp_october_trial'));
assert.equal(NS.itemInfo('rposts:rp_memorial_plaque'), null);
assert.equal(NS.itemInfo('rposts:rp_resignation'), null);
// Comment navigation must never move the outer phone or browser viewport.
checkpoint('2026-02-11T14:14');
NS.S.redditNotice = true;
const target = { getBoundingClientRect: () => ({ top: 200, height: 100 }), scrollIntoView() { throw new Error('outer viewport scroll'); } };
const scroll = { scrollTop: 30, clientHeight: 400, contains: item => item === target, getBoundingClientRect: () => ({ top: 45 }) };
const view = { querySelector: selector => selector === '.rd-scroll' ? scroll : selector === '[data-rd-thread]' ? target : null };
const jumpRoute = { v: 'post', id: 'rp_first_reports', toComments: true };
NS.apps.reddit.after(view, jumpRoute, { devId: phone });
assert.equal(scroll.scrollTop, 185);
scroll.scrollTop = 90;
NS.apps.reddit.after(view, jumpRoute, { devId: phone });
assert.equal(scroll.scrollTop, 90, 'rerender must not repeat the comment jump');
// Voting must not rebuild the phone or lose the current scroll position.
const buttons = [1, -1].map(value => ({ dataset: { vote: String(value) }, setAttribute(name, state) { this[name] = state; } }));
const score = { textContent: '' };
const voteEl = { dataset: { k: id, vote: '1' }, closest: () => ({ querySelectorAll: () => buttons, querySelector: () => score }) };
NS.ui.rerender = () => { throw new Error('vote caused full rerender'); };
NS.apps.reddit.act.rdVote(voteEl);
assert.equal(NS.S.redditVotes[id], 1);
assert.equal(buttons[0]['aria-pressed'], 'true');
assert.equal(buttons[1]['aria-pressed'], 'false');
assert.equal(score.textContent, new Intl.NumberFormat('en', { notation: 'compact' }).format((NS.itemInfo(id).rec.score ?? 0) + 1));
NS.apps.reddit.act.rdVote(voteEl);
assert.equal(NS.S.redditVotes[id], undefined);
assert.equal(buttons[0]['aria-pressed'], 'false');
console.log('PASS Reddit scroll isolation and in-place votes.');
console.log('PASS Reddit public-source timing, branch isolation, optional saves, ownership and Writer privacy.');
