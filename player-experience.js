/* Player-only experience: silent live captions and paced investigation chat. */
(() => {
  "use strict";
  const NS=window.NS, P=NS.player, ui=NS.ui;
  const text=(en,fr)=>NS.copy?NS.copy(en,fr):NS.language()==="fr"?fr:en;
  const esc=NS.esc;
  const label=(root,on)=>{const b=root.querySelector(".pp");b.innerHTML=on?NS.ic.pause:NS.ic.play;b.setAttribute("aria-label",NS.tr(on?"Pause":"Play"));};
  P.syncVolume=()=>{};
  P.stop=function(){
    P.referenceStop?.();
    const s=P.cur;if(!s)return;
    P.cur=null;cancelAnimationFrame(s.frame||0);
    label(s.root,false);ui.island(null);if(NS.S)NS.save();
  };
  ui.stopAudio=P.stop;
  P.stopWithin=function(container){if(P.cur&&container.contains(P.cur.root))P.stop();};
  P.bind=function(root){
    if(!root||root._silentBound)return;
    const a=NS.rec("audio",root.dataset.aid);if(!a)return;
    root._silentBound=true;
    const wave=root.querySelector(".wave"),speed=root.querySelector(".memo-speed select"),bars=wave.querySelectorAll("i");
    const duration=Math.max(.1,P.dur(a)),lines=a.lines||[];
    const review=()=>NS.S.recordingCoverage||(NS.S.recordingCoverage={});
    const ranges=()=>review()[a.id]||(review()[a.id]=[]);
    function addCoverage(from,to){const next=[...ranges(),[from,to]].sort((a,b)=>a[0]-b[0]),merged=[];for(const r of next){const prev=merged[merged.length-1];if(prev&&r[0]<=prev[1]+.03)prev[1]=Math.max(prev[1],r[1]);else merged.push(r.slice());}review()[a.id]=merged;}
    function complete(){return ranges().length===1&&ranges()[0][0]<=.05&&ranges()[0][1]>=duration-.05;}
    const spoken=l=>l.x==="The true one."?(NS.copy?NS.copy(l.x,"La vraie.","La de verdad."):text(l.x,"La vraie.")):(NS.catalog?NS.field(l,'x'):NS.tr(l.x));
    const pages=lines.map((l,i)=>window.NSCaptions.schedule(l.s,lines[i+1]?.s??duration,spoken(l)));
    const who=root.querySelector(".who"),sub=root.querySelector(".sx"),tx=root.querySelectorAll(".tx [data-i]");
    let lastCue=-2,lastPage=-2;
    const rate=()=>[1,.85,.75].includes(Number(NS.S.settings.playbackRate))?Number(NS.S.settings.playbackRate):1;
    root._pos=0;root._duration=()=>duration;
    // Keep the decorative waveform even when the case file has no recorded waveform.
    if(!(a.waveform||[]).length)bars.forEach((b,i)=>b.style.height=(12+((i*37+i*i*11)%72))+"%");
    speed.value=String(rate());
    speed.addEventListener("change",()=>{
      NS.S.settings.playbackRate=Number(speed.value);NS.save();
      document.querySelectorAll(".player .memo-speed select").forEach(s=>s.value=String(rate()));
    });
    function paint(value,caption){
      const sec=Math.max(0,Math.min(duration,value)),p=sec/duration;
      root._pos=sec;
      if(P.cur?.root===root)P.referenceSync?.(root,a,sec,rate());
      root.querySelector(".pc").textContent=NS.dur(sec);
      root.querySelector(".pr").textContent="-"+NS.dur(duration-sec);
      wave.querySelector(".ph").style.left=(p*100)+"%";
      wave.setAttribute("aria-valuenow",String(Math.round(sec)));
      wave.setAttribute("aria-valuetext",NS.dur(sec)+" / "+NS.dur(duration));
      bars.forEach((b,i)=>b.classList.toggle("p",i/bars.length<p));
      if(!caption)return;
      let i=-1;while(i+1<lines.length&&lines[i+1].s<=sec+.025)i++;
      const all=pages[i]||[];let j=0;while(j+1<all.length&&all[j+1].time<=sec+.025)j++;
      if(i===lastCue&&j===lastPage)return;
      lastCue=i;lastPage=j;
      who.textContent=i<0?NS.tr("SUBTITLES"):(NS.char(lines[i].who).name||lines[i].who||"");
      sub.textContent=all[j]?.text||"";
      tx.forEach((r,k)=>r.classList.toggle("cur",i===k));
    }
    root._seek=sec=>{P.referenceSeek?.();paint(sec,true);};
    root._play=()=>{
      P.stop();if(root._pos>=duration-.05)paint(0,true);
      const s=P.cur={root,last:performance.now(),frame:0};
      label(root,true);ui.island({kind:"audio"});NS.viewed("audio",a.id);
      P.referenceStart?.(root,a);
      paint(root._pos,true);
      function tick(now){
        if(P.cur!==s)return;
        if(!root.isConnected){P.stop();return;}
        const delta=Math.min(.25,Math.max(0,(now-s.last)/1000));s.last=now;
        const from=root._pos,nativeTime=P.referenceClock?.(root,a);
        paint(nativeTime==null?from+delta*rate():Math.max(from,nativeTime),true);if(!document.hidden){addCoverage(from,root._pos);}
        if(root._pos>=duration){P.stop();NS.save();if(complete())NS.flag("heard:"+a.id);else ui.toast(text("Review the skipped sections to finish this recording.","Lisez les passages sautés pour terminer cet enregistrement."));return;}
        s.frame=requestAnimationFrame(tick);
      }
      s.frame=requestAnimationFrame(tick);
    };
    wave.addEventListener("keydown",e=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
      e.preventDefault();root._seek(e.key==="Home"?0:e.key==="End"?duration:root._pos+(e.key==="ArrowRight"?5:-5));
    });
    paint(0,false);
  };
  // Do not load or play recordings, even when an older save contains their references.
  NS.audioUrl=()=>null;
  const oldChoose=NS.choose;
  const originalRun=NS.runActions;
  // One queue per live conversation, including messages from separate story events.
  const threadOf=a=>a.me||a.msg||null;
  // Story actions may contain several separate sentences. Deliver each as its own
  // bubble, but retain the canonical evidence ID and all effects on the last one.
  const splitCanonical=value=>String(value||"").trim().replace(/\.{2,}/g,"…")
    .replace(/\b(Mr|Mrs|Ms|Dr|Det|Supt|Sr|Sra|Dra|Mme|Mlle|M)\.(?=\s)/gi,"$1")
    .replace(/\b([A-Z])\.(?=\s+[A-Z])/g,"$1")
    .replace(/\.(?=[”"’']?(?:\s|$))/g,"\v")
    .replace(/([?!])\s+(?=[\p{L}¿¡])/gu,"$1\v")
    .split(/[\v\n]+/).map(x=>x.trim()).filter(x=>x&&!/^[”"’']$/.test(x));
  NS.chatText=a=>{
    const raw=a.chatFull||a.x||"";
    const full=String(a.localeKey&&NS.catalog ? NS.catalog.read(a.localeKey,raw) : NS.tr(raw));
    if(!a.chatFull||!a.chatCount)return full;
    const parts=splitCanonical(full);
    if(parts.length>=a.chatCount){
      const start=Math.floor(a.chatIndex*parts.length/a.chatCount),end=Math.floor((a.chatIndex+1)*parts.length/a.chatCount);
      return parts.slice(start,end).join(". ");
    }
    // A changed language may have fewer sentences: split into nonempty word groups.
    const words=full.trim().split(/\s+/);
    const start=Math.floor(a.chatIndex*words.length/a.chatCount),end=Math.floor((a.chatIndex+1)*words.length/a.chatCount);
    return words.slice(start,end).join(" ");
  };
  function expandMessages(acts){
    return acts.flatMap(a=>{
      if(!threadOf(a)||!a.x||a.chatCount||a.img||a.doc||a.aud||a.att)return [a];
      const en=splitCanonical(a.x),fr=splitCanonical(window.NS_LOCALES?.fr?.[a.x]||a.x);
      const n=Math.min(en.length,fr.length,4);
      if(n<2)return [a];
      const id=a.id||("tm_"+Date.now()+"_"+Math.random().toString(36).slice(2,10));
      return Array.from({length:n},(_,i)=>{
        const last=i===n-1;
        const part=last?{...a}:{d:i===0?a.d:.15,...(a.me?{me:a.me,confirmed:a.confirmed}:{msg:a.msg}),silent:a.silent};
        return {...part,d:i===0?a.d:.15,id:last?id:id+"__p"+(i+1),x:en.slice(Math.floor(i*en.length/n),Math.floor((i+1)*en.length/n)).join(". "),localeKey:a.localeKey,chatFull:a.x,chatIndex:i,chatCount:n,chatFinal:last,sourceKey:last?a.sourceKey:undefined};
      });
    });
  }
  const typingDuration=a=>{
    const count=[...NS.chatText(a)].length;
    return a.me?Math.max(1.0,Math.min(7,.5+count/19)):Math.max(1.25,Math.min(10,.65+count/16));
  };
  const pauseBefore=a=>a.me?.32:.8;
  const isFast=()=>window.NS_FAST&&window.NS_FAST!==1;
  let batchSeq=0;
  NS.runActions=function(acts,srcId){
    if(!acts?.length)return;
    if(isFast())return originalRun(acts,srcId);
    let due=Date.now();
    const batch=due+":"+(++batchSeq)+":"+Math.random().toString(36).slice(2,8);
    const tails=new Map();
    for(const p of NS.S.pending){
      const thread=threadOf(p.a);if(thread)tails.set(thread,Math.max(tails.get(thread)||0,p.due));
    }
    expandMessages(NS.prepareReplies ? NS.prepareReplies(acts,srcId) : acts).forEach((a,i)=>{
      const delay=Math.max(0,Number(a.d)||0)*1000,thread=threadOf(a);
      let typingStart=null;
      if(thread){
        const typing=typingDuration(a)*1000;
        due=Math.max(due+delay,Math.max(due,tails.get(thread)||0)+pauseBefore(a)*1000+typing);
        typingStart=due-typing;
        tails.set(thread,due);
      }else due+=delay;
      NS.S.pending.push({src:srcId||"x",batch,i,a,due,typingStart});
    });
    NS.save();NS.tick();
  };
  // If a reader returns to an active chat after a suspension, do not dump the
  // backlog at the engine's 450 ms tick rate. Preserve order and trailing flags.
  NS.pacePending=function(now){
    if(!NS.S||isFast())return;
    const thread=ui.viewingThread?.();
    if(!thread||document.hidden)return;
    const pending=NS.S.pending;
    const next=pending.filter(p=>threadOf(p.a)===thread).sort((a,b)=>a.due-b.due)[0];
    if(!next||next.due>=now-900)return;
    const ordered=[...pending].sort((a,b)=>a.due-b.due);
    const originalDue=next.due,typing=typingDuration(next.a)*1000,shift=now+pauseBefore(next.a)*1000+typing-originalDue;
    const moved=new Set();
    for(const q of ordered){
      if(q===next||q.due>=originalDue&&(threadOf(q.a)===thread||q.batch&&moved.has(q.batch)||!q.batch&&q.src===next.src&&q.i>=next.i)){
        q.due+=shift;
        if(threadOf(q.a))q.typingStart=(q.typingStart??(q.due-shift-typingDuration(q.a)*1000))+shift;
        if(q.batch)moved.add(q.batch);
      }
    }
    next.typingStart=next.due-typing;
    NS.save();
  };
  NS.typingInfo=function(thread){
    if(!NS.S||!thread)return null;
    const now=Date.now();
    const p=NS.S.pending.filter(p=>threadOf(p.a)===thread).sort((a,b)=>a.due-b.due)[0];
    if(!p)return null;
    const start=p.typingStart??p.due-3500;
    if(now<start)return null;
    return {side:p.a.me?"me":"them",draft:NS.chatText(p.a),sender:p.a.from||p.a.msg,key:p.batch+":"+p.i,progress:Math.max(0,Math.min(1,(now-start)/Math.max(1,p.due-start)))};
  };
  NS.typingFor=thread=>NS.typingInfo(thread)?.side||false;
  NS.composingFor=thread=>!!NS.S?.pending.some(p=>threadOf(p.a)===thread);
  NS.choose=function(did,idx){
    if(NS.S.replyDrafts?.[did]) {
      if(!NS.composingFor(NS.S.replyDrafts[did].thread)) NS.sendReplyDraft(did,idx);
      return;
    }
    const d=NS.rec("dialogues",did),o=d?.opts?.[idx];
    if(!d||!o||!NS.okReal(d.req)||NS.S.chosen[did]!==undefined||(o.req&&!NS.okReal(o.req)))return;
    if(o.silent)return oldChoose(did,idx);
    const thread=d.thread||"namjoon";
    if(NS.composingFor(thread))return;
    NS.S.chosen[did]=idx;
    const flags=["c:"+did,"c:"+did+":"+idx].concat(o.flag||[]);
    NS.runActions([{me:thread,confirmed:true,x:o.say||o.label,flag:flags},...(o.then||[])],"dlg:"+did);
    NS.save();
  };
  NS.typingMarkup=thread=>{
    const side=NS.typingFor(thread);
    return side==="them"?'<div class="typing" aria-label="'+esc(text("Typing","Écrit"))+'"><i></i><i></i><i></i></div>':"";
  };
  NS.composerMarkup=(thread,fallback)=>{
    const info=NS.typingInfo(thread);
    if(info?.side!=="me")return esc(fallback);
    return '<span class="wkpj-compose" data-thread="'+esc(thread)+'" data-typing-key="'+esc(info.key)+'">'+esc([...info.draft].slice(0,Math.floor(info.progress*[...info.draft].length)).join(""))+'</span><span class="wkpj-send" aria-hidden="true">↑</span>';
  };
  NS.updateComposer=()=>{
    document.querySelectorAll(".wkpj-compose").forEach(el=>{
      const info=NS.typingInfo(el.dataset.thread);
      if(info?.side!=="me")return;
      const chars=[...info.draft];el.textContent=chars.slice(0,Math.floor(info.progress*chars.length)).join("");
    });
  };
  const style=document.createElement("style");
  style.textContent=".typing.wkpj-outgoing{margin:6px 0 0 auto;background:var(--blue)}.typing.wkpj-outgoing i{background:white}.wkpj-compose{color:var(--label);text-align:left;overflow-wrap:anywhere;white-space:pre-wrap;min-width:0;flex:1}.wkpj-send{flex:none;background:var(--blue);color:white;border-radius:50%;width:26px;height:26px;font:bold 22px/25px system-ui;text-align:center;margin-left:6px}";
  document.head.append(style);
})();

/* Follow-up interviews: sequential, persistent two-sided typing. */
(() => {
  "use strict";
  const NS=window.NS,ui=NS.ui,esc=NS.esc;
  const tr=(en,fr)=>NS.copy?NS.copy(en,fr):NS.language()==="fr"?fr:en;
  let previous="";
  function queue(s){return s.pace||(s.pace=[]);}
  NS.ivBusy=s=>!!s?.pace?.length;
  NS.ivQueue=(s,lines)=>{
    const q=queue(s);
    let at=Math.max(Date.now(),q[q.length-1]?.due||0);
    for(const l of lines||[]){
      const speaking=l.w!=="sys"&&l.w!=="ev"&&!l.flag;
      const len=[...String(l.localeKey&&NS.catalog?NS.catalog.read(l.localeKey,l.x):NS.tr(l.x||""))].length;
      const reaction=l.beat==="silence"?1.5:l.beat==="hesitate"?.95:l.beat==="interrupt"?.05:speaking?(l.w==="me"?.18:.45):.18;
      const duration=speaking?Math.max(l.w==="me"?1.2:1.6,Math.min(l.w==="me"?7:10,.6+len/(l.w==="me"?17:14))):.2;
      const start=at+reaction*1000,due=start+duration*1000;
      q.push({line:{w:l.w,x:l.x,k:l.k,flag:l.flag,localeKey:l.localeKey,pointerSource:l.pointerSource},start,due});
      at=due;
    }
  };
  NS.ivFlag=(s,flag)=>NS.ivQueue(s,[{flag}]);
  NS.ivReadNow=s=>{
    for(const entry of queue(s).splice(0)){
      if(entry.line.flag)NS.flag(entry.line.flag);
      else s.log.push(entry.line);
    }
    NS.save();
  };
  function info(s){
    const p=s?.pace?.[0],now=Date.now();
    if(!p||now<p.start||p.line.flag||["sys","ev"].includes(p.line.w))return null;
    return {side:p.line.w==="me"?"me":"them",draft:String(p.line.localeKey&&NS.catalog?NS.catalog.read(p.line.localeKey,p.line.x):NS.tr(p.line.x||"")),key:String(p.start)+":"+String(p.due),progress:Math.max(0,Math.min(1,(now-p.start)/(p.due-p.start)))};
  }
  NS.ivPacingMarkup=(s,iv)=>{
    const i=info(s),p=s?.pace?.[0];
    if(!NS.ivBusy(s)||!i||!p)return "";
    const chars=[...i.draft],draft=chars.slice(0,Math.floor(i.progress*chars.length)).join("");
    return '<div class="iv-line iv-active '+(i.side==="me"?"iv-officer":"iv-witness")+'"><span class="iv-speaker" data-verbatim>'+esc(NS.ivTranscriptSpeaker(p.line.w))+'</span><p class="iv-text"><span class="iv-live-text" data-verbatim data-iv="'+esc(iv.id)+'" data-typing-key="'+esc(i.key)+'">'+esc(draft)+'</span><span class="iv-caret" aria-hidden="true"></span></p></div>';
  };
  setInterval(()=>{
    if(!NS.S)return;
    const route=ui.route?.(),viewing=NS.D().app==="evidence"&&route?.v==="interview"?route.id:null;
    let changed=false,save=false;
    for(const [id,s] of Object.entries(NS.S.iv||{})){
      const p=s.pace?.[0];if(!p||p.due>Date.now())continue;
      if(viewing===id&&!document.hidden&&p.due<Date.now()-900&&!p.line.flag&&!["sys","ev"].includes(p.line.w)){
        const shift=Date.now()+650-p.start;
        for(const q of s.pace){q.start+=shift;q.due+=shift;}
        save=true;changed=true;continue;
      }
      s.pace.shift();
      if(p.line.flag)NS.flag(p.line.flag);
      else s.log.push(p.line);
      save=true;if(viewing===id)changed=true;
    }
    if(save)NS.save();
    if(!viewing){previous="";return;}
    const s=NS.S.iv?.[viewing],i=info(s),state=viewing+":"+(i?.key||"waiting")+":"+NS.ivBusy(s);
    if(changed||state!==previous){previous=state;ui.rerender();}
    if(i){
      const el=document.querySelector(".iv-live-text");
      if(el&&el.dataset.iv===viewing&&el.dataset.typingKey===i.key){
        const sc=el.closest(".iv-scroll"),follow=sc&&sc.scrollHeight-sc.scrollTop-sc.clientHeight<90;
        const chars=[...i.draft];el.textContent=chars.slice(0,Math.floor(i.progress*chars.length)).join("");
        if(follow)sc.scrollTop=sc.scrollHeight;
      }
    }
  },120);
})();


/* Manual clue collection, discovery tracking, and non-spoiling evidence navigation. */
(()=>{
"use strict";
const NS=window.NS,ui=NS.ui;
NS.ensureManualPins=()=>{
 NS.syncBoardPeople?.();
 const S=NS.S;if(!S||S.manualPinsV1)return;
 S.poiAdded=S.poiAdded||{};
 for(const id of Object.keys(S.board?.links||{})){
  const l=NS.rec("board",id);if(!l)continue;
  for(const c of [l.a,l.b])if(c&&c!=="jimin")S.poiAdded[c]=S.poiAdded[c]||Date.now();
 }
 S.manualPinsV1=true;NS.save();
};
NS.togglePersonPin=id=>{
 NS.ensureManualPins();
 if(NS.S.poiAdded[id])delete NS.S.poiAdded[id];
 else if(NS.char(id).known&&NS.okReal(NS.char(id).known)){NS.S.poiAdded[id]=Date.now();NS.flag("flagged:"+id);}
 NS.save();
};
const mark=k=>{if(NS.S&&!NS.has("seen:"+k))NS.flag("seen:"+k);};
const timers=new WeakMap();
let observer;
if("IntersectionObserver" in window){
 observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   const el=e.target,k=el.dataset.lp;
   clearTimeout(timers.get(el));
   if(e.isIntersecting&&e.intersectionRatio>=.45&&k){
    timers.set(el,setTimeout(()=>{if(el.isConnected&&document.visibilityState==="visible")mark(k);},450));
   }
  }
 },{threshold:[0,.45,.8]});
}
let watched=[];
function observe(){
 if(!NS.S||!observer)return;
 watched=watched.filter(el=>{if(!el.isConnected||NS.has("seen:"+el.dataset.lp)){observer.unobserve(el);clearTimeout(timers.get(el));return false;}return true;});
 const nodes=document.querySelectorAll('.bub[data-lp],.draft[data-lp],article.post[data-lp],.tw[data-lp],.press-entry[data-lp]');
 for(const el of nodes){
  const k=el.dataset.lp;
  if(!k||NS.has("seen:"+k)||!(/^(m:|t:|posts:)/.test(k)))continue;
  if(!watched.includes(el)){observer.observe(el);watched.push(el);}
 }
}
NS.on("view",()=>requestAnimationFrame(observe));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)observe();});
NS.watchTranscript=(root,a)=>{
 const entries=[...root.querySelectorAll(".tx [data-i]")];if(!entries.length)return;
 const seen=new Set();let obs;
 obs=new IntersectionObserver(es=>{
  for(const e of es)if(e.isIntersecting&&e.intersectionRatio>=.55)seen.add(e.target.dataset.i);
  if(seen.size===entries.length){NS.flag("heard:"+a.id);obs.disconnect();}
 },{threshold:.55});
 entries.forEach(e=>obs.observe(e));
 setTimeout(()=>obs.disconnect(),180000);
};
// Unheard audio cannot be submitted as evidence merely because its file is listed.
const oldSave=NS.saveItem;
NS.saveItem=function(k,n){
 if(k.startsWith("audio:")&&!NS.has("heard:"+k.slice(6))){
  ui.toast(NS.language()==="fr"?"Lisez ou écoutez d’abord l’enregistrement.":"Play or read the recording first.");return false;
 }
 return oldSave(k,n);
};

})();

