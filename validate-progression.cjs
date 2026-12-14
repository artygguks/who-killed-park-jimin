const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const html=fs.readFileSync("_site/index.html","utf8");
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,atob,btoa,Date,setInterval:()=>0,setTimeout:()=>0,clearTimeout:()=>{},clearInterval:()=>{},URL,URLSearchParams,TextEncoder,TextDecoder,location:{protocol:"http:",search:"",hostname:"localhost"},navigator:{},document:{documentElement:{},querySelector:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},window:null};
ctx.window=ctx;vm.createContext(ctx);
for(const q of [scripts.find(s=>s.startsWith("window.NS_STORY_ROWS=")),scripts.find(s=>s.includes("/* util.js")),scripts.find(s=>s.includes("/* core.js"))])vm.runInContext(q,ctx);
const N=ctx.NS;N.BASE=N.decodeStory(ctx.NS_STORY_ROWS);N.mergeStory();N.S=N.freshState();
for(const path of ["canon","alt"]){
 const r=N.solve({path});
 const missing=N.list("requests").filter(q=>!r.flags["req:"+q.id]).map(q=>q.id);
 const interviews=N.list("interviews").filter(q=>!r.flags["iv:"+q.id]).map(q=>q.id);
 console.log(path+" progression:\n"+r.log.join("\n"));console.log("Missing leads:",missing,"Missing follow-ups:",interviews);
 if(!r.flags["ending:"+path]||missing.length||interviews.length){
   console.log("Blocked requirements",N.list("requests").filter(q=>!r.flags["req:"+q.id]).map(q=>[q.id,q.req]),N.list("interviews").filter(q=>!r.flags["iv:"+q.id]).map(q=>[q.id,q.req]));
   console.log("Known flags",Object.keys(r.flags).sort().join(" "));
   throw new Error("Unreachable progression: "+path);
 }
 for(const d of N.list("devices"))assert(r.flags["in:"+d.id],"Unreachable phone "+d.id);
}
// Progress follows case work, not phase numbers or browsing. Evidence noticed before its
// lead is open is remembered and credited when the lead opens, never before.
N.S=N.freshState();
const pts=()=>N.storyPoints().earned;
assert.equal(N.storyProgress(),0);
N.S.phase=1;N.S.flags["phase:1"]=1;
assert.equal(pts(),0,"phase alone earns nothing");
N.S.flags["in:jimin"]=1;
assert.equal(pts(),1,"opening Jimin's phone is only one point");
assert(N.storyProgress()<=1,"opening his phone is not 10% of the case");
N.S.flags["seen:posts:po_j_lib"]=1;N.S.flags["seen:m:c_center:post"]=1;N.S.flags["seen:m:c_yoongi:favors"]=1;
assert.equal(pts(),1,"browsing before any lead is open earns nothing");
N.S.flags["ev:e_unlock"]=1;N.S.flags.ask_start=1;
assert.equal(pts(),2,"the first lead opens and recognises what was already found");
N.S.flags["saved:posts:po_j_lib"]=1;
assert.equal(pts(),2,"saving a previously seen clue must not add another point");
N.S.flags["view:p_lib"]=1;
assert.equal(pts(),2,"alternative exhibit in the same group");
N.S.flags["seen:m:c_jh:here"]=1;
assert.equal(pts(),3);
N.S.flags["view:unrelated"]=1;N.S.flags["phase:9"]=1;
assert.equal(pts(),3,"unrelated views and later phase markers do not add points");
N.S.reqDone.r_last=1;N.S.flags["req:r_last"]=1;
assert.equal(pts(),6,"accepted report earns completion credit");
N.S.flags["view:a_int_jk"]=1;
assert.equal(pts(),6,"opening a recording is not reviewing it");
N.S.flags["heard:a_int_jk"]=1;
assert.equal(pts(),7);
N.S.flags["phase:2"]=1;N.S.flags.lead_photo_open=1;
const withPhoto=pts();
assert.equal(withPhoto,8,"the photo lead opens and credits the group-chat post already seen");
N.S.flags["seen:m:c_jh:mot_h4"]=1;N.S.flags["saved:m:c_jh:mot_h4"]=1;N.S.flags["saved:m:c_hy:sure"]=1;
assert.equal(pts(),withPhoto,"flagging another suspect's clue is not progress on that branch");
N.S.flags["req:r_jae_night"]=1;N.S.flags["iv:iv_kang"]=1;
assert.equal(pts(),withPhoto,"optional side tasks do not inflate main story completion");
for(const path of ["canon","alt"]){
  const solved=N.solve({path});
  N.S=N.freshState();N.S.flags={...solved.flags};
  delete N.S.flags.epilogueDone;
  assert.equal(N.storyProgress(),99,"complete case before epilogue: "+path);
  N.S.flags.epilogueDone=1;
  assert.equal(N.storyProgress(),100,"both endings can reach 100%");
}
console.log("PASS: granular progress, early discoveries remembered, flagged clues and optional work excluded, both endings.");

