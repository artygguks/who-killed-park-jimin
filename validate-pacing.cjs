const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const source=fs.readFileSync("_site/player-experience.js","utf8");
const start=source.indexOf("  // One queue per live conversation");
const end=source.indexOf("  NS.typingFor=thread=>",start);
assert(start>=0&&end>start);
let now=100000;
const NS={S:{pending:[]},tr:x=>x,save(){},tick(){}};
const ctx={NS,ui:{viewingThread:()=>"namjoon"},window:{},document:{hidden:false},Date:{now:()=>now},Math,originalRun(){throw Error("Unexpected fast mode")}};
vm.runInNewContext(source.slice(start,end),ctx);
NS.runActions([{msg:"namjoon",x:"Hey"},{msg:"namjoon",x:"Did you see it?"},{msg:"namjoon",x:"Call me"},{flag:"after-three"}],"first");
NS.runActions([{msg:"namjoon",x:"Also, one more thing"},{flag:"after-four"}],"second");
const messages=NS.S.pending.filter(p=>p.a.msg);
assert.equal(messages.length,4);
for(let i=1;i<messages.length;i++)assert(messages[i].typingStart>=messages[i-1].due+790,"Overlapping message bubbles");
assert(NS.S.pending.find(p=>p.a.flag==="after-three").due>=messages[2].due);
assert(NS.S.pending.find(p=>p.a.flag==="after-four").due>=messages[3].due);
now=messages[0].typingStart+50;assert.equal(NS.typingInfo("namjoon").side,"them");
const oldDue=messages[0].due;now=messages[3].due+10000;NS.pacePending(now);
assert(messages[0].due>now&&messages[0].due>oldDue,"Resumed text must get fresh typing");
for(let i=1;i<messages.length;i++)assert(messages[i].typingStart>=messages[i-1].due+790);
assert(NS.S.pending.find(p=>p.a.flag==="after-three").due>=messages[2].due);
assert(NS.S.pending.find(p=>p.a.flag==="after-four").due>=messages[3].due);
NS.S.pending=[];NS.runActions([{me:"namjoon",x:"What happened?"},{msg:"namjoon",x:"I will explain."}],"question");
const [a,b]=NS.S.pending;
now=a.typingStart+250;assert.equal(NS.typingInfo("namjoon").side,"me");assert(b.typingStart>a.due);
console.log("PASS: consecutive and overlapping message batches, outgoing typing, and resumed-chat pacing.");


NS.S.pending=[];now=300000;
NS.runActions([{me:"namjoon",x:"Library until nine. His last post is from there."},{me:"namjoon",id:"t_alone",x:"He left a little after nine. Alone. Nothing on the phone after that.",flag:"after"},{msg:"namjoon",x:"Hoseok Jung says the same. He went to meet him just after nine and Jimin was already gone."},{clock:"2026-02-13T23:10"}],"req:r_last");
const bubbles=NS.S.pending.filter(p=>p.a.me||p.a.msg);
assert.equal(bubbles.length,7);
for(let i=1;i<bubbles.length;i++)assert(bubbles[i].typingStart>=bubbles[i-1].due+300,"One visible bubble at a time");
assert.equal(bubbles[4].a.id,"t_alone");
assert.equal(bubbles[4].a.chatFull,"He left a little after nine. Alone. Nothing on the phone after that.");
assert.equal(bubbles[4].a.flag,"after");
assert(!bubbles[3].a.flag);
assert(NS.S.pending.find(p=>p.a.clock).due>=bubbles[6].due);
console.log("PASS: actual first-lead conversation sends seven separate bubbles in order; evidence identity and clock transition preserved.");

// A completed typing cycle remains visible while waiting for the delivery tick.
const lastBubble=bubbles[bubbles.length-1];now=lastBubble.due+1;NS.S.pending=[lastBubble];assert.equal(NS.typingInfo("namjoon").side,"them");assert.equal(NS.typingInfo("namjoon").progress,1);
console.log("PASS: typing indicator remains until the actual message is delivered.");


// The real reconciler must exchange distinct chat roles instead of accidentally
// retaining a message bubble's children when the node becomes a typing bubble.
const reconcileStart=source.indexOf("function sameAttributes(a,b){");
const reconcileEnd=source.indexOf("NS.updateLiveView=",reconcileStart);
assert(reconcileStart>=0&&reconcileEnd>reconcileStart);
const reconcile=vm.runInNewContext(source.slice(reconcileStart,reconcileEnd)+"\nreconcile;");
function fakeRole(cls){
 return {nodeType:1,nodeName:"DIV",id:"",classList:{contains:c=>cls.split(" ").includes(c)},isEqualNode(){return false;},cloneNode(){return fakeRole(cls);},replaceWith(other){this.replacement=other;},role:cls};
}
let previous=fakeRole("receipt");reconcile(previous,fakeRole("typing"));assert.equal(previous.replacement.role,"typing");
previous=fakeRole("typing");reconcile(previous,fakeRole("mrow last"));assert.equal(previous.replacement.role,"mrow last");
console.log("PASS: receipt, typing indicator and delivered bubble swap without stale content.");

/* Follow-up interviews reveal text for both sides on the same transcript. */
const ivStart=source.indexOf("/* Follow-up interviews:");
const ivEnd=source.indexOf("/* Manual clue collection",ivStart);
assert.ok(ivStart>=0&&ivEnd>ivStart);
let ivNow=100000;
const IV={tr:x=>x,language:()=>"en",esc:s=>String(s),ivTranscriptSpeaker:w=>w==="me"?"KIM SEOKJIN":"WITNESS",ui:{},S:null};
vm.runInNewContext(source.slice(ivStart,ivEnd),{window:{NS:IV},Date:{now:()=>ivNow},setInterval:()=>0});
const session={log:[]},iv={id:"test"};
IV.ivQueue(session,[{w:"me",x:"Where were you last night?"},{w:"witness",x:"I was at home."}]);
assert.ok(IV.ivBusy(session));
assert.equal(IV.ivPacingMarkup(session,iv),"");
const question=session.pace[0];ivNow=(question.start+question.due)/2;
let markup=IV.ivPacingMarkup(session,iv);
assert.ok(markup.includes("KIM SEOKJIN")&&markup.includes("iv-officer")&&markup.includes("Where"));
assert.ok(!markup.includes(question.line.x),"future words must remain hidden");
session.pace.shift();const reply=session.pace[0];ivNow=(reply.start+reply.due)/2;markup=IV.ivPacingMarkup(session,iv);
assert.ok(markup.includes("WITNESS")&&markup.includes("iv-witness")&&markup.includes("I was"));
assert.ok(!markup.includes(reply.line.x));
console.log("PASS: live transcript reveals both speakers progressively.");
