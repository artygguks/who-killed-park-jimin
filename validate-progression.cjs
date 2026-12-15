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
// Progress follows completed case work, not phase numbers, browsing or opening a lead.
// Evidence found early is remembered in Evidence and counts only with the accepted report.
N.S=N.freshState();
const pts=()=>N.storyPoints().earned;
assert.equal(N.storyProgress(),0);
N.S.phase=1;N.S.flags["phase:1"]=1;
assert.equal(pts(),0,"phase alone earns nothing");
N.S.flags["in:jimin"]=1;
assert.equal(pts(),1,"opening Jimin's phone is only one point");
assert(N.storyProgress()<=1,"opening his phone is not 10% of the case");
N.S.flags["seen:posts:po_j_lib"]=1;N.S.flags["seen:m:c_center:post"]=1;N.S.flags["seen:m:c_yoongi:favors"]=1;N.S.flags["saved:posts:po_j_lib"]=1;
N.S.flags["ev:e_unlock"]=1;N.S.flags.ask_start=1;N.S.flags["seen:m:c_jh:here"]=1;
assert.equal(pts(),1,"browsing, saving and an open lead earn nothing before a report");
N.S.flags["view:unrelated"]=1;N.S.flags["phase:9"]=1;
assert.equal(pts(),1,"unrelated views and later phase markers do not add points");
N.S.reqDone.r_last=1;N.S.flags["req:r_last"]=1;
assert.equal(pts(),6,"the accepted report earns its proof and completion credit");
N.S.flags["view:a_int_jk"]=1;
assert.equal(pts(),6,"opening a recording is not reviewing it");
N.S.flags["heard:a_int_jk"]=1;
assert.equal(pts(),7);
N.S.flags["phase:2"]=1;N.S.flags.lead_photo_open=1;
assert.equal(pts(),7,"choosing a lead whose evidence was already flagged adds nothing by itself");
N.S.flags["seen:m:c_jh:mot_h4"]=1;N.S.flags["saved:m:c_jh:mot_h4"]=1;N.S.flags["saved:m:c_hy:sure"]=1;
N.S.flags["req:r_y_motive"]=1;N.S.flags["iv:iv_kang"]=1;
assert.equal(pts(),7,"flagged clues and optional side tasks do not inflate completion");
for(const path of ["canon","alt"]){
  const solved=N.solve({path});
  N.S=N.freshState();N.S.flags={...solved.flags};
  for(const id of Object.keys(solved.flags).filter(f=>f.startsWith("req:")))N.S.reqDone[id.slice(4)]=1;
  delete N.S.flags.epilogueDone;
  assert.equal(N.storyProgress(),99,"complete case before epilogue: "+path);
  N.S.flags.epilogueDone=1;
  assert.equal(N.storyProgress(),100,"both endings can reach 100%");
}
console.log("PASS: progress counts finished work only; early finds, opened leads and optional work add nothing; both endings.");

// One active suspect lead at a time, and inside each lead one step at a time. The reader's choices
// decide the order; nothing opens because a name came up or a message was flagged.
const rec=(table,id)=>N.rec(table,id);
const flag=(...names)=>names.forEach(name=>N.S.flags[name]=1);
const can=id=>N.okReal(rec("requests",id).req);
const follow=id=>N.okReal(rec("interviews","iv_"+id).req);
const audio=id=>N.visible(rec("audio","a_int_"+id),"seokjin_work");
const summary=id=>N.visible(rec("docs","d_stmt_"+id));
const recordings=()=>["jk","yoongi","hoseok","tae","kang","jaehyun","mingyu"].filter(audio);
const choices=d=>(rec("dialogues",d).opts||[]).filter(o=>N.okReal(o.req)).map(o=>o.lead);
const choose=(d,lead)=>{const o=rec("dialogues",d).opts.find(x=>x.lead===lead);assert(o&&N.okReal(o.req),d+" offers "+lead);
  N.S.chosen[d]=1;flag("c:"+d);[].concat(o.flag||[]).forEach(f=>flag(f));
  for(const a of o.then){if(a.flag)[].concat(a.flag).forEach(f=>flag(f));if(a.device)flag("dev:"+a.device);if(a.phase)flag("phase:"+a.phase);}};
