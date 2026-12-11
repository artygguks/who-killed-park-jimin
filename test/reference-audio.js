'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('writer-reference-audio.js','utf8');
const silent=fs.readFileSync('player-experience.js','utf8');
function setup(enabled){
  const events={},played=[],stopped=[],gains=[];
  const files=[{name:'Taehyung 01 4.00s.mp3',size:1,arrayBuffer:async()=>new ArrayBuffer(4)},
               {name:'Namjoon 01 3.00s.mp3',size:2,arrayBuffer:async()=>new ArrayBuffer(3)}];
  const status={textContent:''},player={dataset:{},src:'',pause(){},removeAttribute(){},};
  const speaker={value:'taehyung'},field={value:''};
  const panel={querySelector(q){return q==='.ref-audio'?player:q==='.ref-speaker'?speaker:q==='.ref-status'?status:field;}};
  const doc={hidden:false,body:{},addEventListener(n,f){(events[n]??=[]).push(f);},querySelectorAll(){return [];}};
  class Ctx{
    constructor(){this.currentTime=0;this.state='running';this.destination={};}
    decodeAudioData(b){return Promise.resolve({duration:b.byteLength});}
    resume(){this.state='running';return Promise.resolve();}
    createBufferSource(){return {playbackRate:{value:1},connect(){},disconnect(){},start(t,off,len){played.push({off,len,rate:this.playbackRate.value,dur:this.buffer.duration});},stop(){stopped.push(1);}};}
    createGain(){const gain={cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}};gains.push(gain);return {gain,connect(){},disconnect(){}};}
  }
  const P={html:()=>'<div class="player"><div class="memo-body"></div></div>',dur:a=>a.dur};
  const rec={id:'a_demo',dur:9,lines:[{s:0,who:'taehyung',x:'Fictional line'},{s:4,who:'sfx',x:'[pause]'},{s:6,who:'namjoon',x:'Another fictional line'}]};
  const NS={player:P,esc:x=>x,rec:()=>rec,language:()=> 'en',S:{settings:{vol:.65}}};
  vm.runInNewContext(script,{window:{NS,NS_LOCAL_STUDIO:enabled,AudioContext:Ctx,addEventListener(){}},location:{search:''},URLSearchParams,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},document:doc,MutationObserver:class{observe(){}},setTimeout,clearTimeout,performance});
  return {P,rec,files,events,played,stopped,panel};
}
(async()=>{
  assert.equal(setup(false).P.referenceStart,undefined,'Ordinary Reader must not start reference audio');
  const {P,rec,files,events,played,stopped,panel}=setup(true);
  assert.ok(P.html(rec.id).includes('Subtitles are not their translation.'),'Visible disclosure required');
  events.change[0]({target:{files,closest:()=>panel,matches:q=>q==='.ref-import',value:''}});
  await new Promise(resolve=>setImmediate(resolve));
  const root={querySelector:()=>({textContent:''})};
  P.referenceStart(root,rec);
  P.referenceSync(root,rec,0,1);
  assert.equal(played.length,1);assert.equal(played[0].dur,4);
  P.referenceSync(root,rec,.2,1);assert.equal(played.length,1,'no restart each frame');
  P.referenceSeek();P.referenceSync(root,rec,2,1);assert.equal(played.length,2);assert.equal(played[1].off,2);
  P.referenceSync(root,rec,4,1);assert.equal(played.length,2,'SFX cue remains silent');
  P.referenceSync(root,rec,6,1);assert.equal(played.length,3);assert.equal(played[2].dur,3);
  P.referenceSync(root,rec,6.1,.85);assert.equal(played.length,4);assert.equal(played[3].rate,.85);
  P.referenceStop();assert.ok(stopped.length>=3);P.referenceSync(root,rec,6.2,1);assert.equal(played.length,4);
  assert.ok(silent.includes('P.referenceSync?.(root,a,sec,rate())'));
  assert.ok(silent.includes('P.referenceSeek?.()'));
  assert.ok(silent.includes('P.referenceStop?.()'));
  console.log('PASS: opt-in boundary, disclosure, speaker cue selection, pause, seek and speed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
