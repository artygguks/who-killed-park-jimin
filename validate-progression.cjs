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
// Negative test: phase access alone cannot reveal recording-dependent leads or summaries.
N.S=N.freshState();Object.assign(N.S.flags,{"phase:2":1,"in:hoseok":1,"req:r_last":1});
assert(!N.okReal(N.rec("requests","r_photo").req));assert(!N.okReal(N.rec("requests","r_yoongi").req));
assert(!N.okReal(N.rec("docs","d_stmt_jk").req));assert(!N.okReal(N.rec("interviews","iv_jaehyun").req));
N.S.flags["heard:a_int_jk"]=1;
assert(N.okReal(N.rec("requests","r_photo").req));assert(N.okReal(N.rec("docs","d_stmt_jk").req));
assert(!N.okReal(N.rec("interviews","iv_jaehyun").req));
N.S.flags["seen:m:c_center:post"]=1;N.S.flags["seen:m:c_center:cap"]=1;
assert(N.okReal(N.rec("interviews","iv_jaehyun").req));
for(const iv of N.list("interviews"))assert(iv.intro[0].w==="me",iv.id);
console.log("PASS: both endings, every lead and interview, all phones, negative/positive discovery gates.");
