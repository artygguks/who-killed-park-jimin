'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
function harness(src,ivs,assert){
  const checks=[]; const flags={}; let NS={S:{iv:{},savedOrder:[]},M:{caseNo:"TEST"},apps:{evidence:{act:{},render:()=>"",after:()=>{}}},ui:{actions:{},closeLayer(){},rerender(){},toast(){},sound(){}},h:{nav:()=>"",empty:()=>"",av:()=>""},view:x=>x,big:()=>"",esc:x=>String(x??""),tr:x=>x,char:id=>({name:id}),ic:{bookmarkFill:"",doc:"",check:"",wave:""},rec:(t,k)=>t==="interviews"?ivs[k]:null,okReal:()=>true,list:t=>t==="interviews"?Object.values(ivs):[],save(){},flag:k=>{flags[k]=true},has:k=>!!flags[k],itemInfo:k=>({title:k})};
  new Function("window","document","setTimeout",src)({NS},{querySelector:()=>null},()=>0);
  const E=NS.apps.evidence,act=(name,id,i)=>E.act[name]({dataset:{id,i:String(i)}}),present=(id,k)=>NS.ui.actions.ivShow({dataset:{id,k}}),render=id=>E.render({v:"interview",id},{}),reset=id=>{delete NS.S.iv[id];delete flags["iv:"+id];NS.S.savedOrder=[];render(id);for(let i=0;i<(ivs[id].steps[0].min||1);i++)act("ivAsk",id,i);act("ivNext",id);return NS.S.iv[id];};
  for(let iv of Object.values(ivs)){
    let id=iv.id,session=reset(id);let count=0;
    for(let step of iv.steps.filter(x=>x.type==="press")){
      let key=step.accept[0];NS.S.savedOrder=["wrong",key];
      present(id,"wrong");assert(!session.confrontation&&!session.broke[step.id],id+" wrong evidence");
      present(id,key);assert(session.confrontation?.round===0&&!session.broke[step.id],id+" correct evidence cannot confess automatically");
      assert(render(id).includes('data-a="ivApproach"'),id+" response controls");
      act("ivApproach",id,2);assert(session.confrontation.round===1&&session.confrontation.friction,id+" hostility");
      act("ivApproach",id,1);assert(!session.broke[step.id]&&session.confrontation.used.includes(1),id+" defensive refusal");
      act("ivApproach",id,0);assert(session.broke[step.id],id+" repair resolves");
      count++;
    }
    assert(session.done&&flags["iv:"+id],id+" statement flag");
    session=reset(id);let first=iv.steps.find(s=>s.type==="press");NS.S.savedOrder=[first.accept[0]];present(id,first.accept[0]);act("ivApproach",id,0);act("ivSkip",id);
    while(!session.done)act("ivSkip",id);
    assert(!flags["iv:"+id]&&!session.broke[first.id],id+" giving up leaves statement unresolved");
    session=reset(id);
    for(let step of iv.steps.filter(s=>s.type==="press")){NS.S.savedOrder=[step.accept[0]];present(id,step.accept[0]);act("ivApproach",id,1);act("ivApproach",id,1);assert(session.broke[step.id],id+" firm approach succeeds without hostility")}
    assert(flags["iv:"+id],id+" normal resolution");
    checks.push({id,confrontations:count,result:"passed"});
  }
  return checks;
}
const results=harness(fs.readFileSync(path.join(root,'src/interact.js'),'utf8'),JSON.parse(fs.readFileSync(path.join(root,'content/interviews.json'),'utf8')),assert.ok);
console.log('Verified interview confrontation paths:',results);
