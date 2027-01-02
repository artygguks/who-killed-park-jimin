'use strict';
// Yoongi's blackmail arc (#112): suspicion comes before the alibi, the motive lead stays optional,
// every source exists, and the People card switches from claim to confirmation.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx={console,setTimeout:()=>0,clearTimeout:()=>0,setInterval:()=>0,Date,JSON,Math,encodeURIComponent,decodeURIComponent,escape,unescape,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx; ctx.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
vm.createContext(ctx);
for(const f of ['util.js','core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'),ctx,{filename:f});
const NS=ctx.NS; NS.BASE=JSON.parse(fs.readFileSync(path.join(__dirname,'story.plain.json'),'utf8')); NS.mergeStory(); NS.S=NS.freshState();
const ST=NS.ST;
global.window={NS_LOCALES:{fr:{}}}; require('../src/locale-data.js'); require('../src/edition-fr.js');
// Match the Reader's runtime dictionary, including author-approved story overrides.
const fr=Object.assign(Object.create(null),global.window.NS_LOCALES.fr,ST.meta.main.frenchEdits||{});
const find=key=>{const [t,id,sub]=key.split(':');return t==='m'?ST.convs[id]?.msgs.find(m=>m.id===sub):ST[t]?.[id];};

// 1. Optional: nothing required depends on the motive lead; the alibi does not depend on it either.
const r=ST.requests.r_y_motive; assert.ok(r,'r_y_motive missing');
for(const x of Object.values(ST.requests)) assert.ok(!JSON.stringify(x.req||'').includes('r_y_motive'),x.id+' must not require the optional Yoongi lead');
assert.ok(!JSON.stringify(ST.interviews.iv_yoongi.req).includes('y_'),'follow-up must not need the new evidence');
// The alibi comes back while the second round is under way: Yoongi is revisited, not closed early.
assert.deepEqual(ST.events.e_y_alibi.when,['req:r_yoongi','req:r_social','phase:6','lead_jae_reported|lead_mingyu_reported']);
// 2. Every source exists, and the blackmail predates the death.
for(const g of r.groups) for(const k of g.any) assert.ok(find(k),'missing '+k);
for(const a of ST.interviews.iv_yoongi.addenda) for(const k of a.sources.flat()) assert.ok(find(k),a.id+' missing '+k);
for(const k of r.groups[0].any) assert.ok((find(k).t||'')<'2026-02-10T20:47','leverage must predate the death: '+k);
assert.equal(ST.photos.p_j_y_shot1.hidden,true);
// 3. Suspicion first, clearance later, in both endings.
for(const ending of ['canon','alt']){
  const res=NS.solve({path:ending});
  assert.ok(res.flags['ev:e_y_alibi'],ending+': the alibi never arrived');
  assert.ok(res.flags['ending:'+ending],ending+': ending not reached');
  const alibi=res.seenAt['docs/d_yoongi_alibi'];
  assert.ok(res.seen['convs/c_yoongi']&&res.seenAt['photos/p_j_y_shot1'],ending+': the leverage and the 10 Feb texts must be reachable');
  assert.ok(res.seenAt['photos/p_j_y_shot1']<alibi,ending+': leverage must surface before the alibi');
  assert.ok(res.flags['req:r_y_motive'],ending+': the optional motive lead cannot be completed');
  assert.ok(String(alibi)>='2026-02-21T02:58',ending+': alibi confirmed before the footage turns the case ('+alibi+')');
}
// 4. People card: claim until the event, confirmation after.
const lines=ST.poi.poi_yoongi.lines.filter(l=>l.k==='Whereabouts, 10 Feb');
assert.equal(lines.length,2);
NS.S=NS.freshState(); NS.S.flags['heard:a_int_yoongi']=1;
assert.deepEqual(lines.map(l=>NS.ok(l.req)),[true,false]);
NS.S.flags['ev:e_y_alibi']=1;
assert.deepEqual(lines.map(l=>NS.ok(l.req)),[true,false]);
NS.S.flags['view:d_yoongi_alibi']=1;
assert.deepEqual(lines.map(l=>NS.ok(l.req)),[false,true]);
// 5. French for every new line the player can read.
const strings=[r.title,r.ask,r.brief,...r.groups.map(g=>g.label),...r.success.map(s=>s.x),...ST.events.e_y_alibi.do.map(s=>s.x),
  ST.docs.d_yoongi_alibi.title,ST.docs.d_yoongi_alibi.body,ST.photos.p_j_y_shot1.alt,ST.photos.p_y_frame.alt,
  ...ST.interviews.iv_yoongi.addenda.flatMap(a=>[a.q,...a.lines.map(l=>l.x)]),
  ...ST.poi.poi_yoongi.lines.map(l=>l.x),...ST.hints.h_y_motive.steps,
  ...['c_yoongi','c_hy','c_jh','c_ty'].flatMap(c=>ST.convs[c].msgs.filter(m=>m.id.startsWith('y_')&&m.x).map(m=>m.x))];
