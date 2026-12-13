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
// Progress follows discoveries, not phase numbers, and works from old save flags.
N.S=N.freshState();
assert.equal(N.storyProgress(),0);
N.S.phase=1;N.S.flags["phase:1"]=1;
assert.equal(N.storyProgress(),0,"phase alone earns nothing");
N.S.flags["in:jimin"]=1;
assert.equal(N.storyProgress(),1,"opening Jimin's phone is only one point");
N.S.flags["seen:posts:po_j_lib"]=1;
assert.equal(N.storyProgress(),2);
N.S.flags["saved:posts:po_j_lib"]=1;
assert.equal(N.storyProgress(),2,"saving a previously seen clue must not add another point");
N.S.flags["view:p_lib"]=1;
assert.equal(N.storyProgress(),2,"alternative exhibit in the same group");
N.S.flags["seen:m:c_jh:here"]=1;
assert.equal(N.storyProgress(),3);
N.S.flags["view:unrelated"]=1;N.S.flags["phase:9"]=1;
assert.equal(N.storyProgress(),3,"unrelated views and later phase markers do not add points");
N.S.reqDone.r_last=1;
assert.equal(N.storyProgress(),6,"accepted report earns completion credit");
N.S.flags["view:a_int_jk"]=1;
assert.equal(N.storyProgress(),6,"opening a recording is not reviewing it");
N.S.flags["heard:a_int_jk"]=1;
assert.equal(N.storyProgress(),7);
N.S.flags["req:r_jae_night"]=1;N.S.flags["iv:iv_kang"]=1;
assert.equal(N.storyProgress(),7,"optional side tasks do not inflate main story completion");
for(const path of ["canon","alt"]){
  const solved=N.solve({path});
  N.S=N.freshState();N.S.flags={...solved.flags};
  delete N.S.flags.epilogueDone;
  assert.equal(N.storyProgress(),99,"complete case before epilogue: "+path);
  N.S.flags.epilogueDone=1;
  assert.equal(N.storyProgress(),100,"both endings can reach 100%");
}
console.log("PASS: granular progress, duplicate/optional exclusion, both endings and legacy flags.");
// Follow the real release gates through both lead orders. The existing
// reachability solver separately verifies every clue, device and ending.
const rec=(table,id)=>N.rec(table,id);
const flag=(...names)=>names.forEach(name=>N.S.flags[name]=1);
const can=id=>N.okReal(rec("requests",id).req);
const follow=id=>N.okReal(rec("interviews","iv_"+id).req);
const hear=id=>flag("heard:a_int_"+id);
const audio=id=>N.visible(rec("audio","a_int_"+id),"seokjin_work");
const summary=id=>N.visible(rec("docs","d_stmt_"+id));
const available=()=>["jk","yoongi","hoseok","tae","kang","jaehyun","mingyu"].filter(audio);
for(const first of ["photo","yoongi"]){
 N.S=N.freshState();N.S.clock={t:"2026-02-13T23:10",at:Date.now()};
 flag("req:r_last","in:hoseok");
 assert.deepEqual(available(),[],"report alone does not release interviews");
 flag("phase:2");
 assert.deepEqual(available(),["jk","yoongi"]);
 assert(!can("r_photo")&&!can("r_yoongi"));
 assert(!follow("hoseok")&&!follow("jaehyun")&&!follow("yoongi"));
 assert(!summary("jk")&&!summary("yoongi")&&!summary("jaehyun"));
 hear("jk");assert(summary("jk")&&!summary("yoongi"));
 N.checkEvents();assert(!N.has("ask_leads"),"one recording cannot trigger choice");
 hear("yoongi");assert(summary("yoongi"));N.checkEvents();
 assert(N.S.fired.e_recordings_reviewed,"both recordings trigger the prompt");
 assert(!can("r_photo")&&!can("r_yoongi"),"reading both does not choose a route");
 flag("ask_leads","c:dl_leads","c:dl_leads:"+(first==="photo"?0:1));
 assert(!can("r_photo")&&!can("r_yoongi"),"reply must be acknowledged first");
 flag("lead_"+first+"_open");
 assert.equal(can("r_photo"),first==="photo");
 assert.equal(can("r_yoongi"),first==="yoongi");
 assert.equal(audio("jaehyun"),first==="photo");
 assert(!audio("hoseok")&&!audio("tae")&&!audio("mingyu"));
 flag("seen:m:c_center:post","seen:m:c_center:cap");
 assert(!follow("jaehyun"),"must review Jaehyun's own recording before questioning him");
 if(first==="photo"){hear("jaehyun");assert(summary("jaehyun"));assert(follow("jaehyun"));}
 flag("req:r_"+first);
 assert.equal(can(first==="photo"?"r_yoongi":"r_photo"),false,"submission is not the next-lead message");
 flag("lead_"+first+"_reported");
 N.checkEvents();
 const second=first==="photo"?"yoongi":"photo";
 assert(N.S.fired["e_next_"+second]);
 flag("lead_"+second+"_open");
 assert(can("r_"+second));
 assert(audio("jaehyun")&&!audio("hoseok")&&!audio("tae"));
 flag("req:r_"+second,"lead_"+second+"_reported","phase:3","in:taehyung");
 assert(!audio("hoseok")&&!audio("tae"));
 N.checkEvents();assert(N.S.fired.e_secondary_recordings);
 flag("secondary_recordings_open");
 assert(audio("hoseok")&&audio("tae"));
 assert(!can("r_alibi")&&!follow("hoseok"));
 hear("tae");assert(can("r_alibi"));
 hear("hoseok");assert(summary("hoseok"));
 assert(!audio("kang")&&!audio("mingyu"));
 flag("in:sehyun");assert(audio("kang"));
 flag("req:r_social");assert(!audio("mingyu"));
 N.S.clock={t:"2026-02-21T02:58",at:Date.now()};
 flag("phase:6");
 assert(audio("mingyu"));assert(!summary("mingyu")&&!follow("mingyu"));
 assert(!N.visible(rec("docs","d_cctv_2025"))&&!N.visible(rec("docs","d_access_log")));
 flag("footage_delivered");assert(N.visible(rec("docs","d_cctv_2025"))&&!N.visible(rec("docs","d_access_log")));
 flag("access_log_delivered");assert(N.visible(rec("docs","d_access_log")));
 hear("mingyu");assert(summary("mingyu"));
}
for(const firstLead of ["photo","yoongi"])for(const path of ["canon","alt"]){
 const r=N.solve({path,firstLead});
 assert(r.flags["ending:"+path]&&r.flags.epilogueDone,firstLead+"/"+path);
 assert(N.list("requests").every(q=>r.flags["req:"+q.id]),"all leads reachable");
 assert(N.list("interviews").every(iv=>r.flags["iv:"+iv.id]),"all follow-ups reachable");
 const p=r.log.indexOf("Request r_photo"),y=r.log.indexOf("Request r_yoongi");
 assert(firstLead==="photo"?p<y:y<p,"selected lead order "+firstLead);
}
for(const iv of N.list("interviews"))assert(iv.intro[0].w==="me",iv.id);
console.log("PASS: staged recordings and summaries, both lead orders, delivered documents, four complete paths.");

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
