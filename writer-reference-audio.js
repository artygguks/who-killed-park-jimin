/* Writer-only reference audio. Files stay in this browser session; never saved or published. */
(() => {
  'use strict';
  const NS=window.NS;
  if(!NS?.player || !window.NS_LOCAL_STUDIO)return;
  const P=NS.player, original=P.html, files=new Map(), urls=new Set();
  const speakers=['taehyung','jungkook','hoseok','jimin','seokjin','yoongi','namjoon','other'];
  const names={taehyung:'Taehyung',jungkook:'Jungkook',hoseok:'Hoseok',jimin:'Jimin',seokjin:'Seokjin',yoongi:'Yoongi',namjoon:'Namjoon',other:'Other voices'};
  function identify(name){
    if(/natural korean conversation/i.test(name))return 'other';
    if(/\bRM\b|namjoon/i.test(name))return 'namjoon';
    if(/\bSuga\b|yoongi/i.test(name))return 'yoongi';
    if(/\bJin\b|seokjin/i.test(name))return 'seokjin';
    if(/\bJimin\b/i.test(name))return 'jimin';
    if(/J.Hope|hoseok/i.test(name))return 'hoseok';
    if(/Jung\s*Kook|jungkook/i.test(name))return 'jungkook';
    if(/\bV Talks\b|taehyung/i.test(name))return 'taehyung';
    return null;
  }
  function defaultSpeaker(a){
    const who=(a.lines||[]).map(l=>l.who);
    const suspect=who.find(w=>speakers.includes(w)&&!['namjoon','seokjin'].includes(w));
    return suspect||who.find(w=>speakers.includes(w))||'other';
  }
  const esc=NS.esc;
  P.html=function(aid,opts){
    const html=original.call(this,aid,opts),a=NS.rec('audio',aid);
    if(!a)return html;
    const selected=defaultSpeaker(a);
    const panel='<details class="wkpj-reference" style="margin:12px 0;padding:10px;border:1px solid #8885;border-radius:12px">'+
      '<summary>Private reference audio / Audio de référence privé</summary>'+
      '<p style="font-size:12px">Original interview excerpts for author preview only. Unrelated to fictional dialogue. Never exported or published.</p>'+
      '<label>Import reference MP3s <input class="ref-import" type="file" accept="audio/*,.mp3" multiple></label>'+
      '<label style="display:block;margin:8px 0">Voice <select class="ref-speaker">'+speakers.map(s=>'<option value="'+s+'"'+(s===selected?' selected':'')+'>'+esc(names[s])+'</option>').join('')+'</select></label>'+
      '<p class="ref-status" role="status" style="font-size:12px"></p>'+
      '<audio class="ref-audio" controls preload="none" style="width:100%" playsinline></audio>'+
      '<div style="font-size:12px;margin-top:8px">Optional excerpt (seconds; duration fitting limited to 0.85–1.15×): <label>Start <input class="ref-start" type="number" min="0" step="0.1" value="0" style="width:65px"></label> <label>End <input class="ref-end" type="number" min="0" step="0.1" placeholder="end" style="width:65px"></label> <button type="button" class="ref-play">Play excerpt</button></div></details>';
    return html+panel.replace('class="wkpj-reference"','class="wkpj-reference" data-duration="'+Number(P.dur(a)||0)+'"');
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
  document.addEventListener('change',e=>{
    const panel=e.target.closest?.('.wkpj-reference');if(!panel)return;
    if(e.target.matches('.ref-import')){
      const unknown=[];
      for(const file of e.target.files||[]){const speaker=identify(file.name);if(speaker)files.set(speaker,file);else unknown.push(file);}
      if(unknown.length===1)files.set(panel.querySelector('.ref-speaker').value,unknown[0]);
      e.target.value='';
      document.querySelectorAll('.wkpj-reference').forEach(refresh);
      if(unknown.length>1)panel.querySelector('.ref-status').textContent='Some filenames could not be matched. Import them individually with the corresponding voice selected.';
    }else if(e.target.matches('.ref-speaker'))refresh(panel);
  });
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.wkpj-reference')&&e.target.open)refresh(e.target);},true);
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('.ref-play');if(!button)return;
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
    P.stop();document.querySelectorAll('.ref-audio').forEach(a=>{if(a!==e.target)a.pause();});
  },true);
  const observer=new MutationObserver(records=>{
    for(const r of records)for(const n of r.removedNodes){
      if(n.nodeType!==1)continue;
      const audios=n.matches?.('.ref-audio')?[n]:[...n.querySelectorAll('.ref-audio')];
      for(const a of audios){if(a.isConnected)continue;a.pause();if(a.src.startsWith('blob:')){URL.revokeObjectURL(a.src);urls.delete(a.src);}}
    }
  });
  observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('pagehide',()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear();});
})();