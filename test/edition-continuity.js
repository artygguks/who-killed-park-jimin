'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const story = require('./story.plain.json');
const project = require('../src/reader-release');
const publicStory = project(story);
const ctx = { window: {}, Date, JSON, Set, Map, setTimeout: () => 0, clearTimeout() {}, setInterval() {}, console };
for (const name of ['util', 'core', 'locale-data', 'edition-fr']) vm.runInNewContext(fs.readFileSync('src/'+name+'.js','utf8'),ctx);
const N = ctx.window.NS;
// The French a reader sees: the legacy dictionary, then the field catalogue for the current English.
const fr = Object.assign(Object.create(null),ctx.window.NS_LOCALES.fr,Object.fromEntries(Object.values(require("../localization/catalog.cjs").compile(Object.fromEntries(Object.keys(require("../content/lib").story).map(t=>[t,story[t]||{}]))).entries).filter(e=>e[1]).map(e=>[e[0],e[1]])));
N.BASE = publicStory; N.mergeStory(); N.S = N.freshState();
// Exercise the real document renderer, not just the filing timestamp.
ctx.document = {addEventListener() {}};
ctx.window.addEventListener = () => {};
N.ui = {actions:{}}; N.apps = {};
N.h = {nav:()=>'', empty:x=>x, lp:()=>'', icbtn:()=>'', photoUrl:()=>''};
vm.runInNewContext(fs.readFileSync('src/apps.js','utf8'),ctx);
N.docLocked = id => {const d=N.rec('docs',id);return !!(d?.req&&!N.okReal(d.req));};
const renderStatement = (id,dev,back='Case Files') => N.docView({v:'doc',id},{devId:dev},back);
// Multiple photos in one Instagram story must produce separate, ordered frames,
 // while all frames retain the original evidence ID and text-only stories still work.
const frameStory = {id:'sample-story',imgs:['a','b','c'],x:'caption'};
const frames = N.storySlides([frameStory,{id:'text-story',x:'text only'}]);
assert.equal(JSON.stringify(frames.map(f=>[f.story.id,f.photo,f.index])),JSON.stringify([
  ['sample-story','a',0],['sample-story','b',1],['sample-story','c',2],['text-story',null,0]
]));
assert.equal(frames[1].story,frameStory);
const readable = html => html.includes('class="docwrap"') && !html.includes('Document unavailable');

function find(key) {
  const [table,id,sub]=key.split(':');
  return table === 'm' ? story.convs[id]?.msgs.find(m => m.id === sub) : story[table]?.[id];
}
for (const iv of Object.values(publicStory.interviews)) {
  const source = story.interviews[iv.id];
  assert.equal(story.docs[iv.doc].filedBy,iv.id);
  for (const add of source.addenda) {
    assert.equal(add.sources.length, 2);
    assert(!add.sources[0].some(k=>add.sources[1].includes(k)));
    for (const key of add.sources.flat()) assert(find(key),iv.id+' missing '+key);
  }
  for(const s of source.steps.filter(s=>s.type==='press')) {
    const choices=s.challenge.rounds.flat();
    for(const choice of choices) assert(fr[choice.label], 'Untranslated option '+choice.label);
  }
  // An early completed statement can be read on the minute at which its flag is filed.
  N.setClock('2026-02-13T15:10');
  for(const dev of Object.keys(publicStory.devices))assert(!readable(renderStatement(iv.doc,dev)),iv.id+' visible before filing on '+dev);
  N.flag('iv:'+iv.id);
  for(const dev of Object.keys(publicStory.devices))assert(readable(renderStatement(iv.doc,dev)),iv.id+' unavailable on '+dev);
  N.setClock('2026-02-11T14:14');
  assert(readable(renderStatement(iv.doc,N.mainDev())),iv.id+' disappeared after case-clock rollback');
  assert(!readable(renderStatement(iv.doc,'jimin','Files')),iv.id+' leaked into private Files');
  assert.equal(N.rec('docs',iv.doc).t,'2026-02-13T15:10');
  N.setClock('2026-03-14T00:02');
  assert.equal(N.list('docs').find(d=>d.id===iv.doc).t,'2026-02-13T15:10');
}
// Four optional suspect-motive chains use genuinely separate, pre-death records.
for (const [id,addendum,note] of [
  ['iv_hoseok','recommendation','n_h_motive'],
  ['iv_yoongi','blackmail','n_j_motive_y'],
  ['iv_jaehyun','account_pressure','n_jae_motive'],
  ['iv_mingyu','coach_pressure','n_mg_motive']
]) {
  const iv=publicStory.interviews[id], extra=iv.addenda.find(a=>a.id===addendum);
  assert(extra && extra.sources.length===2, id+' missing motive confrontation');
  assert(extra.sources[0].every(key=>key.startsWith('m:') && find(key).t<'2026-02-10T20:47'),id+' missing contemporary dispute');
  assert(extra.sources[1].includes('notes:'+note) && find('notes:'+note).t<'2026-02-10T20:47',id+' missing independent note');
  assert(fr[extra.q] && extra.lines.every(l=>fr[l.x]),id+' missing French confrontation');
  assert(!iv.req.join(' ').includes('mot_')&&!iv.req.join(' ').includes(note),id+' optional motive must not become an interview unlock requirement');
}
const required = Object.values(publicStory.interviews).filter(i=>!i.optional);
assert.equal(required.length,5);
for(const i of Object.values(publicStory.interviews))assert.equal(publicStory.requests.r_contra.req.includes('iv:'+i.id),!i.optional);
const draft=structuredClone(story);
draft.interviews.iv_kang.steps[1].accept=['notes:n_life_jaehyun'];
assert(project(draft).interviews.iv_kang.req.some(v=>v.includes('saved:notes:n_life_jaehyun')),'Writer exhibit must generate its own discovery gate');

