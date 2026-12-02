/* Opening report: exercise the real story engine with a deterministic clock. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
let now=Date.UTC(2026,1,11,14,14);
class Clock extends Date{static now(){return now;}}
const ctx={console,Date:Clock,setTimeout:()=>0,clearTimeout:()=>{},setInterval:()=>0,localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx;vm.createContext(ctx);
for(const name of ['util','core'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
const N=ctx.NS;N.BASE=JSON.parse(fs.readFileSync(path.join(__dirname,'story.plain.json'),'utf8'));N.mergeStory();
const drain=()=>{let guard=0;while(N.S.pending.length&&guard++<100){now+=100000;N.tick();N.checkEvents();}assert.ok(guard<100);};
function begin(){N.S=N.freshState();N.S.active='jimin';N.S.flags.introDone=1;N.S.fired.e_start=1;N.S.flags['dev:jimin']=1;N.flag('in:jimin');N.checkEvents();drain();}
const hasReport=()=>N.dialoguesFor('namjoon').some(d=>d.id==='dl_report_jimin');
const hasLead=()=>N.requestsVisible().some(q=>q.id==='r_last');
begin();
assert.equal(N.S.threads.namjoon?.length||0,0,'unlock must not send a message');
assert.equal(hasReport(),false);assert.equal(hasLead(),false);
N.flag('read:c_jh');N.checkEvents();drain();
assert.equal(N.S.threads.namjoon?.length||0,0,'exploring must not send a message');
N.S.active=N.mainDev();N.flag('returned:jimin');N.checkEvents();drain();
assert.equal(N.S.notifs.filter(n=>n.id==='prompt_report_jimin').length,1);
assert.ok(hasReport());assert.equal(hasLead(),false);assert.equal(N.S.threads.namjoon?.length||0,0);
N.checkEvents();drain();assert.equal(N.S.notifs.filter(n=>n.id==='prompt_report_jimin').length,1);
N.choose('dl_report_jimin',0);drain();
assert.equal(N.S.threads.namjoon.filter(m=>m.from==='me').length,1);
assert.ok(N.S.threads.namjoon.some(m=>m.from==='namjoon'));
assert.equal(hasReport(),false);assert.ok(hasLead());
begin();N.flag('ask_start');N.flag('returned:jimin');N.checkEvents();drain();
assert.equal(hasReport(),false);assert.ok(hasLead(),'old save retains lead');assert.equal(N.S.notifs.length,0);
console.log('Opening report: no automatic text, one return reminder, explicit choice, lead unlocked, older saves passed.');