/* Future messages on the investigator's live phone are not forensic history.
   Queue them as real deliveries instead of injecting them when the case clock jumps. */
(()=>{
"use strict";
const NS=window.NS;
const convs=()=>NS.list("convs",c=>!!c.live&&(c.devices||[]).includes(NS.mainDev()));
const key=(c,m)=>"m:"+c.id+":"+m.id;
const future=(m)=>m.t>(NS.M.caseStart||"2026-02-11T14:14");
function init(hadSave){
 if(!NS.S||NS.S.liveHistoryV2)return;
 const S=NS.S;S.liveHistoryV2={};
 // Existing saves keep rows that were already visible under the old renderer.
 const cutoff=hadSave?NS.caseNow():(NS.M.caseStart||"2026-02-11T14:14");
 for(const c of convs())for(const m of c.msgs||[])if(future(m)&&m.t<=cutoff)S.liveHistoryV2[key(c,m)]="historical";
 NS.save();
}
const oldLoad=NS.load;
NS.load=function(){const had=oldLoad();init(had);return had;};
NS.liveStaticVisible=(c,m)=>{
 if(!NS.S||NS.preview.all||!c.live||!future(m))return true;
 if(!NS.S.liveHistoryV2)init(true);
 return NS.S.liveHistoryV2[key(c,m)]==="historical";
};
let lastState;
NS.releaseLiveHistory=()=>{
 if(!NS.S||!NS.ST||NS.preview.all||!NS.S.introDone)return;
 if(!NS.S.liveHistoryV2)init(false);
 const S=NS.S,now=NS.caseNow(),owner=NS.dev(NS.mainDev()).owner;
 const map=S.liveHistoryV2;
 for(const c of convs()){
   const actions=[];
   for(const m of (c.msgs||[])){
     const k=key(c,m);
     if(!future(m)||map[k]||m.t>now||m.draft||!NS.okReal(m.req))continue;
     // Keep the detective from claiming he read a report he has not opened.
     if(c.id==="c_sjw_nj"&&m.id==="n6"&&!NS.has("view:d_autopsy"))continue;
     if(c.id==="c_sjw_nj"&&["n7","n8"].includes(m.id)&&!NS.has("heard:a_int_hoseok"))continue;
     map[k]="queued";
     actions.push({d:.6,...(m.f===owner?{me:c.live}:{msg:c.live}),id:"hist_"+c.id+"_"+m.id,x:m.x,localeKey:NS.catalog?.key(m,"x"),img:m.img,doc:m.doc,aud:m.aud,sourceKey:k,chatFinal:true});
   }
   if(actions.length)NS.runActions(actions,"live-history:"+c.id);
 }
};
setInterval(()=>{if(NS.S!==lastState){lastState=NS.S;if(NS.S&&!NS.S.liveHistoryV2)init(false);}NS.releaseLiveHistory();},1000);
NS.on("clock",()=>NS.releaseLiveHistory());
NS.on("flag",()=>NS.releaseLiveHistory());
})();