// One active suspect lead at a time. The reader's choices decide the order; nothing about
// another suspect opens because his name came up or because one of his messages was flagged.
const rec=(table,id)=>N.rec(table,id);
const flag=(...names)=>names.forEach(name=>N.S.flags[name]=1);
const can=id=>N.okReal(rec("requests",id).req);
const follow=id=>N.okReal(rec("interviews","iv_"+id).req);
const audio=id=>N.visible(rec("audio","a_int_"+id),"seokjin_work");
const summary=id=>N.visible(rec("docs","d_stmt_"+id));
const recordings=()=>["jk","yoongi","hoseok","tae","kang","jaehyun","mingyu"].filter(audio);
const leads=()=>N.requestsVisible().map(q=>q.id);
const choices=d=>(rec("dialogues",d).opts||[]).filter(o=>N.okReal(o.req)).map(o=>o.lead);
const choose=(d,lead)=>{const o=rec("dialogues",d).opts.find(x=>x.lead===lead);assert(o&&N.okReal(o.req),d+" offers "+lead);
  N.S.chosen[d]=1;flag("c:"+d);[].concat(o.flag||[]).forEach(f=>flag(f));
  for(const a of o.then){if(a.flag)[].concat(a.flag).forEach(f=>flag(f));if(a.device)flag("dev:"+a.device);if(a.phase)flag("phase:"+a.phase);}};
// Run due events and apply the flags their queued messages would set when delivered.
const fire=()=>{for(let i=0;i<4;i++){N.checkEvents();for(const p of N.S.pending){if(p.a.flag)[].concat(p.a.flag).forEach(f=>flag(f));if(p.a.device)flag("dev:"+p.a.device);}N.S.pending=[];}};
const ask=n=>{fire();return N.has("ask_next_"+n);};
// A Hoseok clue flagged while another lead is active.
const flagHoseok=()=>flag("seen:m:c_jh:mot_h4","saved:m:c_jh:mot_h4","seen:m:c_jh:here","saved:m:c_jh:here");
// What finishing each lead looks like in the save (its report sets the flag).
const finish={
  photo:()=>{flag("heard:a_int_jk","seen:m:c_center:post","saved:m:c_center:post","seen:m:c_center:cap","seen:m:c_center:down");
    assert(can("r_photo"),"photo lead open");flag("req:r_photo","lead_photo_reported");},
  yoongi:()=>{flag("heard:a_int_yoongi","seen:m:c_yoongi:n5");assert(can("r_yoongi"),"Yoongi lead open");assert(follow("yoongi"));flag("req:r_yoongi","lead_yoongi_reported");},
  tae:()=>{assert(N.has("dev:taehyung"),"Taehyung's phone arrives with his lead");flag("in:taehyung","heard:a_int_tae");
    assert(can("r_alibi"),"alibi lead open");flag("req:r_alibi","alibi_reported","lead_tae_reported");},
  hoseok:()=>{assert(N.has("dev:hoseok"),"Hoseok's backup arrives with his lead");flag("heard:a_int_hoseok","seen:m:c_center:bitmuch");
    assert(can("r_hoseok")&&follow("hoseok"),"Hoseok lead and follow-up open");flag("req:r_hoseok","lead_hoseok_reported");},
};
const record={photo:"jk",yoongi:"yoongi",tae:"tae",hoseok:"hoseok"};
const orders=[];
(function perm(done,rest){if(!rest.length){orders.push(done);return;}rest.forEach(l=>perm(done.concat(l),rest.filter(x=>x!==l)));})([],["photo","yoongi","tae","hoseok"]);
let routes=0;
for(const order of orders){
 if(order.indexOf("tae")<order.indexOf("photo")||!["photo","yoongi"].includes(order[0]))continue; // Taehyung comes up through the photo; the first choice is Jungkook or Yoongi
 routes++;
 N.S=N.freshState();N.S.clock={t:"2026-02-13T23:10",at:Date.now()};
 flag("introDone","in:jimin","ev:e_unlock","ask_start","req:r_last","phase:2","ask_leads");
 assert.deepEqual(recordings(),[],"no interview recording before a lead is chosen");
 assert(!N.has("dev:hoseok"),"reporting the library does not hand over Hoseok's phone");
 flagHoseok();
 assert(!can("r_hoseok")&&!follow("hoseok")&&!audio("hoseok"),"a flagged Hoseok message opens nothing");
 assert.equal(JSON.stringify(choices("dl_leads")),JSON.stringify(["photo","yoongi"]));
 for(const [i,lead] of order.entries()){
  if(i===0)choose("dl_leads",lead);
  else{assert(ask(i),"transition prompt "+i+" in "+order);choose("dl_next_"+i,lead);}
  // Only this lead's material is open; the rest stay pending.
  assert(audio(record[lead]),lead+" interview delivered");
  for(const other of order.slice(i+1)){
   assert(!audio(record[other]),other+" interview stays locked while "+lead+" is active ("+order+")");
   assert(!can({photo:"r_photo",yoongi:"r_yoongi",tae:"r_alibi",hoseok:"r_hoseok"}[other]),other+" lead stays locked");
   if(other==="hoseok")assert(!N.has("dev:hoseok"));
   if(other==="tae")assert(!N.has("dev:taehyung"));
  }
  assert(!ask(i+1),"no transition while a lead is active");
  finish[lead]();
  assert(summary(record[lead]),"summary follows the reviewed recording");
 }
 fire();
 assert(N.has("hidden_album_open")&&N.has("sehyun_stage"),"the first week closes before Choi Sehyun");
 for(const n of [1,2,3])assert(N.has("ask_next_"+n),"each transition was asked once");
 assert(!N.has("ask_next_4"));
}
assert.equal(routes,9,"every legal lead order is covered");
// The real solver, following different reader choices, reaches both endings.
for(const leadOrder of [["photo","yoongi","tae","hoseok"],["yoongi","hoseok","photo","tae"],["photo","tae","hoseok","yoongi"]])for(const path of ["canon","alt"]){
 const r=N.solve({path,leadOrder});
 assert(r.flags["ending:"+path]&&r.flags.epilogueDone,leadOrder+"/"+path);
 assert(N.list("requests").every(q=>r.flags["req:"+q.id]),"all leads reachable "+leadOrder);
 assert(N.list("interviews").every(iv=>r.flags["iv:"+iv.id]),"all follow-ups reachable "+leadOrder);
 const at=id=>r.log.indexOf("Request "+id);
 const lead={photo:"r_photo",yoongi:"r_yoongi",tae:"r_alibi",hoseok:"r_hoseok"};
 for(let i=1;i<leadOrder.length;i++)assert(at(lead[leadOrder[i-1]])<at(lead[leadOrder[i]]),"chosen order "+leadOrder);
 assert(at("r_hoseok")<at("r_sehyun"),"Sehyun comes after the first week");
}
for(const firstLead of ["photo","yoongi"])for(const path of ["canon","alt"]){
 const r=N.solve({path,firstLead});
 assert(r.flags["ending:"+path]&&r.flags.epilogueDone,firstLead+"/"+path);
}
for(const iv of N.list("interviews"))assert(iv.intro[0].w==="me",iv.id);
console.log("PASS: one active lead, nine lead orders, flagged clues inert, staged phones and recordings, six solver routes.");

