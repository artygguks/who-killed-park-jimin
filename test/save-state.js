/* Focused save lifecycle regression tests (source engine, no browser or story payload required). */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const store=new Map(), timers=new Map(), events={}, documentEvents={};
let now=Date.UTC(2026,1,11,14,14), nextTimer=0;
class Clock extends Date { static now(){return now;} }
const ctx={console,Date:Clock,setTimeout(fn){const id=++nextTimer;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},setInterval(){return 0;},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  addEventListener:(k,fn)=>{events[k]=fn;},document:{visibilityState:'visible',addEventListener:(k,fn)=>{documentEvents[k]=fn;}},
  btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['util.js','core.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'),ctx,{filename:f});
const N=ctx.NS, key='nsfp_save_v2', read=()=>JSON.parse(store.get(key));
N.BASE={meta:{main:{startDevice:'seokjin_work',caseStart:'2026-02-11T14:14'}}};N.mergeStory();
assert.equal(N.load(),false);
N.S.flags.introDone=1;N.S.pending.push({src:'e_start',i:0,a:{msg:'namjoon',x:'test'},due:now+2000});N.S.settings.language='fr';N.save();
assert.equal(store.has(key),false,'write is debounced');
events.pagehide();
assert.equal(read().flags.introDone,1);assert.equal(read().pending.length,1);assert.equal(read().settings.language,'fr');assert.equal(timers.size,0);
N.S.saved['m:test:1']={note:'check'};N.S.savedOrder.push('m:test:1');N.save();
ctx.document.visibilityState='hidden';documentEvents.visibilitychange();
assert.deepEqual(read().savedOrder,['m:test:1']);
assert.equal(N.load(),true);assert.equal(N.S.pending[0].a.x,'test');
assert.equal(N.S.settings.language,'fr');assert.equal(N.S.saved['m:test:1'].note,'check');
// Older v2 save with absent newer fields and app-specific state.
store.set(key,JSON.stringify({v:2,flags:{'in:jimin':1},dev:{jimin:{auth:true,app:'messages'}},active:'jimin',settings:{language:'fr'},liveHistoryV2:{'m:test:1':'queued'},redditAlertSeen:true}));
assert.equal(N.load(),true);assert.equal(N.S.flags['in:jimin'],1);assert.equal(N.S.dev.jimin.auth,true);assert.equal(N.S.dev.jimin.app,'messages');assert.ok(N.S.dev.jimin.nav);assert.ok(Array.isArray(N.S.pending));assert.equal(N.S.settings.language,'fr');assert.equal(N.S.settings.haptics,true);assert.equal(N.S.liveHistoryV2['m:test:1'],'queued');assert.equal(N.S.redditAlertSeen,true);
// A save made before staged release keeps the chosen route and accepted reports.
{
  const prev=JSON.parse(store.get(key));
  const old=JSON.parse(JSON.stringify(N.S));delete old.sequenceRevision;
  old.chosen.dl_leads=1;old.flags['c:dl_leads:1']=1;
  store.set(key,JSON.stringify(old));assert(N.load());assert(N.S.flags.lead_yoongi_open);
  assert(!N.S.flags.lead_photo_open);assert.equal(N.S.sequenceRevision,4);
  old.flags['req:r_yoongi']=1;old.reqDone.r_yoongi=1;
  store.set(key,JSON.stringify(old));assert(N.load());assert(N.S.flags.lead_yoongi_reported&&N.S.flags.lead_photo_open);
  old.flags['req:r_photo']=1;old.reqDone.r_photo=1;old.flags['phase:6']=1;old.flags['ev:e_y_alibi']=1;
  store.set(key,JSON.stringify(old));assert(N.load());
  for(const f of ['lead_photo_reported','secondary_recordings_open','footage_delivered','access_log_delivered','yoongi_alibi_delivered'])assert(N.S.flags[f],f);
  // Revision 4: a reader who already had both later recordings continues with one active lead (Taehyung);
  // Hoseok's recording stays heard and his lead is named next. The Hidden album the photo report used to open stays open.
  for(const f of ['lead_tae_open','hidden_album_open'])assert(N.S.flags[f],f);
  assert(!N.S.flags.lead_hoseok_open,'one active lead after the upgrade');
  assert(N.S.chosen.dl_next_2!==undefined&&!N.S.fired.e_next_3,'after Taehyung, Namjoon names the last lead');
  assert(!N.S.flags.lead_tae_reported&&!N.S.flags.lead_hoseok_reported&&!N.S.flags.sehyun_stage);
  store.set(key,JSON.stringify(prev));assert(N.load());
}
// A revision 2 save, made under the previous single-message lead flow.
{
  const prev=JSON.parse(store.get(key));
  const base=JSON.parse(JSON.stringify(N.S));base.sequenceRevision=2;
  // Reported first evening, waiting for the two recordings: the lead choice becomes available.
  const waiting=JSON.parse(JSON.stringify(base));Object.assign(waiting.flags,{'req:r_last':1,'phase:2':1,'dev:hoseok':1});waiting.reqDone.r_last=1;
  store.set(key,JSON.stringify(waiting));assert(N.load());
  assert(N.S.flags.ask_leads&&!N.S.flags.lead_hoseok_open,'Hoseok’s early backup is kept, but his lead is not opened');
  assert.equal(N.S.sequenceRevision,4);
  // Already past Choi Sehyun: every first-week lead is closed and no transition is replayed.
  const late=JSON.parse(JSON.stringify(base));Object.assign(late.flags,{'req:r_last':1,'req:r_photo':1,'req:r_yoongi':1,'req:r_alibi':1,'req:r_sehyun':1,'dev:taehyung':1});
  store.set(key,JSON.stringify(late));assert(N.load());
  for(const l of ['photo','yoongi','tae','hoseok'])assert(N.S.flags['lead_'+l+'_reported'],l);
  assert(N.S.flags.sehyun_stage&&N.S.flags.hidden_album_open&&N.S.fired.e_sehyun_stage&&N.S.fired.e_next_1);
  assert(N.S.flags['req:r_hoseok'],'the new Hoseok report does not reopen a finished first week');
  store.set(key,JSON.stringify(prev));assert(N.load());
}
// A broken app stack or preferences must not reset a valid case.
assert.deepEqual(Object.keys(N.S.theories), [], 'older saves start with an empty theory notebook');
N.S.theories={first:{suspect:'A witness',reason:'The dates do not match.'},second:{suspect:23,reason:'Keep this line.'},third:null};
N.S.dev.jimin.nav={messages:100,mail:[],photos:[null],notes:[{v:'root'},{v:'note',id:'n_j'}]};
N.S.evNav=[{v:'root'},null];N.S.evScroll=7;
N.S.settings.text='broken';N.S.stats=null;N.S.board={links:7,slots:{one:'docs:example'}};
N.S.clock.t='2026-02-11T14:14:30';N.S.saved['docs:test']={note:'keep me'};N.S.savedOrder=null;
N.save(true);assert.equal(N.load(),true);
assert.equal(N.S.flags['in:jimin'],1);assert.equal(N.S.dev.jimin.auth,true);
assert.equal(N.S.dev.jimin.nav.messages,undefined);assert.equal(N.S.dev.jimin.nav.mail,undefined);assert.equal(N.S.dev.jimin.nav.photos,undefined);
assert.equal(N.S.dev.jimin.nav.notes[1].id,'n_j');assert.equal(N.S.evNav[0].v,'root');assert.equal(N.S.evNav.length,1);
assert.equal(N.S.settings.language,'fr');assert.equal(N.S.settings.text,1);assert.equal(N.S.board.slots.one,'docs:example');assert.equal(Object.keys(N.S.board.links).length,0);
assert.equal(N.S.clock.t,'2026-02-11T14:14');assert.equal(N.S.saved['docs:test'].note,'keep me');assert.ok(N.S.savedOrder.includes('docs:test'));
assert.equal(N.S.theories.second.suspect,'');assert.equal(N.S.theories.second.reason,'Keep this line.');assert.equal(N.S.theories.third,undefined);
// A damaged individual message must not prevent future story deliveries.
N.S.threads.namjoon=[null,{}, {id:'good',from:'namjoon',t:'2026-02-11T14:14',x:'existing',silent:true}];
N.save(true);assert.equal(N.load(),true);assert.equal(N.S.threads.namjoon.length,1);assert.equal(N.S.threads.namjoon[0].id,'good');
N.pushThread('namjoon',{id:'new',from:'sys',x:'new delivery',silent:true});assert.equal(N.S.threads.namjoon.length,2);
const exported=N.exportSave(), old=N.S;
assert.throws(()=>N.importSave('NSFP1.'+Buffer.from(JSON.stringify({v:2,flags:[]}), 'utf8').toString('base64')));assert.equal(N.S,old);
N.resetGame();assert.equal(N.S.redditAlertSeen,undefined);assert.equal(N.S.flags['in:jimin'],undefined);assert.equal(N.importSave(exported),true);assert.equal(N.S.settings.language,'fr');assert.equal(N.S.redditAlertSeen,true);
assert.equal(N.S.theories.first.reason,'The dates do not match.','theory entries travel with exported saves');
// Invalid save is retained as a recovery copy; the replacement is a clean, usable state.
const malformed='{"v":2,"pending":[null]}';store.set(key,malformed);assert.equal(N.load(),false);assert.equal(store.get(key+'_recovery'),malformed);assert.equal(N.S.pending.length,0);
assert.equal(Buffer.from(N.recoveryCode().slice(6),'base64').toString('utf8'),malformed);
const brokenUnicode='bad'+String.fromCharCode(0xd800);store.set(key+'_recovery',brokenUnicode);assert.equal(JSON.parse(N.recoveryCode().slice('NSFPRAW.'.length)),brokenUnicode);
N.S.flags.stale=1;N.save();N.resetGame();events.pagehide();assert.equal(read().flags.stale,undefined);assert.equal(N.recoveryCode(),null);assert.equal(timers.size,0);
// Writer no-save preview must never overwrite the existing reader save.
const before=store.get(key);N.preview.studio=true;N.preview.noSave=true;N.S.flags.preview=1;N.save();events.pagehide();assert.equal(store.get(key),before);N.preview.studio=false;N.preview.noSave=false;
N.setClock('2026-02-11T14:14');now-=600000;assert.equal(N.caseNow(),'2026-02-11T14:14');
console.log('Save lifecycle: pagehide, hidden, old save, recovery, import, reset, preview isolation and clock clamp passed.');
