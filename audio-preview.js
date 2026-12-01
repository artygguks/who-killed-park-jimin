/* WKPJ: optional local-only review audio. No audio is uploaded or transmitted. */
(() => {
  "use strict";
  // Ordinary readers must never see review UI or load browser-local draft audio.
  if (new URLSearchParams(window.location.search).get("audio-preview") !== "1") return;
  const NS=window.NS;
  if (!NS || !NS.player || !NS.apps?.voicememos || NS.privateAudioPreview) return;
  NS.privateAudioPreview=true;
  const allowed=new Set(["a_int_tae","a_int_jk","a_int_yoongi","a_int_hoseok","a_nj_247","a_tae_conf","a_printer"]);
  const originalRec=NS.rec, originalHtml=NS.player.html, originalRender=NS.apps.voicememos.render;
  const tr=(en,fr)=>NS.language?.()==="fr"?fr:en;
  let tracks=new Map(), busy=false;
  const notice=()=>tr("Private review • illustrative audio. Captions are fictional dialogue, not translations. Korean-only speech and tone are not verified.","Aperçu privé • audio illustratif. Les sous-titres sont fictifs, pas des traductions. La langue et le ton restent à vérifier.");
  const credit=()=>tr("Voice excerpts only — fictional captions are not translations.","Extraits de voix uniquement — sous-titres fictifs, pas des traductions.");
  function validFor(a,t){return !!(a&&t&&Math.abs(Number(a.dur)-t.duration)<0.25);}
  NS.rec=function(table,id){
    const base=originalRec.call(this,table,id);
    if(table!=="audio")return base;
    const t=tracks.get(id);
    return validFor(base,t)?Object.assign({},base,{src:t.url,trackType:"recorded",credit:credit(),waveform:t.waveform}):base;
  };
  function controlHtml(){
    const n=tracks.size;
    return '<div class="wkpj-preview-panel"><p><b>'+NS.esc(tr("Private audio preview","Aperçu audio privé"))+'</b></p>'+
      '<p>'+NS.esc(n?tr(n+" candidate tracks loaded on this device only.",n+" pistes candidates chargées sur cet appareil uniquement."):tr("Import the private review pack to try the missing voices and timed captions. The original game is preserved.","Importez le pack privé pour essayer les voix manquantes et les sous-titres synchronisés. Le jeu original est conservé."))+'</p>'+
      (n?'<p>'+NS.esc(notice())+'</p>':'')+
      '<button type="button" class="wkpj-preview-import">'+NS.esc(tr(n?"Replace private pack":"Import private audio pack",n?"Remplacer le pack privé":"Importer le pack audio privé"))+'</button>'+
      (n?'<button type="button" class="wkpj-preview-remove">'+NS.esc(tr("Remove preview / restore original audio","Retirer l’aperçu / rétablir l’audio original"))+'</button>':'')+'</div>';
  }
  NS.player.html=function(id,opts){
    let h=originalHtml.call(this,id,opts);
    const base=originalRec("audio",id),t=tracks.get(id);
    if(!base)return h;
    if(validFor(base,t))return h.replace('<div class="memo-body">','<div class="memo-body"><p class="wkpj-preview-warning">'+NS.esc(notice())+'</p>');
    if(!NS.audioUrl(base.src))return h.replace('<div class="memo-body">','<div class="memo-body">'+controlHtml());
    return h;
  };
  NS.apps.voicememos.render=function(r,c){
    let h=originalRender.call(this,r,c);
    if(r.v!=="memo")h=h.replace('<div class="scroll vm">','<div class="scroll vm">'+controlHtml());
    return h;
  };
  const style=document.createElement("style");
  style.textContent=".wkpj-preview-panel{margin:8px 16px 16px;padding:12px;border:1px solid var(--sep);border-radius:16px;background:var(--bg3);color:var(--label);font:13px/1.4 var(--font)}.memo-body .wkpj-preview-panel{margin:0 0 12px}.wkpj-preview-panel p{margin:0 0 8px}.wkpj-preview-panel button{display:block;width:100%;margin-top:7px;min-height:44px;border-radius:12px;background:var(--fill2);padding:8px;color:var(--blue);font-weight:600}.wkpj-preview-warning{color:var(--label2);font-size:12px;line-height:1.4;padding:8px;border:1px solid var(--sep);border-radius:10px;margin:0 0 12px}";
  document.head.append(style);
  function openDb(){return new Promise((resolve,reject)=>{
    if(!window.indexedDB){reject(new Error("Local storage unavailable"));return;}
    const r=indexedDB.open("wkpj-private-audio-v1",1);
    r.onupgradeneeded=()=>r.result.createObjectStore("packs");
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);
  });}
  async function stored(action,value){
    const db=await openDb();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction("packs",action==="get"?"readonly":"readwrite"),s=tx.objectStore("packs");
      const req=action==="get"?s.get("active"):action==="put"?s.put(value,"active"):s.delete("active");
      tx.oncomplete=()=>resolve(req.result);
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    });}finally{db.close();}
  }
  function parsePack(pack){
    if(pack?.format!=="wkpj-private-audio-preview-v1"||!Array.isArray(pack.tracks)||pack.tracks.length<1||pack.tracks.length>allowed.size)throw new Error("Not a valid WKPJ private preview pack");
    const result=new Map();
    try{
      for(const row of pack.tracks){
        if(!allowed.has(row.id)||result.has(row.id)||row.requiresReview!==true||row.mime!=="audio/mpeg"||!Number.isFinite(row.duration)||row.duration<1||row.duration>300||typeof row.audio!=="string"||row.audio.length>3500000)throw new Error("Invalid recording entry");
        const raw=atob(row.audio),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        if(bytes.length<10000||!((bytes[0]===73&&bytes[1]===68&&bytes[2]===51)||(bytes[0]===255&&(bytes[1]&224)===224)))throw new Error("Invalid MP3");
        const waveform=Array.isArray(row.waveform)&&row.waveform.length===64?row.waveform.map(n=>Math.max(3,Math.min(100,Number(n)||12))):[];
        result.set(row.id,{url:URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"})),duration:row.duration,waveform});
      }
      return result;
    }catch(error){for(const t of result.values())URL.revokeObjectURL(t.url);throw error;}
  }
  function refresh(){
    if(!NS.S)return;
    const sheet=document.querySelector(".sheet.on .player[data-aid]");
    if(sheet)NS.ui.openAudioSheet(sheet.dataset.aid);
    else NS.ui.rerender();
  }
  function install(next){
    NS.player.stop();
    for(const t of tracks.values())URL.revokeObjectURL(t.url);
    tracks=next;refresh();
  }
  const input=document.createElement("input");
  input.type="file";input.accept=".json,application/json";input.hidden=true;input.setAttribute("aria-label","Import WKPJ private audio");
  document.body.append(input);
  input.addEventListener("change",async()=>{
    const file=input.files?.[0];input.value="";
    if(!file||busy)return;
    if(file.size>25000000){alert(tr("Audio pack too large.","Pack audio trop volumineux."));return;}
    busy=true;
    try{
      const pack=JSON.parse(await file.text());
      if(!confirm(tr("Private listening review only. These original voice excerpts are not the fictional spoken dialogue. Namjoon's Korean-only speech and audio quality have not been verified. Do you want to audition them on this device?","Écoute de contrôle privée uniquement. Ces extraits de voix ne correspondent pas au dialogue fictif. La langue de Namjoon et la qualité audio restent à vérifier. Voulez-vous les écouter sur cet appareil ?")))return;
      const next=parsePack(pack);install(next);
      try{await stored("put",pack);}catch(e){alert(tr("Preview loaded for this session only. Your browser blocked local persistence.","Aperçu chargé pour cette session seulement. Le navigateur a bloqué l’enregistrement local."));}
    }catch(e){alert(tr("Could not import the audio pack: ","Impossible d’importer le pack audio : ")+e.message);}
    finally{busy=false;}
  });
  document.addEventListener("click",async e=>{
    const button=e.target.closest?.(".wkpj-preview-import,.wkpj-preview-remove");
    if(!button)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(busy)return;
    if(button.classList.contains("wkpj-preview-import"))input.click();
    else{
      busy=true;
      try{await stored("delete");install(new Map());}
      catch(e){install(new Map());alert(tr("Removed for this session only. Local storage could not be cleared.","Retiré pour cette session seulement. Le stockage local n’a pas pu être effacé."));}
      finally{busy=false;}
    }
  },true);
  stored("get").then(pack=>{if(pack&&!busy&&!tracks.size)install(parsePack(pack));}).catch(()=>{});
})();