// Full-story continuity: neither a scheduled event nor a phase may disclose a
// document or its derived timeline fact before the corresponding handoff.
N.S=N.freshState();N.S.clock={t:"2026-03-14T00:00",at:Date.now()};
const vis=(table,id)=>N.visible(N.rec(table,id));
const okreq=(table,id)=>N.okReal(N.rec(table,id).req);
const set=(...flags)=>flags.forEach(f=>N.S.flags[f]=1);
assert(!vis("photos","p_cctv1")&&!vis("photos","p_cctv3"));
set("phase:6","ev:e_y_alibi");
assert(!vis("photos","p_cctv2")&&!vis("photos","p_y_seating"));
assert(!okreq("timeline","tl_y_dinner"));
set("footage_delivered","yoongi_alibi_delivered");
assert(["p_cctv1","p_cctv2","p_cctv3"].every(id=>vis("photos",id)));
assert(vis("photos","p_y_seating")&&!okreq("timeline","tl_y_dinner"));
set("view:d_yoongi_alibi");assert(okreq("timeline","tl_y_dinner"));
set("fullext");for(const id of ["d_guard2","d_parking","d_fullext"])assert(!vis("docs",id));
set("extraction_docs_delivered");for(const id of ["d_guard2","d_parking","d_fullext"])assert(vis("docs",id));
set("req:r_jae_night");assert(!vis("docs","lx_d_doors")&&!vis("docs","lx_d_ahn"));
set("jae_doors_delivered");assert(vis("docs","lx_d_doors")&&!vis("docs","lx_d_ahn"));
set("jae_ahn_delivered");assert(vis("docs","lx_d_ahn")&&!okreq("timeline","lx_tl_jae_admin"));
set("view:lx_d_doors");assert(okreq("timeline","lx_tl_jae_admin"));
set("ev:e_confront","phase:9");assert(!vis("mails","ml_sjw_reports"));
set("final_reports_delivered");assert(vis("mails","ml_sjw_reports"));
const family=N.rec("requests","r_family");
assert(!N.requestProof(family,["calls:k_s_0212","mails:ml_sjw_hr"]).ok);
assert(N.requestProof(family,["calls:k_s_0212","calls:k_sj_0212"]).ok);
assert(N.requestProof(family,["mails:ml_s_schol","mails:ml_sjw_hr"]).ok);
assert(!N.requestProof(N.rec("requests","r_photo"),["m:c_center:post","m:c_center:cap","docs:d_stmt_jk"]).ok);
assert(!N.requestProof(N.rec("requests","r_yoongi"),["docs:d_iv_yoongi","calls:k_j5"]).ok);
assert(N.requestProof(N.rec("requests","r_yoongi"),["m:c_yoongi:favors","m:c_yoongi:wait"]).ok);
console.log("PASS: downstream facts follow actual handoffs, matching evidence pairs and valid proof.");
