'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const dir of ['_site','writer-preview']){
  const html=fs.readFileSync(dir+'/index.html','utf8');
  for(const marker of ['NS_BUNDLED_REFERENCE_PACK','NS_CONTINUOUS_REFERENCE_TRACKS','private-reference-audio','data:audio/mpeg;base64,'])assert.ok(!html.includes(marker),dir+' contains '+marker);
  assert.ok(html.includes('memo-body'),dir+' retains recording captions');
  for(const name of fs.readdirSync(dir,{recursive:true}))assert.ok(!/\.(mp3|wav|m4a|ogg)$/i.test(name),dir+' contains '+name);
}
console.log('PASS: Reader and Writer have no bundled voice audio; timed recording UI retained.');


/* Run the actual shared rate helper and timed player with a controlled animation
   clock: the faster speeds must change both captions and reviewed coverage. */
const vm=require('node:vm');
const apps=fs.readFileSync('src/apps.js','utf8');
const helper=apps.slice(apps.indexOf('  P.playbackRates ='),apps.indexOf('  function applyPlaybackRate'));
assert.ok(helper.includes('P.savedPlaybackRate'));
const player=fs.readFileSync('player-experience.js','utf8').split('  // Do not load or play recordings, even when an older save contains their references.')[0]+'})();';
function exercise(rate){
  let now=0,frame=null,heard=false;
  const elements=new Map();
  function element(){
    return {value:'',textContent:'',style:{},classList:{toggle(){}},addEventListener(type,fn){this[type]=fn;},setAttribute(){},querySelector:node,querySelectorAll(){return [];}};
  }
  function node(selector){if(!elements.has(selector))elements.set(selector,element());return elements.get(selector);}
  const root={dataset:{aid:'sample'},isConnected:true,querySelector:node,querySelectorAll(){return [];}};
  const a={id:'sample',dur:4,lines:[{s:0,who:'a',x:'Start'},{s:1,who:'a',x:'Next'}]};
  const P={dur:r=>r.dur,cur:null};
  const NS={player:P,S:{settings:{playbackRate:rate}},ui:{island(){},toast(){}},ic:{},esc:String,tr:String,
    rec:()=>a,char:()=>({name:'Speaker'}),dur:String,save(){},viewed(){},flag(k){if(k==='heard:sample')heard=true;}};
  const context={window:{NS,NSCaptions:{schedule:(s,e,x)=>[{time:s,text:x}]}},NS,P,
    document:{hidden:false,querySelectorAll:()=>[node('.memo-speed select')]},performance:{now:()=>now},
    requestAnimationFrame(fn){frame=fn;return 1;},cancelAnimationFrame(){frame=null;}};
  vm.createContext(context);vm.runInContext(helper,context);vm.runInContext(player,context);
  assert.equal(P.savedPlaybackRate(),rate);
  P.bind(root);assert.equal(node('.memo-speed select').value,String(rate));root._play();
  function tick(){now+=250;const f=frame;assert.ok(f);f(now);}
  tick();assert.equal(root._pos,rate*.25);
  while(root._pos<1)tick();
  assert.equal(node('.sx').textContent,'Next');
  // Change to 2x while playing: the next frame uses the new rate immediately.
  const select=node('.memo-speed select');select.value='2';select.change();
  assert.equal(P.savedPlaybackRate(),2);
  const from=root._pos;tick();assert.equal(root._pos,from+.5);
  while(frame)tick();
  assert.equal(root._pos,4);assert.ok(heard,'full fast playback must count as reviewed');
  assert.equal(NS.S.recordingCoverage.sample[0][0],0);
  assert.equal(NS.S.recordingCoverage.sample[0][1],4);
  NS.S.settings.playbackRate=99;assert.equal(P.savedPlaybackRate(),1);
}
for(const rate of [1,.85,.75,1.25,1.5,1.75,2])exercise(rate);
for(const dir of ['_site','writer-preview']){
  const html=fs.readFileSync(dir+'/index.html','utf8');
  assert.ok(html.includes('P.playbackRates.map(rate=>'),dir+' missing speed menu');
  assert.ok(html.includes('P.savedPlaybackRate()'),dir+' missing shared rate');
}
console.log('PASS: all seven speeds, captions, mid-play rate changes, full review coverage and both distributions.');
