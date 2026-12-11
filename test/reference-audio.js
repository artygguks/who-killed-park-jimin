'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('writer-reference-audio.js','utf8');
const silent=fs.readFileSync('player-experience.js','utf8');
function setup(enabled,storage,bundled,search='',continuous={}){
  const events={},played=[],stopped=[],gains=[],native=[];
  class NativeAudio {
    constructor(src){this.src=src;this.currentTime=0;this.duration=9;this.readyState=1;this.paused=true;native.push(this);}
    addEventListener(){} play(){this.paused=false;return Promise.resolve();} pause(){this.paused=true;} removeAttribute(){this.src='';}
  }
  const files=[{name:'Taehyung 01 4.00s.mp3',size:1,arrayBuffer:async()=>new ArrayBuffer(4)},
               {name:'Namjoon 01 3.00s.mp3',size:2,arrayBuffer:async()=>new ArrayBuffer(3)}];
  const status={textContent:''},player={dataset:{},src:'',pause(){},removeAttribute(){},};
  const speaker={value:'taehyung'},field={value:''};
  const panel={querySelector(q){return q==='.ref-audio'?player:q==='.ref-speaker'?speaker:q==='.ref-status'?status:field;}};
  const doc={hidden:false,body:{},addEventListener(n,f){(events[n]??=[]).push(f);},querySelectorAll(){return [];}};
  class LocalFile{
    constructor(parts,name,options){this.name=name;this.type=options.type;this.size=parts.reduce((n,p)=>n+p.byteLength,0);this.bytes=parts[0];}
    async arrayBuffer(){return this.bytes.buffer.slice(this.bytes.byteOffset,this.bytes.byteOffset+this.bytes.byteLength);}
  }
  const indexedDB=storage?{
    open(){
      const req={};
      queueMicrotask(()=>{
        req.result={objectStoreNames:{contains:()=>true},close(){},transaction(){
          const tx={objectStore(){return {
            get(){const r={};queueMicrotask(()=>{r.result=storage.rows||[];r.onsuccess();});return r;},
            put(rows){storage.rows=rows;queueMicrotask(()=>tx.oncomplete());}
          };}};
          return tx;
        }};
        req.onsuccess();
      });return req;
    }
  }:undefined;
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
  vm.runInNewContext(script,{window:{NS,NS_LOCAL_STUDIO:enabled,NS_BUNDLED_REFERENCE_PACK:bundled,NS_CONTINUOUS_REFERENCE_TRACKS:continuous,AudioContext:Ctx,indexedDB,addEventListener(){}},Audio:NativeAudio,File:LocalFile,atob:x=>Buffer.from(x,'base64').toString('binary'),location:{search},URLSearchParams,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},document:doc,MutationObserver:class{observe(){}},setTimeout,clearTimeout,performance});
  return {P,rec,files,events,played,stopped,panel,native,NS};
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
  const storage={rows:[]},first=setup(true,storage);
  const bytes=Buffer.from([1,2,3,4]);
  const pack={name:'private.json',size:500,text:async()=>JSON.stringify({format:'wkpj-reference-pack-v1',clips:[{speaker:'taehyung',name:'Taehyung 01 4.00s.mp3',data:bytes.toString('base64')}]})};
  await first.events.change[0]({target:{files:[pack],closest:()=>first.panel,matches:q=>q==='.ref-import',value:''}});
  assert.equal(storage.rows.length,1,'pack must be saved locally');
  assert.equal(storage.rows[0].speaker,'taehyung');
  const reload=setup(true,storage);
  await new Promise(resolve=>setImmediate(resolve));
  reload.P.referenceStart(root,reload.rec);reload.P.referenceSync(root,reload.rec,0,1);
  assert.equal(reload.played.length,1,'normal Play works after reload without another import');
  const ordinary=setup(false,storage);assert.equal(ordinary.P.referenceStart,undefined,'private cache never starts on ordinary Reader');
  await reload.events.click[0]({target:{closest:q=>q==='.ref-clear'?{}:null}});
  assert.equal(storage.rows.length,0,'explicit clear removes local audio bank');
  const cleared=setup(true,storage);await new Promise(resolve=>setImmediate(resolve));cleared.P.referenceStart(root,cleared.rec);cleared.P.referenceSync(root,cleared.rec,0,1);assert.equal(cleared.played.length,0);
  const bundledPack=JSON.parse(await pack.text()),automatic=setup(false,{rows:[]},bundledPack);
  await new Promise(resolve=>setImmediate(resolve));
  automatic.P.referenceStart(root,automatic.rec);automatic.P.referenceSync(root,automatic.rec,0,1);
  assert.equal(automatic.played.length,1,'bundled audio plays in Reader with no import');
  assert.ok(automatic.P.html(automatic.rec.id).includes('ready to play'));
  assert.ok(automatic.P.html(automatic.rec.id).includes('Subtitles are not their translation.'));
  assert.equal(setup(false,{rows:[]},bundledPack,'?referenceAudio=0').P.referenceStart,undefined,'explicit silent mode');
  await automatic.events.click[0]({target:{closest:q=>q==='.ref-clear'?{}:null}});
  await new Promise(resolve=>setImmediate(resolve));
  automatic.P.referenceStart(root,automatic.rec);automatic.P.referenceSync(root,automatic.rec,0,1);
  assert.equal(automatic.played.length,2,'clearing local extras leaves included audio');
  const mixed=setup(false,{rows:[]},bundledPack,'',{a_demo:'YWJjZA=='});
  const mixedRoot={_pos:0,querySelector:()=>({textContent:''})};
  mixed.P.referenceStart(mixedRoot,mixed.rec);
  assert.equal(mixed.native.length,1,'One native MP3 per recording');
  assert.equal(mixed.native[0].paused,false,'Normal Play starts native sound');
  assert.equal(mixed.native[0].src,'data:audio/mpeg;base64,YWJjZA==');
  mixed.P.referenceSync(mixedRoot,mixed.rec,2,.85);
  assert.equal(mixed.native[0].currentTime,2);
  assert.equal(mixed.native[0].playbackRate,.85);
  mixed.P.referenceSeek();mixed.P.referenceSync(mixedRoot,mixed.rec,2.1,1);
  assert.equal(mixed.native[0].currentTime,2.1,'Explicit seeks update the native recording');
  mixed.NS.S.settings.mute=true;mixed.P.referenceSync(mixedRoot,mixed.rec,2.1,1);
  assert.equal(mixed.native[0].muted,true);
  mixed.P.referenceStop();assert.equal(mixed.native[0].paused,true);
  assert.equal(mixed.played.length,0,'Native mix does not schedule separate Web Audio clips');
  console.log('PASS: automatic bundled playback, disclosure, speaker cues, pause/seek/speed, pack import, persistence and removal.');
})().catch(err=>{console.error(err);process.exitCode=1;});