// A line can be translated in the localisation catalogue (by field) or in the older dictionary (by text).
const catalogued=new Map(Object.values(require('../localization/catalog.cjs').compile(ST).entries).map(([en,french])=>[en,french]));
for(const s of strings) assert.ok(fr[s]||catalogued.get(s),'Untranslated: '+s.slice(0,80));
// 6. Sehyun's surname: Choi everywhere the player can read; the planned change only in the registry.
const blob=JSON.stringify(ST);
assert.ok(!/Kim Sehyun|김세현/.test(blob),'old surname remains in the story');
for(const [t,recs] of Object.entries(ST)) for(const [id,rec] of Object.entries(recs||{})){
  if(t==='bible'||(t==='docs'&&id==='d_registry')||t==='meta')continue;
  assert.ok(!/surname change|take his mother’s surname|changer de nom/i.test(JSON.stringify(rec)),t+'/'+id+' reveals the planned surname change');
}
assert.ok(!Object.entries(fr).some(([k,v])=>/Kim Sehyun|김세현/.test(k+v)),'old surname remains in French');
// 7. Supplement colours (Astra's review of #113): orange → green → used, one rule with the Interview Room.
{
  const k='m:c_ty:y_t3', partner='m:c_hy:y_h3', iv=ST.interviews.iv_yoongi, a=iv.addenda.find(x=>x.id==='y_future');
  assert.ok(a.sources[1].includes(k)&&a.sources[0].includes(partner));
  for(const x of Object.values(ST.requests)) assert.ok(!NS.requestAccepts(x,k),'pick an exhibit used only by the supplement');
  NS.S=NS.freshState();
  const save=key=>{NS.S.savedOrder.push(key);NS.S.flags['saved:'+key]=1;};
  for(const f of ['heard:a_int_yoongi','phase:2','in:hoseok']) NS.S.flags[f]=1;
  save(k);
  assert.equal(NS.evidenceStatus(k),'orange','before the follow-up');
  NS.S.flags['iv:iv_yoongi']=1; NS.S.iv.iv_yoongi={s:2,done:true,addenda:{},broke:{}};
  assert.equal(NS.evidenceStatus(k),'orange','partner source still missing');
  assert.equal(NS.addendumReady(iv,a),false);
  save(partner);
  assert.equal(NS.evidenceStatus(k),'green','pair complete, session closed');
  assert.equal(NS.addendumReady(iv,a),true);
  NS.S.iv.iv_yoongi.done=false;
  assert.equal(NS.evidenceStatus(k),'orange','reopened session: not usable until it closes');
  NS.S.iv.iv_yoongi.done=true; NS.S.iv.iv_yoongi.addenda.y_future=true; NS.markEvidenceUsed(k,'iv:iv_yoongi:y_future');
  assert.equal(NS.evidenceStatus(k),'used','after the supplement');
  assert.equal(NS.addendumReady(iv,a),false);
  // An exhibit that an open lead accepts keeps the lead's colour.
  NS.S.flags['req:r_yoongi']=1;
  assert.equal(NS.evidenceStatus('m:c_ty:y_t4'),'green');
}
// 8. The rewritten recording carries checkable lies; the evidence answers them. Mingyu's exchange names no stranger.
{
  const said=ST.audio.a_int_yoongi.lines.map(l=>l.x).join(' ');
  for(const lie of ["We weren't in touch much after I graduated.","I didn't hear from him and I didn't message him.","What people brought isn't my business."]) assert.ok(said.includes(lie),'recording lost: '+lie);
  assert.ok(said.includes("I didn't drive anywhere"),'the alibi claim must stay in the recording');
  const after=ST.convs.c_yoongi.msgs.filter(m=>m.t>'2026-02-07T18:00'&&m.t<'2026-02-11');
  assert.ok(after.some(m=>m.f==='yoongi')&&after.some(m=>m.f==='jimin'),'contact after Saturday must exist on both sides');
  assert.ok(!ST.requests.r_yoongi.groups[0].any.includes('audio:a_int_yoongi'),'the recording no longer admits supplying');
  assert.ok(!JSON.stringify(ST.convs.c_jimin_mingyu).includes('some kid'),'unexplained person in Mingyu’s exchange');
  assert.ok(ST.characters.counselor,'Ms Ahn must be an existing character');
}
// 9. Seokjin's calendars don't announce the murder date: the stale day off is Wednesday; only the rota exchange shows the swap.
for(const id of ['ev_sjw_off','ev_sj_off']) assert.equal(ST.cal[id].start.slice(0,10),'2026-02-11',id+' must stay on the pre-swap day');
assert.ok(!/tuesday/i.test(ST.cal.ev_desk_rota.notes||''),'the rota pickup must not name the day');
assert.ok(ST.convs.c_sjw_chief.msgs.some(m=>m.id==='extra_rota'&&m.t.startsWith('2026-02-10')),'the swap must still be discoverable on the 10th');
console.log('Yoongi arc: optional motive, suspicion before alibi in both endings, card switch, French, Choi surname supplement colours, recording lies Mingyu’s exchange and Seokjin’s calendar passed.');
