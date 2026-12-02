'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx={console,setTimeout:()=>0,clearTimeout:()=>0,setInterval:()=>0,Date,JSON,Math,encodeURIComponent,decodeURIComponent,escape,unescape,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx; ctx.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
vm.createContext(ctx);
for(const f of ['util.js','core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'),ctx,{filename:f});
const NS=ctx.NS; NS.BASE=JSON.parse(fs.readFileSync(path.join(__dirname,'story.plain.json'),'utf8')); NS.mergeStory(); NS.S=NS.freshState();
const required=['in:jimin','req:r_last','dev:hoseok','dev:taehyung','req:r_photo','req:r_alibi','req:r_sehyun','dev:sehyun','req:r_inst','req:r_social','req:r_contra','dev:seokjin','req:r_family','req:r_duty_copy','fullext','req:r_night','deduced','confronted','dev:namjoon','epilogueDone'];
for(const ending of ['canon','alt']){
  const result=NS.solve({path:ending});
  for(const flag of [...required,'ending:'+ending]) assert.ok(result.flags[flag],ending+' missed '+flag);
  assert.ok(!result.flags['ending:'+(ending==='canon'?'alt':'canon')]);
  console.log(ending+' reached the epilogue in '+result.steps+' steps.');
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
    assert.ok(rec.t<=at,`${ending}: ${key} (${rec.t}) became reachable while the case clock was ${at}`);
  }
}
console.log('Case clock never shows a live-case record before its time.');