/* Live chat DOM reconciliation. Keep existing nodes mounted, even if a new
   message changes the previous bubble's tail or delivery receipt. */
(()=>{
"use strict";
const NS=window.NS;
NS.isLiveView=v=>!!(v&&((v.querySelector(".chat")&&NS.ui.viewingThread?.())||(v.classList.contains("ivv")&&v.querySelector(".ivtranscript"))));
function sameAttributes(a,b){
 if(a.attributes.length!==b.attributes.length)return false;
 return Array.from(b.attributes).every(x=>a.getAttribute(x.name)===x.value);
}
function attributes(a,b){
 if(sameAttributes(a,b))return;
 for(const x of Array.from(a.attributes))if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
 for(const x of Array.from(b.attributes))if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
}
function reconcile(a,b){
 if(a.isEqualNode(b))return false;
 const differentRole=a.nodeType===1&&b.nodeType===1&&["mrow","typing","receipt","stamp","sys","sender","recovered-tag","wkpj-compose","wkpj-iv-draft","iv-line","iv-active","iv-note","iv-exhibit","chips"].some(c=>a.classList.contains(c)!==b.classList.contains(c));
 if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName||(a.nodeType===1&&b.nodeType===1&&(a.id!==b.id||differentRole))){a.replaceWith(b.cloneNode(true));return true;}
 if(a.nodeType===3||a.nodeType===8){a.nodeValue=b.nodeValue;return true;}
 if(a.nodeType!==1){a.replaceWith(b.cloneNode(true));return true;}
 const sameDraft=(a.classList.contains("wkpj-compose")||a.classList.contains("wkpj-iv-draft"))&&a.dataset.typingKey&&a.dataset.typingKey===b.dataset.typingKey;
 attributes(a,b);
 // Keep the typing animation and draft stable only while the same message is active.
 if(a.classList.contains("typing"))return true;
 if(sameDraft)return true;
 const previous=Array.from(a.childNodes),next=Array.from(b.childNodes);
 for(let i=0;i<next.length;i++){
   if(i<previous.length)reconcile(previous[i],next[i]);
   else a.append(next[i].cloneNode(true));
 }
 for(let i=next.length;i<previous.length;i++)previous[i].remove();
 return true;
}
NS.updateLiveView=(old,html)=>{
 if(!NS.isLiveView(old))return false;
 const template=document.createElement("template");template.innerHTML=html;
 const fresh=template.content.querySelector(".view");
 if(!fresh||["chatv","ivv"].some(c=>fresh.classList.contains(c)!==old.classList.contains(c)))return false;
 if(old.classList.contains("ivv")){
   const transcript=old.querySelector(".ivtranscript"),nextTranscript=fresh.querySelector(".ivtranscript");
   const sc=old.querySelector(".iv-scroll"),actions=old.querySelector(".iv-actions"),nextActions=fresh.querySelector(".iv-actions");
   if(!transcript||!nextTranscript||!sc||!actions||!nextActions)return false;
   const top=sc.scrollTop,bottom=sc.scrollHeight-top-sc.clientHeight<=90;
   reconcile(transcript,nextTranscript);reconcile(actions,nextActions);
   sc.scrollTop=bottom?sc.scrollHeight:top;return true;
 }
 const chat=old.querySelector(".chat"),nextChat=fresh.querySelector(".chat");
 const sc=old.querySelector(".scroll"),input=old.querySelector(".inputbar"),nextInput=fresh.querySelector(".inputbar");
 if(!chat||!nextChat||!sc||!input||!nextInput)return false;
 // Capture the anchor once. Layout is measured only after the combined mutation.
 const top=sc.scrollTop,bottom=sc.scrollHeight-top-sc.clientHeight<=90;
 const oldRows=chat.querySelectorAll(".mrow").length;
 const changedChat=reconcile(chat,nextChat),changedInput=reconcile(input,nextInput);
 if(changedChat||changedInput){
   if(bottom)sc.scrollTop=sc.scrollHeight;
   else sc.scrollTop=top;
   if(bottom&&chat.querySelectorAll(".mrow").length>oldRows){
     for(const img of chat.querySelectorAll("img"))if(!img.complete)img.addEventListener("load",()=>{if(sc.isConnected&&sc.scrollHeight-sc.scrollTop-sc.clientHeight<240)sc.scrollTop=sc.scrollHeight;},{once:true});
   }
 }
 return true;
};
const style=document.createElement("style");
style.textContent=".chatv .chatfade,.ivv .chatfade{-webkit-backdrop-filter:none;backdrop-filter:none}.chatv .inputbar .glass,.ivv .inputbar .glass{-webkit-backdrop-filter:blur(8px) saturate(130%);backdrop-filter:blur(8px) saturate(130%)}.chat .typing i{will-change:transform,opacity}.chat .mrow{flex-shrink:0}.chatv .scroll,.ivv .scroll{overflow-anchor:none}";
document.head.append(style);
})();

