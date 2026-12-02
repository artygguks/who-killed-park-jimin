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
const exported=N.exportSave(), old=N.S;
assert.throws(()=>N.importSave('NSFP1.'+Buffer.from(JSON.stringify({v:2,flags:[]}), 'utf8').toString('base64')));assert.equal(N.S,old);
N.resetGame();assert.equal(N.S.redditAlertSeen,undefined);assert.equal(N.S.flags['in:jimin'],undefined);assert.equal(N.importSave(exported),true);assert.equal(N.S.settings.language,'fr');assert.equal(N.S.redditAlertSeen,true);
// Invalid save is retained as a recovery copy; the replacement is a clean, usable state.
const malformed='{"v":2,"pending":[null]}';store.set(key,malformed);assert.equal(N.load(),false);assert.equal(store.get(key+'_recovery'),malformed);assert.equal(N.S.pending.length,0);
N.S.flags.stale=1;N.save();N.resetGame();events.pagehide();assert.equal(read().flags.stale,undefined);assert.equal(timers.size,0);
// Writer no-save preview must never overwrite the existing reader save.
const before=store.get(key);N.preview.studio=true;N.preview.noSave=true;N.S.flags.preview=1;N.save();events.pagehide();assert.equal(store.get(key),before);N.preview.studio=false;N.preview.noSave=false;
N.setClock('2026-02-11T14:14');now-=600000;assert.equal(N.caseNow(),'2026-02-11T14:14');
console.log('Save lifecycle: pagehide, hidden, old save, recovery, import, reset, preview isolation and clock clamp passed.');