const split = {me:'namjoon',chatFull:'First. Second.',chatCount:2};
const group = N.prepareReplies([
  {...split,id:'statement__p1',chatIndex:0,x:'First'},
  {...split,id:'statement',chatIndex:1,chatFinal:true,x:'Second',flag:'statement_sent'},
  {me:'namjoon',id:'next',x:'New message.'}
],'older-save')[0].offerReply;
assert(group.line.confirmed && group.rest[0].confirmed);
assert.equal(group.rest[0].flag,'statement_sent');assert(!group.rest[1].confirmed);
assert.equal(N.prepareReplies(group.rest,'older-save')[1].offerReply.line.id,'next');
const different = N.prepareReplies([{...split,id:'one__p1',chatIndex:0},{...split,id:'two',chatIndex:1,chatFinal:true}],'old')[0].offerReply;
assert(!different.rest[0].confirmed,'a repeated phrase in a different authored message needs its own tap');

assert(!N.timeOk('2026-02-11T14:15','jimin'));
assert(N.timeOk('2026-02-11T14:14','jimin'));
assert(!Object.hasOwn(story.web.w_hanseong_peer.hist||{},'sehyun'));
assert.equal(Object.values(story.posts).filter(p=>p.by==='pf_sehyun').sort((a,b)=>a.t.localeCompare(b.t)).at(-1).id,'po_s5');
assert.equal(story.mails.ml_nj_records.req,'ending:canon');
assert(story.mails.ml_nj_records.t>'2026-03-13T23:58');
const review=story.events.e_epi1.do;
const newsIndex=review.findIndex(a=>a.notify?.go?.r?.id==='w_hanseong_review');
assert(review.slice(0,newsIndex).filter(a=>a.clock).at(-1).clock>=story.web.w_hanseong_review.t);
assert(!N.requestProof(story.requests.r_contra,['t:t_alone','docs:d_access_log']).ok);
assert(N.requestProof(story.requests.r_contra,['t:t_alone','docs:d_stmt_librarian']).ok);
assert(!N.requestProof(story.requests.r_night,['docs:d_guard2','web:w_hanseong_lib']).ok);
for(const [id,d] of Object.entries(story.devices)){
  for(const c of Object.values(story.convs).filter(c=>c.devices.includes(id)))assert(d.apps.includes(c.app||'messages'),id+' cannot open '+c.id);
}
console.log('Verified source pairs, source dates, filed statements, seven interview gates, Writer branching and consent of migrated messages.');