(()=>{const css=document.createElement('style');css.id='wkpj-reply-dock';css.textContent="\n/* Native-sized reply dock. The scroll area and composer occupy distinct flex\n   regions, so even long translated choices cannot cover the newest message. */\n.view:has(>.scroll>.chat):has(>.inputbar){\n display:flex;flex-direction:column;overflow:hidden;\n}\n.view:has(>.scroll>.chat):has(>.inputbar)>.scroll{\n flex:1 1 0;min-height:0;padding-bottom:0!important;\n}\n.view:has(>.scroll>.chat):has(>.inputbar)>.scroll>.chat{\n padding-bottom:14px!important;\n}\n.view:has(>.scroll>.chat)>.inputbar{\n position:relative!important;inset:auto!important;flex:0 0 auto;\n margin:0;width:100%;min-width:0;max-height:48%;box-sizing:border-box;\n padding:8px 12px 30px!important;background:var(--bg)!important;gap:7px;\n}\n.view:has(>.scroll>.chat)>.inputbar:has(>.chips){\n border-top:1px solid var(--sep);align-items:stretch;\n}\n.view:has(>.scroll>.chat)>.inputbar>.chips{\n display:flex;flex-flow:column nowrap!important;align-items:flex-end!important;\n justify-content:flex-start!important;gap:5px!important;\n min-height:0;max-height:min(28vh,220px);overflow-y:auto!important;overflow-x:hidden!important;\n margin:0!important;padding:2px 3px 4px!important;flex:0 1 auto;\n overscroll-behavior:contain;\n}\n.view:has(>.scroll>.chat)>.inputbar>.chips:empty{display:none}\n.view:has(>.scroll>.chat)>.inputbar .chiphead{\n white-space:normal;line-height:1.35;align-self:stretch;text-align:center;\n padding:0 8px 4px;flex:0 0 auto;font-size:12px;font-weight:500;\n}\n.view:has(>.scroll>.chat)>.inputbar .chip{\n width:fit-content;max-width:94%;min-height:34px;\n padding:8px 13px!important;border-radius:20px!important;\n white-space:normal!important;overflow-wrap:anywhere;line-height:1.28!important;\n text-align:left!important;font-size:14px!important;font-weight:400;\n flex:0 0 auto;box-shadow:none!important;border:1px solid color-mix(in srgb,var(--blue) 40%,transparent);\n color:var(--blue);background:color-mix(in srgb,var(--blue) 7%,var(--bg))!important;\n -webkit-backdrop-filter:none!important;backdrop-filter:none!important;\n}\n.view:has(>.scroll>.chat)>.inputbar .chip.primary{\n color:var(--blue);background:color-mix(in srgb,var(--blue) 10%,var(--bg))!important;font-weight:500;\n}\n.view:has(>.scroll>.chat)>.inputbar .chip.quiet{color:var(--label2);border-color:var(--sep);background:var(--fill2)!important;font-style:normal}\n.view:has(>.scroll>.chat)>.inputbar .chip:active{background:var(--blue)!important;color:#fff;transform:scale(.98)}\n.view:has(>.scroll>.chat)>.inputbar>div:not(.chips){min-width:0;flex:0 0 auto}\n.view:has(>.scroll>.chat)>.inputbar .fld{min-width:0;min-height:38px;max-height:100px;border-radius:21px;padding:8px 12px;line-height:1.25}\n.view:has(>.scroll>.chat)>.inputbar .plus{flex-shrink:0}\n.view:has(>.scroll>.chat)>.inputbar .wkpj-compose{font-size:16px;line-height:1.25;min-width:0;overflow-wrap:anywhere}\n.view:has(>.scroll>.chat)>.inputbar.ivbar:has(.chips:empty):not(:has(.wkpj-iv-compose)){padding-top:0!important}\n.view:has(>.scroll>.chat)>.inputbar .wkpj-iv-compose{margin:0;flex:0 0 auto}\n";document.head.append(css);})();

