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
