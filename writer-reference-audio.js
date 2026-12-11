/* Edited reference speech for the fictional timing preview, plus optional browser-local extras. */
(() => {
  'use strict';
  const NS=window.NS;
  const bundled=window.NS_BUNDLED_REFERENCE_PACK;
  const continuous=window.NS_CONTINUOUS_REFERENCE_TRACKS||{};
  const mode=new URLSearchParams(location.search).get('referenceAudio');
  if(!NS?.player || mode==='0' || (!bundled && !window.NS_LOCAL_STUDIO && mode!=='1'))return;
  const P=NS.player, original=P.html, files=new Map(), banks=new Map(), urls=new Set();
  let audition=null, reference=null, context=null;
  const decoded=new WeakMap(), included=new WeakSet();
  let bundledCount=0;
  let cacheState='loading',cacheError=false,cacheEpoch=0,cacheWrite=Promise.resolve();
  const maxClipBytes=12*1024*1024,maxBankBytes=32*1024*1024,maxClips=384;
  const dbName='wkpj-private-reference-audio-v1';
  const speakers=['taehyung','jungkook','hoseok','jimin','seokjin','yoongi','namjoon','other','mayor','sehyun','kang','seoyoung','mira','yuna','jaehyun','mingyu'];
  const names={taehyung:'Taehyung',jungkook:'Jungkook',hoseok:'Hoseok',jimin:'Jimin',seokjin:'Seokjin',yoongi:'Yoongi',namjoon:'Namjoon',other:'Other voices',mayor:'Mayor',sehyun:'Sehyun',kang:'Kang',seoyoung:'Seoyoung',mira:'Mira',yuna:'Yuna',jaehyun:'Jaehyun',mingyu:'Mingyu'};
  function identify(name){
    if(/natural korean conversation|^other\b/i.test(name))return 'other';
    if(/\bRM\b|namjoon/i.test(name))return 'namjoon';
    if(/\bSuga\b|yoongi/i.test(name))return 'yoongi';
    if(/\bJin\b|seokjin/i.test(name))return 'seokjin';
    if(/\bJimin\b/i.test(name))return 'jimin';
    if(/J.Hope|hoseok/i.test(name))return 'hoseok';
    if(/Jung\s*Kook|jungkook/i.test(name))return 'jungkook';
    if(/\bV Talks\b|taehyung/i.test(name))return 'taehyung';
    return null;
  }
  function addClip(speaker,file){
    if(!speakers.includes(speaker)||!file||!file.name||file.size<1||file.size>maxClipBytes)return false;
    const bank=banks.get(speaker)||[];
    if(bank.some(x=>x.name===file.name&&x.size===file.size))return true;
    const count=[...banks.values()].reduce((n,b)=>n+b.length,0);
    const total=[...banks.values()].flat().reduce((n,f)=>n+f.size,0);
    if(count>=maxClips||total+file.size>maxBankBytes)return false;
    bank.push(file);banks.set(speaker,bank);if(!files.has(speaker))files.set(speaker,file);
    // Native mixed tracks do not require decoding every clip on page load.
    if(!Object.keys(continuous).length)decode(file);return true;
  }
  function dbOpen(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(Error('Local audio storage unavailable'));return;}
      const req=window.indexedDB.open(dbName,1);
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('bank'))req.result.createObjectStore('bank');};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Audio storage blocked'));
    });
  }
  async function dbRead(){
    const db=await dbOpen();
    try{return await new Promise((resolve,reject)=>{const tx=db.transaction('bank','readonly'),r=tx.objectStore('bank').get('clips');r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
  }
  async function dbWrite(rows){
    const db=await dbOpen();
    try{await new Promise((resolve,reject)=>{const tx=db.transaction('bank','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);tx.objectStore('bank').put(rows,'clips');});}finally{db.close();}
  }
  function bankStatus(){
    const n=[...banks.values()].reduce((sum,b)=>sum+b.length,0);
    const fr=NS.language()==='fr';
    if(bundledCount)return n+(fr?' extraits de référence · '+banks.size+' groupes de voix · inclus':' reference clips · '+banks.size+' voice groups · ready to play')+(n>bundledCount?(fr?' (+ extraits locaux)':' (+ local extras)'):'');
    if(cacheState==='loading'&&!n)return fr?'Chargement des références locales…':'Loading saved reference clips…';
    if(!n)return fr?'Aucun extrait importé. Importe le pack pour entendre les références.':'No reference clips loaded. Import the private pack to hear reference audio.';
    return n+(fr?' extraits de référence · '+banks.size+' groupes de voix':' reference clips · '+banks.size+' voice groups')+(cacheError?(fr?' · session uniquement':' · this session only'):(fr?' · stockage local':' · stored locally'));
  }
  function updateBankStatus(){document.querySelectorAll('.ref-bank-status').forEach(el=>{el.textContent=bankStatus();});}
  function refreshAll(){document.querySelectorAll('.wkpj-reference').forEach(refresh);updateBankStatus();}
  function persistBank(){
    const snapshot=[...banks.entries()].flatMap(([speaker,bank])=>bank.filter(file=>!included.has(file)).map(file=>({speaker,file})));
    cacheWrite=cacheWrite.catch(()=>{}).then(async()=>{try{await dbWrite(snapshot);cacheError=false;}catch{cacheError=true;}updateBankStatus();});
    return cacheWrite;
  }
  async function restoreBank(){
    const epoch=cacheEpoch;
    try{const rows=await dbRead();if(epoch===cacheEpoch&&Array.isArray(rows))for(const r of rows)addClip(r.speaker,r.file);}
    catch{cacheError=true;}
    finally{cacheState='ready';refreshAll();}
  }
  async function importPack(file){
    if(file.size>48*1024*1024)throw Error('Reference pack too large');
    return loadPack(JSON.parse(await file.text()),false);
  }
  function loadPack(data,isBundled){
    if(data.format!=='wkpj-reference-pack-v1'||!Array.isArray(data.clips)||data.clips.length>maxClips)throw Error('Invalid WKPJ reference pack');
    // Validate the entire pack before installing any of it.
    let bytes=0;
    const rows=data.clips.map(c=>{
      if(!speakers.includes(c.speaker)||typeof c.name!=='string'||c.name.length>150||!/^.+\.mp3$/i.test(c.name)||typeof c.data!=='string'||c.data.length>maxClipBytes*1.4)throw Error('Invalid reference clip');
      const raw=atob(c.data),b=Uint8Array.from(raw,x=>x.charCodeAt(0));
      if(!b.length||b.length>maxClipBytes||(bytes+=b.length)>maxBankBytes)throw Error('Reference pack exceeds local storage limit');
      return {speaker:c.speaker,file:new File([b],c.name,{type:'audio/mpeg'})};
    });
    let count=0;for(const r of rows)if(addClip(r.speaker,r.file)){if(isBundled)included.add(r.file);count++;}
    return count;
  }
  function loadBundled(){
    if(!bundled)return;
    try{bundledCount=loadPack(bundled,true);}catch(err){console.error('Bundled reference audio could not load',err);}
  }
  function defaultSpeaker(a){
    const who=(a.lines||[]).map(l=>l.who);
    const suspect=who.find(w=>speakers.includes(w)&&!['namjoon','seokjin'].includes(w));
    return suspect||who.find(w=>speakers.includes(w))||'other';
  }
  const esc=NS.esc;
  P.html=function(aid,opts){
    let html=original.call(this,aid,opts);const a=NS.rec('audio',aid);
    if(!a)return html;
    const selected=defaultSpeaker(a);
    // Always label the fiction and real-world reference speech separately.
    html=html.replace('<div class="memo-body">','<div class="memo-body"><div class="ref-disclosure" role="note" style="font-size:12px;padding:8px;margin-bottom:8px;border:1px solid #8887;border-radius:8px">'+esc(NS.language()==='fr'?'Aperçu sonore fictif : extraits d’entretiens réels montés au rythme du jeu. Les voix ne disent pas le dialogue fictif et les sous-titres ne sont pas leur traduction.':'Fictional audio preview: edited real interview excerpts timed to the game. The voices do not speak the fictional dialogue. Subtitles are not their translation.')+'</div><p class="ref-bank-status" role="status" style="font-size:12px;padding:0 8px">'+esc(bankStatus())+'</p><button class="ref-enable" type="button" style="font-size:12px;margin:4px 8px">'+esc(NS.language()==='fr'?'Activer le son':'Turn sound on')+'</button>');
    const panel='<details class="wkpj-reference" style="margin:12px 0;padding:10px;border:1px solid #8885;border-radius:12px">'+
      '<summary>Reference audio settings / Réglages des références audio</summary>'+
      '<p style="font-size:12px">Edited interview excerpts for timing preview. Not fictional dialogue, evidence or a translation. Any extra files you import stay in this browser.</p>'+
      '<p style="font-size:12px">The included excerpts are ready automatically. Press normal Play. Additional imports are optional and stay local to this website.</p>'+
      '<label>Import private pack or short MP3s <input class="ref-import" type="file" accept="audio/*,.mp3,.json,application/json" multiple></label> <button type="button" class="ref-clear">Clear extra saved audio</button>'+
      '<label style="display:block;margin:8px 0">Voice <select class="ref-speaker">'+speakers.map(s=>'<option value="'+s+'"'+(s===selected?' selected':'')+'>'+esc(names[s])+'</option>').join('')+'</select></label>'+
      '<p class="ref-status" role="status" style="font-size:12px"></p>'+
      '<audio class="ref-audio" controls preload="none" style="width:100%" playsinline></audio>'+
      '<div style="font-size:12px;margin-top:8px">Optional excerpt (seconds; duration fitting limited to 0.85–1.15×): <label>Start <input class="ref-start" type="number" min="0" step="0.1" value="0" style="width:65px"></label> <label>End <input class="ref-end" type="number" min="0" step="0.1" placeholder="end" style="width:65px"></label> <button type="button" class="ref-play">Play excerpt</button></div></details>';
    return html+panel.replace('class="wkpj-reference"','class="wkpj-reference" data-aid="'+esc(aid)+'" data-duration="'+Number(P.dur(a)||0)+'"').replace('</details>','<p style="font-size:12px">Timing audition: speaker turns only. Excerpts do not say the fictional lines.</p><button type="button" class="ref-timed">Audition timing</button> <button type="button" class="ref-stop">Stop</button><div class="ref-cue" role="status" style="font-size:12px"></div></details>');
  };
  function refresh(panel){
    const player=panel.querySelector('.ref-audio'),speaker=panel.querySelector('.ref-speaker').value,file=files.get(speaker);
    if(player.dataset.speaker!==speaker||player.dataset.name!==(file?.name||'')){
      player.pause();
      if(player.src.startsWith('blob:')){URL.revokeObjectURL(player.src);urls.delete(player.src);}
      player.removeAttribute('src');player.dataset.speaker=speaker;player.dataset.name=file?.name||'';
      if(file){const url=URL.createObjectURL(file);urls.add(url);player.src=url;}
      panel.querySelector('.ref-start').value='0';panel.querySelector('.ref-end').value='';
    }
    panel.querySelector('.ref-status').textContent=file?file.name:'No local reference loaded for '+names[speaker]+'.';
  }
  document.addEventListener('change',async e=>{
    const panel=e.target.closest?.('.wkpj-reference');if(!panel)return;
    if(e.target.matches('.ref-import')){
      const unknown=[],rejected=[];
      const incoming=[...(e.target.files||[])];e.target.value='';
      stopAudition();P.referenceStop();
      for(const file of incoming){
        if(/\.json$/i.test(file.name)){try{await importPack(file);}catch(err){rejected.push(err.message);}continue;}
        const speaker=identify(file.name);
        if(speaker){if(!addClip(speaker,file))rejected.push(file.name);}else unknown.push(file);
      }
      if(unknown.length===1){const speaker=panel.querySelector('.ref-speaker').value;if(!addClip(speaker,unknown[0]))rejected.push(unknown[0].name);}
      refreshAll();await persistBank();
      if(unknown.length>1)panel.querySelector('.ref-status').textContent='Some filenames could not be matched. Import them individually with the corresponding voice selected.';
      else if(rejected.length)panel.querySelector('.ref-status').textContent='Could not import: '+rejected.join(', ');
      else panel.querySelector('.ref-status').textContent=bankStatus();
    }else if(e.target.matches('.ref-speaker'))refresh(panel);
  });
  document.addEventListener('click',async e=>{
    const button=e.target.closest?.('.ref-clear');if(!button)return;
    if(typeof window.confirm==='function'&&!window.confirm('Remove extra locally saved audio? The included reference clips will remain.'))return;
    cacheEpoch++;stopAudition();P.referenceStop();banks.clear();files.clear();
    document.querySelectorAll('.wkpj-reference').forEach(panel=>{const a=panel.querySelector('.ref-audio');a.pause();a.removeAttribute('src');});
    for(const url of urls)URL.revokeObjectURL(url);urls.clear();
    loadBundled();refreshAll();await persistBank();
  });
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.wkpj-reference')&&e.target.open)refresh(e.target);},true);
  document.addEventListener('click',e=>{
    const enable=e.target.closest?.('.ref-enable');
    if(enable){
      const settings=NS.S?.settings;if(settings){settings.mute=false;if(!settings.vol)settings.vol=.65;NS.save?.();}
      const root=enable.closest('.player');
      if(root&&P.cur?.root===root){P.referenceStart(root,NS.rec('audio',root.dataset.aid));P.referenceSync(root,NS.rec('audio',root.dataset.aid),root._pos||0,Number(settings?.playbackRate)||1);}
      else if(root){P.bind(root);root._play?.();}
      return;
    }
    const timed=e.target.closest?.('.ref-timed'),stop=e.target.closest?.('.ref-stop');
    if(stop){stopAudition();return;}
    if(timed){startAudition(timed.closest('.wkpj-reference'));return;}
    const button=e.target.closest?.('.ref-play');if(!button)return;
    stopAudition();
    const panel=button.closest('.wkpj-reference');refresh(panel);
    const audio=panel.querySelector('.ref-audio');if(!audio.getAttribute('src'))return;
    const start=Math.max(0,Number(panel.querySelector('.ref-start').value)||0);
    const end=Number(panel.querySelector('.ref-end').value)||Infinity;
    if(end<=start){panel.querySelector('.ref-status').textContent='End must be after start.';return;}
    audio.dataset.end=String(end);
    // Fit a private excerpt to the recording length where possible; no false translation is shown.
    const target=Number(panel.dataset.duration);
    if(Number.isFinite(end)&&target>0)audio.playbackRate=Math.max(.85,Math.min(1.15,(end-start)/target));
    else audio.playbackRate=1;
    try{audio.currentTime=start;audio.play()?.catch(()=>{});}catch{}
  });
  document.addEventListener('timeupdate',e=>{
    const audio=e.target;if(audio.matches?.('.ref-audio')&&audio.currentTime>=Number(audio.dataset.end||Infinity))audio.pause();
  },true);
  document.addEventListener('play',e=>{
    if(!e.target.matches?.('.ref-audio'))return;
    stopAudition();P.stop();document.querySelectorAll('.ref-audio').forEach(a=>{if(a!==e.target)a.pause();});
  },true);
  function audioContext(){
    if(context)return context;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return null;
    try{return context=new AC();}catch{return null;}
  }
  function decode(file){
    if(decoded.has(file))return decoded.get(file);
    const ctx=audioContext(),entry={buffer:null,done:false};
    decoded.set(file,entry);
    if(!ctx){entry.done=true;return entry;}
    file.arrayBuffer().then(b=>ctx.decodeAudioData(b)).then(buffer=>{
      entry.buffer=buffer;entry.done=true;
    }).catch(()=>{entry.done=true;});
    return entry;
  }
  function releaseReferenceNode(){
    const r=reference;if(!r?.node)return;
    const node=r.node,gain=r.gain;
    r.node=null;r.gain=null;
    try{
      const now=context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.008);
      node.stop(now+.035);
    }catch{}
  }
  P.referenceStop=function(){
    if(reference?.native){reference.native.pause();reference.native.removeAttribute('src');}
    releaseReferenceNode();reference=null;
  };
  P.referenceStart=function(root,a){
    P.referenceStop();stopAudition();
    document.querySelectorAll('.ref-audio').forEach(x=>x.pause());
    if(continuous[a.id]){
      const audio=new Audio('data:audio/mpeg;base64,'+continuous[a.id]);
      audio.preload='auto';audio.playsInline=true;audio.preservesPitch=true;
      const settings=NS.S?.settings||{};
      audio.muted=!!settings.mute;audio.volume=Number.isFinite(settings.vol)?Math.max(0,Math.min(1,settings.vol)):.65;
      audio.playbackRate=[1,.85,.75].includes(Number(settings.playbackRate))?Number(settings.playbackRate):1;
      const status=root.querySelector('.memo-status');
      const r=reference={root,aid:a.id,native:audio,seek:true,last:null};
      const fail=()=>{r.failed=true;if(reference===r&&status)status.textContent=NS.language()==='fr'?'Son bloqué. Appuyez sur Activer le son.':'Audio blocked. Tap Turn sound on.';};
      audio.addEventListener('loadedmetadata',()=>{if(reference===r){audio.currentTime=Math.min(root._pos||0,Math.max(0,audio.duration-.02));r.seek=false;}},{once:true});
      audio.addEventListener('error',fail);
      if(status)status.textContent=audio.muted||audio.volume===0?(NS.language()==='fr'?'Son coupé.':'Sound muted.'):'';
      // Call from the actual Play gesture. Native MP3 avoids suspended AudioContext and per-cue decoding.
      try{audio.play()?.catch(fail);}catch{fail();}
      return;
    }
    if(bundled?.reviewed)return; // Never fall back to a different or unreviewed voice.
    if(!banks.size&&cacheState!=='loading')return;
    const ctx=audioContext();if(!ctx)return;
    const status=root.querySelector('.ref-disclosure');
    reference={root,aid:a.id,cue:-2,last:null,rate:null,node:null,gain:null};
    if(ctx.state!=='running')ctx.resume().catch(()=>{if(status)status.textContent='Reference audio could not start. Tap Pause and Play to retry. Captions are fictional dialogue, not translations.';});
  };
  P.referenceClock=function(root,a){
    const r=reference;
    if(!r||r.root!==root||r.aid!==a.id||!r.native||r.failed)return null;
    if(r.native.ended)return P.dur(a);
    if(r.seek||r.native.readyState<2)return root._pos||0;
    return r.native.currentTime;
  };
  P.referenceSeek=function(){
    if(reference){if(reference.native)reference.seek=true;else{releaseReferenceNode();reference.cue=-2;}reference.last=null;}
  };
  P.referenceSync=function(root,a,sec,rate){
    const r=reference;
    if(!r||r.root!==root||r.aid!==a.id)return;
    if(r.native){
      const audio=r.native,settings=NS.S?.settings||{};
      audio.muted=!!settings.mute;audio.volume=Number.isFinite(settings.vol)?Math.max(0,Math.min(1,settings.vol)):.65;
      if(audio.playbackRate!==rate)audio.playbackRate=rate;
      if(audio.readyState>0&&Number.isFinite(audio.duration)&&(r.seek||Math.abs(audio.currentTime-sec)>.65)){
        audio.currentTime=Math.max(0,Math.min(sec,audio.duration-.02));r.seek=false;
      }
      return;
    }
    if(!context)return;
    if(document.hidden||context.state!=='running'){releaseReferenceNode();r.cue=-2;return;}
    const lines=a.lines||[];
    let i=-1;while(i+1<lines.length&&lines[i+1].s<=sec+.01)i++;
    const changed=r.cue!==i||r.rate!==rate||(r.last!==null&&Math.abs(sec-r.last)>.45);
    r.last=sec;
    const settings=NS.S?.settings||{},volume=settings.mute?0:(Number.isFinite(settings.vol)?Math.max(0,Math.min(1,settings.vol)):.65);
    if(!changed){
      if(r.gain&&r.volume!==volume){r.gain.gain.setTargetAtTime(volume,context.currentTime,.015);r.volume=volume;}
      return;
    }
    releaseReferenceNode();r.cue=i;r.rate=rate;r.volume=volume;
    if(i<0||sec>=P.dur(a)-.02)return;
    const line=lines[i],slot=(lines[i+1]?.s??P.dur(a))-line.s;
    if(line.who==='sfx'||/^\s*[.…]+\s*$/.test(line.x||'')||slot<=0)return;
    const speaker=speakers.includes(line.who)?line.who:'other';
    const bank=banks.get(speaker)||[];
    if(!bank.length){if(cacheState==='loading')r.cue=-2;return;}
    const candidates=bank.map((file,j)=>({j,entry:decode(file)}));
    const ready=candidates.filter(x=>x.entry.buffer).map(x=>{
      const d=x.entry.buffer.duration;
      return {...x,d,score:Math.abs(d-slot)+Math.max(0,d-slot*1.12)*4,rotate:(x.j-i%bank.length+bank.length)%bank.length};
    }).sort((x,y)=>x.score-y.score||x.rotate-y.rotate);
    if(!ready.length){if(candidates.some(x=>!x.entry.done))r.cue=-2;return;}
    const choice=ready[0],elapsed=Math.max(0,sec-line.s);
    const fit=Math.max(.9,Math.min(1.12,choice.d/slot));
    const offset=elapsed*fit,remaining=Math.min(choice.d-offset,(slot-elapsed)*fit);
    if(remaining<=.025||rate<=0)return;
    try{
      const node=context.createBufferSource(),gain=context.createGain(),now=context.currentTime;
      node.buffer=choice.entry.buffer;node.playbackRate.value=fit*rate;
      node.connect(gain);gain.connect(context.destination);
      const realDuration=remaining/(fit*rate),fade=Math.min(.025,realDuration/3);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(volume,now+fade);
      gain.gain.setValueAtTime(volume,now+Math.max(fade,realDuration-fade));
      gain.gain.linearRampToValueAtTime(0,now+realDuration);
      r.node=node;r.gain=gain;
      node.onended=()=>{try{node.disconnect();gain.disconnect();}catch{}if(r.node===node){r.node=null;r.gain=null;}};
      node.start(now,offset,remaining);
    }catch{r.node=null;r.gain=null;}
  };
  function stopAudition(){
    if(!audition)return;
    const s=audition;audition=null;clearTimeout(s.timer);s.audio.pause();s.audio.removeAttribute('src');
    if(s.url)URL.revokeObjectURL(s.url);
    s.status.textContent='Reference timing audition stopped.';
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudition();if(reference?.native){P.stop();return;}releaseReferenceNode();if(reference)reference.cue=-2;}});
  function startAudition(panel){
    stopAudition();P.stop();document.querySelectorAll('.ref-audio').forEach(x=>x.pause());
    const a=NS.rec('audio',panel.dataset.aid);if(!a)return;
    const lines=a.lines||[],duration=P.dur(a),status=panel.querySelector('.ref-cue');
    const audio=new Audio();audio.preload='auto';audio.preservesPitch=true;
    const s=audition={audio,status,panel,url:null,timer:null,started:performance.now(),index:0,counts:new Map()};
    function next(){
      if(audition!==s)return;
      if(!panel.isConnected||s.index>=lines.length){stopAudition();return;}
      const i=s.index++,line=lines[i],slot=Math.max(0,(lines[i+1]?.s??duration)-line.s),speaker=speakers.includes(line.who)?line.who:'other';
      audio.pause();audio.removeAttribute('src');if(s.url){URL.revokeObjectURL(s.url);s.url=null;}
      const bank=banks.get(speaker)||[],n=s.counts.get(speaker)||0;
      if(line.who==='sfx'||/^\s*[.…]+\s*$/.test(line.x||'')){status.textContent='Pause / room tone · '+slot.toFixed(1)+' s';}
      else if(bank.length){
        // Prepared excerpts carry their duration in the filename. Prefer a whole
        // phrase that fits the slot; rotate ties so the audition is less repetitive.
        const ranked=bank.map((file,j)=>{const d=Number(file.name.match(/\s(\d+(?:\.\d+)?)s\.mp3$/i)?.[1]);return {file,d,score:Number.isFinite(d)?Math.abs(d-slot)+Math.max(0,d-slot*1.12)*4:100,rotate:(j-n%bank.length+bank.length)%bank.length};}).sort((x,y)=>x.score-y.score||x.rotate-y.rotate);
        const choice=ranked[0],file=choice.file;
        s.counts.set(speaker,n+1);s.url=URL.createObjectURL(file);audio.src=s.url;
        audio.playbackRate=Number.isFinite(choice.d)&&slot>0?Math.max(.9,Math.min(1.12,choice.d/slot)):1;
        status.textContent='Reference: '+names[speaker]+' · '+slot.toFixed(1)+' s (not dialogue)';
        audio.play()?.catch(()=>{if(audition===s)status.textContent='Playback blocked: tap Audition timing again.';});
      }else status.textContent='No local reference for '+names[speaker]+' · '+slot.toFixed(1)+' s';
      const end=(lines[i+1]?.s??duration)*1000;
      s.timer=setTimeout(next,Math.max(0,end-(performance.now()-s.started)));
    }
    if(lines.length&&lines[0].s>0)s.timer=setTimeout(next,lines[0].s*1000);else next();
  }
  const observer=new MutationObserver(records=>{
    if(audition&&!audition.panel.isConnected)stopAudition();
    for(const r of records)for(const n of r.removedNodes){
      if(n.nodeType!==1)continue;
      const audios=n.matches?.('.ref-audio')?[n]:[...n.querySelectorAll('.ref-audio')];
      for(const a of audios){if(a.isConnected)continue;a.pause();if(a.src.startsWith('blob:')){URL.revokeObjectURL(a.src);urls.delete(a.src);}}
    }
  });
  observer.observe(document.body,{childList:true,subtree:true});
  loadBundled();restoreBank();
  window.addEventListener('pagehide',()=>{stopAudition();for(const url of urls)URL.revokeObjectURL(url);urls.clear();});
})();