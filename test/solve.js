'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx={console,setTimeout:()=>0,clearTimeout:()=>0,setInterval:()=>0,Date,JSON,Math,encodeURIComponent,decodeURIComponent,escape,unescape,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx; ctx.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
vm.createContext(ctx);
for(const f of ['util.js','core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'),ctx,{filename:f});
const NS=ctx.NS; NS.BASE=JSON.parse(fs.readFileSync(path.join(__dirname,'story.plain.json'),'utf8')); NS.mergeStory(); NS.S=NS.freshState();
const required=['in:jimin','req:r_last','dev:hoseok','dev:taehyung','req:r_photo','req:r_alibi','req:r_hoseok','req:r_sehyun','dev:sehyun','req:r_inst','req:r_social','dev:jaehyun','dev:mingyu','req:r_jae_night','req:r_mingyu','req:r_contra','dev:seokjin','req:r_family','req:r_duty_copy','fullext','req:r_night','deduced','confronted','dev:namjoon','epilogueDone'];
for(const firstLead of ['photo','yoongi'])for(const ending of ['canon','alt']){
  const result=NS.solve({path:ending,firstLead});
  for(const flag of [...required,'ending:'+ending]) assert.ok(result.flags[flag],ending+' missed '+flag);
  assert.ok(!result.flags['ending:'+(ending==='canon'?'alt':'canon')]);
  assert(firstLead==='photo'?result.log.indexOf('Request r_photo')<result.log.indexOf('Request r_yoongi'):result.log.indexOf('Request r_yoongi')<result.log.indexOf('Request r_photo'));
  console.log(firstLead+'/'+ending+' reached the epilogue in '+result.steps+' steps.');
}
const early=NS.solve({path:'canon',stopAt:'dev:seokjin'});
assert.ok(!early.seen['convs/c_s_hyung'],'The encrypted family thread surfaced early');
for(const t of ['convs','notes','mails','docs','web','audio','posts','photos']){
  for(const [id,rec] of Object.entries(NS.ST[t])){
    if(!early.seen[t+'/'+id])continue;
    const exposed=JSON.stringify(rec).toLowerCase();
    for(const word of NS.M.spoilerWords||[]) assert.ok(!exposed.includes(word.toLowerCase()),t+'/'+id+' revealed '+word);
  }
}
console.log('Early evidence and both report choices passed.');
// Case clock: nothing on the live case surfaces (evidence documents, the work phone) is reachable before its own time.
for(const ending of ['canon','alt']){
  const result=NS.solve({path:ending}), live=NS.mainDev?NS.mainDev():'seokjin_work';
  for(const [key,at] of Object.entries(result.seenAt||{})){
    const [t,id]=key.split('/'), rec=NS.ST[t]&&NS.ST[t][id];
    if(!rec||!rec.t||!['docs','mails','notes','audio','photos'].includes(t))continue;
    if(rec.device!=='evidence'&&rec.device!==live)continue;
    if(rec.filedBy)continue; // a follow-up statement is dated when the reader completes the interview (NS.rec re-dates it)
    assert.ok(rec.t<=at,`${ending}: ${key} (${rec.t}) became reachable while the case clock was ${at}`);
  }
}
console.log('Case clock never shows a live-case record before its time.');
// The family certificate waits for the clock step that follows r_family (no window before 4 Mar 00:40),
// while saves made before this gate existed (they already have fullext_go) keep it.
{
  const reqs=[].concat(NS.ST.docs.d_registry.req);
  assert.ok(reqs.includes('req:r_family')&&reqs.some(r=>String(r).split('|').includes('registry_out')),'d_registry must wait for registry_out');
  const succ=NS.ST.requests.r_family.success, ci=succ.findIndex(a=>a.clock), fi=succ.findIndex(a=>a.flag==='registry_out');
  assert.ok(ci>=0&&fi>ci,'registry_out must come after the r_family clock step');
  assert.ok(reqs.some(r=>String(r).split('|').includes('fullext_go')),'older saves past r_family keep the certificate');
}
console.log('Family certificate appears only after its clock step; older saves keep it.');