/* Case documents that depend on a recording (the interview summaries, Taehyung's statement) stay
   closed until that recording has been reviewed, including when opened from a chat attachment. */
(()=>{
  "use strict";
  const NS=window.NS,ui=NS&&NS.ui;if(!NS||!ui)return;
  const text=(en,fr)=>NS.copy?NS.copy(en,fr):NS.language()==="fr"?fr:en;
  const conditions=req=>[].concat(req||[]).flatMap(r=>String(r).split("|"));
  const locked=id=>{const d=NS.rec("docs",id);return !!(d&&d.req&&!NS.okReal(d.req));};
  const recordingFor=id=>{
    const d=NS.rec("docs",id),need=conditions(d&&d.req).find(c=>c.startsWith("heard:")&&!NS.has(c));
    return need?need.slice(6):null;
  };
  function blocked(id){
    if(!locked(id))return false;
    const aid=recordingFor(id),a=aid&&NS.rec("audio",aid),open=a&&NS.okReal(a.req)&&NS.itemInfo("audio:"+aid);
    ui.toast(open?text("Listen to the recording first. The summary opens once you’ve reviewed it.","Écoutez d’abord l’enregistrement. Le résumé s’ouvre une fois l’écoute terminée.")
      :text("This document isn’t available yet.","Ce document n’est pas encore disponible."));
    if(open)NS.openItem("audio:"+aid);
    return true;
  }
  NS.docLocked=locked;
  const openDoc=ui.openDoc;
  ui.openDoc=function(id){if(blocked(id))return;return openDoc.apply(this,arguments);};
  const openItem=NS.openItem;
  NS.openItem=function(key){const p=String(key).split(":");if(p[0]==="docs"&&blocked(p.slice(1).join(":")))return;return openItem.apply(this,arguments);};
})();