// Run due events and apply what their queued messages set when delivered (a tapped reply included).
const fire=()=>{for(let i=0;i<5;i++){N.checkEvents();for(const p of N.S.pending){const a=p.a.offerReply?p.a.offerReply.line:p.a;
  for(const b of [a,...(p.a.offerReply?p.a.offerReply.rest:[])]){if(b.flag)[].concat(b.flag).forEach(f=>flag(f));if(b.device)flag("dev:"+b.device);if(b.phase)flag("phase:"+b.phase);}}N.S.pending=[];}};
const ask=n=>{fire();return N.has("ask_next_"+n);};
const flagHoseok=()=>flag("seen:m:c_jh:mot_h4","saved:m:c_jh:mot_h4","seen:m:c_jh:here","saved:m:c_jh:here");
const one=(open,label)=>assert(open.filter(Boolean).length<=1,label+": more than one new step opened at once");
const finish={
  photo:()=>{one([can("r_photo"),audio("jaehyun")],"photo before the recording");
    flag("heard:a_int_jk","seen:m:c_center:post","saved:m:c_center:post","seen:m:c_center:cap","seen:m:c_center:down");
    assert(can("r_photo")&&!audio("jaehyun"),"the photo lead opens after Jungkook's interview, Jaehyun's after the proof");
    flag("req:r_photo");fire();assert(audio("jaehyun")&&!follow("jaehyun")&&!N.has("lead_photo_reported"));
    flag("heard:a_int_jaehyun");assert(follow("jaehyun"));flag("iv:iv_jaehyun");fire();assert(N.has("lead_photo_reported"),"Seokjin concludes the lead");},
  yoongi:()=>{flag("heard:a_int_yoongi","seen:m:c_yoongi:n5");assert(can("r_yoongi")&&!follow("yoongi"),"the report before the follow-up");
    flag("req:r_yoongi");fire();assert(follow("yoongi")&&!can("r_y_motive")&&!N.has("lead_yoongi_reported"));
    flag("iv:iv_yoongi");fire();assert(N.has("lead_yoongi_reported")&&can("r_y_motive"));},
  tae:()=>{assert(!N.has("dev:taehyung"),"Taehyung's phone is asked for, not handed over with the choice");
    flag("heard:a_int_tae");fire();assert(N.has("dev:taehyung"),"Seokjin asks for the phone after hearing him");
    assert(!can("r_alibi"),"the alibi waits for the phone to be opened");flag("in:taehyung","seen:m:c_tk:calc1");
    assert(can("r_alibi")&&!follow("taehyung")&&!can("r_photo_date"));flag("req:r_alibi","alibi_reported");fire();
    assert(follow("taehyung")&&!N.has("lead_tae_reported"));flag("iv:iv_taehyung");fire();assert(N.has("lead_tae_reported"));},
  hoseok:()=>{assert(!N.has("dev:hoseok"),"the backup is asked for, not handed over with the choice");
    flag("heard:a_int_hoseok");fire();assert(N.has("dev:hoseok"));
    assert(can("r_hoseok")&&!follow("hoseok"));flag("req:r_hoseok","seen:m:c_center:bitmuch");fire();
    assert(follow("hoseok")&&!N.has("lead_hoseok_reported"));flag("iv:iv_hoseok");fire();assert(N.has("lead_hoseok_reported"));},
};
const record={photo:"jk",yoongi:"yoongi",tae:"tae",hoseok:"hoseok"};
const REPORT={photo:"r_photo",yoongi:"r_yoongi",tae:"r_alibi",hoseok:"r_hoseok"};
const orders=[];
(function perm(done,rest){if(!rest.length){orders.push(done);return;}rest.forEach(l=>perm(done.concat(l),rest.filter(x=>x!==l)));})([],["photo","yoongi","tae","hoseok"]);
let routes=0;
for(const order of orders){
 if(order.indexOf("tae")<order.indexOf("photo")||!["photo","yoongi"].includes(order[0]))continue;
 for(const round2 of [["jae","mingyu"],["mingyu","jae"]]){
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
  else{assert(ask(i),"transition prompt "+i+" in "+order);
   if(i===3)assert.equal(JSON.stringify(choices("dl_next_3")),JSON.stringify([lead]),"the last lead is named, not offered as a choice");
   choose("dl_next_"+i,lead);}
  assert(audio(record[lead]),lead+" interview delivered");
  assert(!can(REPORT[lead])&&!follow({photo:"jaehyun",yoongi:"yoongi",tae:"taehyung",hoseok:"hoseok"}[lead]),"choosing "+lead+" opens only the interview");
  for(const other of order.slice(i+1)){
   assert(!audio(record[other]),other+" interview stays locked while "+lead+" is active ("+order+")");
   assert(!can(REPORT[other]),other+" lead stays locked");
  }
  assert(!ask(i+1),"no transition while a lead is active");
  finish[lead]();
  assert(summary(record[lead]),"summary follows the reviewed recording");
 }
 fire();
 assert(N.has("hidden_album_open")&&N.has("sehyun_stage"),"the first week closes before Choi Sehyun");
 for(const n of [1,2,3])assert(N.has("ask_next_"+n),"each transition was asked once");
 // Second round, after the 2025 footage names the three.
 flag("req:r_sehyun","in:sehyun","req:r_social","phase:6","footage_delivered");N.S.clock={t:"2026-02-21T02:58",at:Date.now()};
 assert(!audio("mingyu")&&!N.has("dev:jaehyun"),"the footage alone opens neither");
 fire();assert(!N.has("ask_round2"),"Seokjin has to read the analysis first");
 flag("view:d_cctv_2025");fire();assert(N.has("ask_round2"));
 assert(!can("r_contra"),"the contradictions wait for the second round");
 for(const [k,l] of round2.entries()){
  if(k===0)choose("dl_round2",l);else{fire();assert(N.has("ask_round2_next"));choose("dl_round2_next",l);}
  if(l==="jae"){const night=rec("interviews","iv_jaehyun").addenda.find(a=>a.id==="night2025");
    assert(N.has("dev:jaehyun")&&(k>0||!audio("mingyu"))&&!N.okReal(night.req),"choosing Jaehyun hands over his phone, nothing else");flag("in:jaehyun","seen:m:c_lx_squad:lx_sq_wait","seen:m:c_jaehyun_mingyu:lx_al1");
    assert(can("r_jae_night"));flag("req:r_jae_night","lead_jae_reported");assert(N.okReal(night.req),"the 2025 questions follow his report");}
  else{assert(audio("mingyu")&&!N.has("dev:mingyu")&&!follow("mingyu"));flag("heard:a_int_mingyu","seen:m:c_jt:saw");
    assert(follow("mingyu")&&!can("r_mingyu"));flag("iv:iv_mingyu");fire();assert(N.has("dev:mingyu")&&can("r_mingyu"),"Mingyu's phone after his follow-up, then his report");
    flag("req:r_mingyu","lead_mingyu_reported");}
 }
 fire();
 }
}
assert.equal(routes,18,"every legal order of both rounds is covered");
// The real solver, following different reader choices, reaches both endings.
for(const [leadOrder,round2] of [[["photo","yoongi","tae","hoseok"],["jae","mingyu"]],[["yoongi","hoseok","photo","tae"],["mingyu","jae"]],[["photo","tae","hoseok","yoongi"],["jae","mingyu"]]])for(const path of ["canon","alt"]){
 const r=N.solve({path,leadOrder,round2});
 assert(r.flags["ending:"+path]&&r.flags.epilogueDone,leadOrder+"/"+path);
 assert(N.list("requests").every(q=>r.flags["req:"+q.id]),"all leads reachable "+leadOrder);
 assert(N.list("interviews").every(iv=>r.flags["iv:"+iv.id]),"all follow-ups reachable "+leadOrder);
 const at=id=>r.log.indexOf("Request "+id);
 const lead={photo:"r_photo",yoongi:"r_yoongi",tae:"r_alibi",hoseok:"r_hoseok",jae:"r_jae_night",mingyu:"r_mingyu"};
 for(let i=1;i<leadOrder.length;i++)assert(at(lead[leadOrder[i-1]])<at(lead[leadOrder[i]]),"chosen order "+leadOrder);
 assert(at(lead[round2[0]])<at(lead[round2[1]]),"second round order "+round2);
 assert(at("r_hoseok")<at("r_sehyun")&&at("r_social")<at(lead[round2[0]])&&at(lead[round2[1]])<at("r_contra"),"rounds sit in the canonical story");
}
for(const firstLead of ["photo","yoongi"])for(const path of ["canon","alt"]){
 const r=N.solve({path,firstLead});
 assert(r.flags["ending:"+path]&&r.flags.epilogueDone,firstLead+"/"+path);
}
for(const iv of N.list("interviews"))assert(iv.intro[0].w==="me",iv.id);
console.log("PASS: one active lead, staged steps inside each lead, eighteen orders over two rounds, flagged clues inert, six solver routes.");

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