/* Evidence relevance at the original source: only items the reader has bookmarked
   receive a ring. Never expose the destination of a future clue. */
(()=>{
  "use strict";
  const NS=window.NS;
  const style=document.createElement('style');
  style.id='wkpj-evidence-source-colors';
  style.textContent=`
    [data-evidence-ring="green"]{--evidence-ring:#34c759}
    [data-evidence-ring="orange"]{--evidence-ring:#ff9500}
    [data-evidence-ring="red"]{--evidence-ring:#ff3b30}
    [data-evidence-ring="used"]{--evidence-ring:#8e8e93}
    .bub[data-evidence-ring]{box-shadow:0 0 0 2px var(--evidence-ring)!important}
    [data-evidence-ring]:not(.bub){outline:2px solid var(--evidence-ring);outline-offset:-2px}
    [data-evidence-ring] .sv,
    [data-evidence-ring] .ia.saved,
    [data-evidence-ring] .ta .saved{color:var(--evidence-ring)!important}
    .pfoot [data-evidence-ring]{outline-offset:0}
  `;
  document.head.append(style);
  let frame=0;
  function refresh(){
    frame=0;
    if(!NS.S||!NS.evidenceStatus)return;
    const cache=new Map();
    for(const el of document.querySelectorAll('[data-lp],[data-evidence-source]')){
      const k=el.dataset.evidenceSource||el.dataset.lp;
      // The collection and submission lists already have their own status badges.
      const show=k&&!el.matches('.item')&&NS.isSaved(k);
      if(!show){el.removeAttribute('data-evidence-ring');continue;}
      if(!cache.has(k))cache.set(k,NS.evidenceStatus(k));
      const status=cache.get(k);
      if(el.dataset.evidenceRing!==status)el.dataset.evidenceRing=status;
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(refresh);}
  for(const event of ['view','saved','flag','change','clock','story'])NS.on(event,schedule);
  // Photo viewers, context sheets and dynamically delivered bubbles are also mounted
  // outside the normal app render cycle.
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-lp','data-evidence-source']});
  schedule();
})();
