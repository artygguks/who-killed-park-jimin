
/* Portable author edition. Reader exports contain only the story and its media. */
'use strict';
(function(NS) {
  const A=NS.author={}, esc=NS.esc;
  const local=!!window.NS_LOCAL_STUDIO && !window.claude?.use;
  A.local=local;
  const key='nsfp_author_drafts:'+location.pathname;
  let database, writes=Promise.resolve();
  function db() {
    if (!database) database=new Promise((resolve,reject)=>{
      const req=indexedDB.open('no-signs-story-studio',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
    return database;
  }
  A.load=async function() {
    // A previous IndexedDB write might have fallen back even if the store can be opened again.
    try {const backup=localStorage.getItem(key);if(backup)return JSON.parse(backup);} catch {}
    try {
      const d=await db();
      return await new Promise((resolve,reject)=>{
        const r=d.transaction('drafts').objectStore('drafts').get(key);
        r.onsuccess=()=>resolve(r.result||{});r.onerror=()=>reject(r.error);
      });
    } catch {try{return JSON.parse(localStorage.getItem(key)||'{}');}catch{return {};}}
  };
  A.store=function(drafts) {
    const snapshot=NS.clone(drafts);
    writes=writes.catch(()=>{}).then(async()=>{
      try {
        const d=await db();
        await new Promise((resolve,reject)=>{
          const tx=d.transaction('drafts','readwrite');
          tx.objectStore('drafts').put(snapshot,key);
          tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);
        });
        try{localStorage.removeItem(key);}catch{}
      } catch {localStorage.setItem(key,JSON.stringify(snapshot));}
    });
    return writes;
  };
  function encodeStory(story) {
    const rows=[], key='hanseong-roof-0211', encoder=new TextEncoder();
    for(const [table,records] of Object.entries(story)) for(const [id,r] of Object.entries(records)) {
      const json=NS.readerRecordJSON(table,r);
      if(json===undefined)continue;
      const bytes=encoder.encode(json);
      for(let i=0;i<bytes.length;i++) bytes[i]^=key.charCodeAt(i%key.length);
      let binary='';
      for(let i=0;i<bytes.length;i+=24576) binary+=String.fromCharCode(...bytes.subarray(i,i+24576));
      rows.push({k:table+'/'+id,x:btoa(binary)});
    }
    return rows;
  }
  A.exportReader=function() {
    if(!local||!NS.canEdit)return;
    if (!A.readerTemplate || !NS.prepareReleaseStory) {
      NS.ui.toast('Open the packaged Writer to download the portable Reader.');
      return;
    }
    const rows = encodeStory(NS.prepareReleaseStory(NS.ST));
    const safeJSON = value => JSON.stringify(value).replace(/</g,'\\u003c');
    const page = A.readerTemplate.replace('@@PORTABLE_ROWS@@', () => safeJSON(rows))
      .replace('@@PORTABLE_MEDIA@@', () => safeJSON(window.NS_EMBEDDED_MEDIA || {}));
    const url = URL.createObjectURL(new Blob([page], {type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='no-signs-of-foul-play.html';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  A.imageFile=async function(file) {
    // Keep small originals lossless. Resize large phone photos before adding them to a portable game.
    if(file.size<450000 && /image\/(jpeg|png|webp|gif)/.test(file.type))
      return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
    const temp=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=temp;await img.decode();
      const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/webp',.87);
    }finally{URL.revokeObjectURL(temp);}
  };

  const groups=['Photos and evidence','Pictures on individual posts','Character portraits','Phone contacts','Social profiles','Social banners (X)','Group chats','Wallpapers','App icons'];
  function choice(table,rec,field,label,fallback,other={}) {
    return {table,id:rec.id,field,label,src:NS.safeUrl(rec[field])||fallback,...other};
  }
  function choices(group) {
    const list=NS.list, h=NS.h;
    switch(group) {
      case groups[0]:return list('photos').map(p=>choice('photos',p,'src',(p.cap||p.alt||p.id)+' · '+p.id,h.photoUrl(p.id)));
      case groups[1]:return list('posts').flatMap(p=>(p.imgs||[]).map((id,index)=>choice('posts',p,'imgs','@'+(NS.rec('profiles',p.by)?.handle||p.by)+' · '+(p.x||p.hl||p.id)+' · '+(index+1),h.photoUrl(id),{src:h.photoUrl(id),index,photo:id})));
      case groups[2]:return list('characters',c=>c.id!=='sfx').map(c=>choice('characters',c,'avatar',c.name,'',{round:true}));
      case groups[3]:return contactSlots();
      case groups[4]:return list('profiles').map(p=>choice('profiles',p,'avatar',NS.ui.appName(p.app)+' · @'+p.handle,p.avatar==='none'?'':NS.safeUrl(NS.char(p.char||'').avatar),{round:true}));
      case groups[5]:return list('profiles',p=>p.app==='chirp').map(p=>choice('profiles',p,'banner','X · @'+p.handle+' · banner',''));
      case groups[6]:return list('convs',c=>c.group).map(c=>choice('convs',c,'avatar',c.name||NS.convTitle(c,c.devices[0]),'',{round:true}));
      case groups[7]:return list('devices').map(d=>choice('devices',d,'wallpaper',d.label,'',{src:NS.safeUrl(d.wallpaper?.img)||(d.wallpaper?.photo?h.photoUrl(d.wallpaper.photo):''),background:d.wallpaper?.css}));
      default:return Array.from(new Set(list('devices').flatMap(d=>d.apps).concat(Object.keys(NS.M.appIcons||{})))).sort().map(id=>choice('meta',NS.M,'appIcons',NS.ui.appName(id),'',{app:id,src:NS.safeUrl(NS.M.appIcons?.[id])}));
    }
  }

  /* Every person who appears on a phone gets a picture slot on that phone, whether or not a contact card exists yet. */
  function contactSlots() {
    const out=[], seen=new Set();
    for(const d of NS.list('devices')){
      const people=new Set();
      NS.list('contacts',k=>k.device===d.id).forEach(k=>people.add(k.char));
      NS.list('convs',c=>(c.devices||[]).includes(d.id)).forEach(c=>(c.members||[]).forEach(m=>people.add(m)));
      NS.list('calls',c=>c.device===d.id).forEach(c=>people.add(c.who||c.from||c.with));
      people.delete(d.owner);people.delete(undefined);people.delete('sys');
      for(const who of people){
        if(!NS.rec('characters',who)||seen.has(d.id+who))continue;seen.add(d.id+who);
        const k=NS.list('contacts',x=>x.device===d.id&&x.char===who)[0];
        const ch=NS.char(who);
        const src=k&&k.avatar==='none'?'':NS.safeUrl(k&&k.avatar)||NS.safeUrl(ch.avatar);
        out.push({table:'contacts',id:k?k.id:'k_'+d.id+'_'+who,field:'avatar',label:(d.short||d.label)+' · '+(k?k.name:ch.name||who),src,round:true,slot:{device:d.id,char:who,name:k?k.name:ch.name||who,exists:!!k}});
      }
    }
    return out;
  }
  A.mediaFile=function(file){
    return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
  };
  A.videoPoster=async function(url){
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
    await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(v.error);});
    try{v.currentTime=Math.min(1,(v.duration||2)/3);await new Promise(res=>{v.onseeked=res;setTimeout(res,1500);});}catch{}
    const scale=Math.min(1,1280/Math.max(v.videoWidth||1,v.videoHeight||1));
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round((v.videoWidth||640)*scale));c.height=Math.max(1,Math.round((v.videoHeight||360)*scale));
    c.getContext('2d').drawImage(v,0,0,c.width,c.height);
    return {poster:c.toDataURL('image/webp',.85),duration:v.duration||0};
  };
  function pick(accept){
    return new Promise(resolve=>{const inp=document.createElement('input');inp.type='file';inp.accept=accept;inp.onchange=()=>resolve(inp.files&&inp.files[0]);inp.click();});
  }
  function bigFile(f,api){if(f.size>40e6){api.alertBox('That file is '+Math.round(f.size/1e6)+' MB. Keep videos and recordings under about 40 MB so the game still loads on phones.');return true;}return false;}
  function usage(pid){
    const where=[];
    NS.list('posts',p=>(p.imgs||[]).includes(pid)).forEach(p=>where.push(NS.ui.appName(p.app)+' post by @'+(NS.rec('profiles',p.by)?.handle||p.by)));
    NS.list('convs',c=>(c.msgs||[]).some(m=>m.img===pid)).forEach(c=>where.push('Message in '+(c.name||NS.convTitle(c,c.devices[0]))));
    NS.list('web',w=>w.img===pid||(w.gallery||[]).some(g=>g.img===pid)).forEach(w=>where.push('Website: '+w.title));
    NS.list('devices',d=>d.wallpaper&&d.wallpaper.photo===pid).forEach(d=>where.push('Wallpaper on '+d.label));
    NS.list('requests',r=>JSON.stringify(r.groups||[]).includes('photos:'+pid)).forEach(r=>where.push('Evidence for: '+r.title));
    return where;
  }
  // Former Instagram slides are still editable. If a post uses one again,
  // it immediately rejoins the missing photos checklist.
  const retired = new Set(['p6_hs_showcase','p6_hs_tteok','p6_jh_lens','p6_jh_window',
    'p_ig_h_jeju','p_ig_h_river','p_ig_h_studio','p_ig_h_library_snacks',
    'p_ig_jh_night','p_ig_jh_mingyu','p_ig_jh_cafe','p_ig_jh_fit','p_ig_jh_selfie']);
  const unused = p=>p.device==='world' && retired.has(p.id) && !usage(p.id).length;
  const missingState={dev:'',q:'',done:false,unused:false};
  function missingList(){
    return NS.list('photos',p=>NS.photoPending(p)||p.studioReplaced).filter(p=>!missingState.dev||(Array.isArray(p.device)?p.device.includes(missingState.dev):p.device===missingState.dev))
      .filter(p=>!missingState.q||NS.norm([p.id,p.cap,p.alt,p.place].join(' ')).includes(NS.norm(missingState.q)))
      .sort((a,b)=>String(a.device).localeCompare(String(b.device))||String(a.t).localeCompare(String(b.t)));
  }
  function missingView(){
    const all=NS.list('photos',p=>NS.photoPending(p)||p.studioReplaced), left=all.filter(p=>NS.photoPending(p)&&!unused(p)).length;
    const inactive=all.filter(unused).length;
    const devs=['',...new Set(all.flatMap(p=>Array.isArray(p.device)?p.device:[p.device]))];
    const label=d=>!d?'All phones and websites':d==='world'?'Websites and other people’s posts':d==='evidence'?'Case file (CCTV stills)':(NS.dev(d)?.label||d);
    const rows=missingList().filter(p=>(missingState.unused||!unused(p))&&(missingState.done||NS.photoPending(p))).map(p=>{
      const cctv=NS.isCctv(p),done=!NS.photoPending(p);
      return '<div class="st-miss'+(done?' done':'')+'" data-pid="'+esc(p.id)+'"><img alt="" src="'+esc(NS.h.photoUrl(p.id))+'"><div class="mi"><b>'+esc(p.cap||(cctv?'CCTV still':'Photo'))+'</b><span class="mm">'+esc(label(Array.isArray(p.device)?p.device[0]:p.device))+(p.t?' · '+esc(NS.fullDate(p.t)+' '+NS.hm(p.t,true)):'')+' · '+esc(p.id)+'</span>'+
        (p.alt?'<p>'+esc(p.alt)+'</p>':'')+(unused(p)?'<span class="mu">Unused former Instagram slide</span>':'')+(usage(p.id).length?'<span class="mu">Used in: '+esc(usage(p.id).join(' · '))+'</span>':'')+
        '<div class="st-row">'+(done?'<span class="st-tag pub">Replaced</span><button class="st-btn sm" data-miss="undo">Remove</button>':'<button class="st-btn sm pri" data-miss="photo">Upload photo</button><button class="st-btn sm" data-miss="video">'+(cctv?'Upload CCTV video':'Upload video')+'</button>')+'</div></div></div>';
    }).join('');
    return card('Missing photos','<p><b>'+left+'</b> missing in the game. Upload a photo or video to replace it wherever it appears. Keep any details the clues depend on.</p>'+
      (inactive?'<label class="chk"><input type="checkbox" data-miss-unused'+(missingState.unused?' checked':'')+'> Show '+inactive+' unused former Instagram slides</label>':'')+
      '<div class="st-row"><select data-miss-dev>'+devs.map(d=>'<option value="'+esc(d)+'"'+(d===missingState.dev?' selected':'')+'>'+esc(label(d))+'</option>').join('')+'</select><input data-miss-q type="search" placeholder="Search descriptions" value="'+esc(missingState.q)+'"><label class="chk"><input type="checkbox" data-miss-done'+(missingState.done?' checked':'')+'> Show replaced</label></div>'+
      '<div class="st-misslist">'+(rows||'<p>Nothing left to replace here.</p>')+'</div>'+(local?'<p><button class="st-btn" data-reader-export>Export the game for players</button></p>':''));
  }
  const recState={open:''};
  function recordingsView(){
    const list=NS.list('audio').sort((a,b)=>String(a.device).localeCompare(String(b.device))||String(a.t).localeCompare(String(b.t)));
    const rows=list.map(a=>{
      const has=!!NS.safeUrl(a.src);
      return '<div class="st-rec" data-aid="'+esc(a.id)+'"><div class="mi"><b>'+esc(a.title)+'</b><span class="mm">'+esc(NS.dev(a.device)?.label||a.device)+(a.t?' · '+esc(NS.fullDate(a.t)):'')+' · '+a.lines.length+' lines · '+esc(a.id)+'</span>'+
        '<div class="st-row">'+(has?'<span class="st-tag pub">Recording added</span><button class="st-btn sm pri" data-rec="time">Time subtitles</button><button class="st-btn sm" data-rec="remove">Remove recording</button>':'<span class="st-tag draft">Transcript only</span><button class="st-btn sm pri" data-rec="upload">Upload recording</button>')+'</div>'+
        (recState.open===a.id&&has?timer(a):'')+'</div></div>';
    }).join('');
    return card('Recordings','<p>Every recording plays as a transcript until you add real audio. The Korean script for each one is in <code>recording-scripts/</code>. After uploading, use <b>Time subtitles</b>: play the recording and tap <b>Next line</b> (or press the space bar) the moment each line starts.</p>'+rows+(local?'<p><button class="st-btn" data-reader-export>Export the game for players</button></p>':''));
  }
  function timer(a){
    return '<div class="st-timer"><audio controls preload="auto" src="'+esc(NS.safeUrl(a.src))+'"></audio><div class="st-row"><button class="st-btn pri" data-rec="mark">Next line ▸</button><button class="st-btn" data-rec="restart">Start over</button><button class="st-btn" data-rec="savetimes" disabled>Save timings</button></div>'+
      '<ol class="st-lines">'+a.lines.map((l,i)=>'<li data-i="'+i+'"><span class="tt">'+NS.dur(l.s)+'</span> <b>'+esc(l.who==='sfx'?'Sound':(NS.char(l.who).name||l.who))+'</b> '+esc(l.x)+'</li>').join('')+'</ol></div>';
  }
  function bindMissing(root,api){
    const q=root.querySelector('[data-miss-q]');
    const retiredToggle=root.querySelector('[data-miss-unused]');
    if(retiredToggle)retiredToggle.onchange=e=>{missingState.unused=e.target.checked;api.rerender();};
    root.querySelector('[data-miss-dev]').onchange=e=>{missingState.dev=e.target.value;api.rerender();};
    q.onchange=e=>{missingState.q=e.target.value;api.rerender();};
    root.querySelector('[data-miss-done]').onchange=e=>{missingState.done=e.target.checked;api.rerender();};
    root.querySelector('.st-misslist').onclick=async e=>{
      const b=e.target.closest('[data-miss]');if(!b)return;
      const pid=b.closest('[data-pid]').dataset.pid, p=NS.clone(NS.rec('photos',pid));
      if(b.dataset.miss==='undo'){delete p.src;delete p.video;p.pending=true;delete p.studioReplaced;api.save({['photos/'+pid]:p});api.rerender();return;}
      const f=await pick(b.dataset.miss==='video'?'video/*':'image/*');if(!f||bigFile(f,api))return;
      try{
        if(b.dataset.miss==='video'){
          const url=await A.mediaFile(f), info=await A.videoPoster(url);
          p.video=url;p.src=info.poster;p.dur=Math.round(info.duration*10)/10;
        }else p.src=await A.imageFile(f);
        delete p.pending;p.studioReplaced=true;
        api.save({['photos/'+pid]:p});api.toast(b.dataset.miss==='video'?'Video added':'Photo added');api.rerender();
      }catch(err){api.alertBox('This browser could not read that file. Try a JPEG or PNG photo, or an MP4 video.');}
    };
  }
  function bindRecordings(root,api){
    let marks=[],cur=-1;
    root.onclick=async e=>{
      const b=e.target.closest('[data-rec]');if(!b)return;
      const box=b.closest('[data-aid]'), aid=box.dataset.aid, a=NS.clone(NS.rec('audio',aid));
      const act=b.dataset.rec;
      if(act==='upload'){
        const f=await pick('audio/*,video/mp4,.m4a,.mp3,.wav');if(!f||bigFile(f,api))return;
        a.src=await A.mediaFile(f);
        const au=new Audio();au.src=a.src;await new Promise(r=>{au.onloadedmetadata=r;au.onerror=r;setTimeout(r,4000);});
        if(au.duration&&isFinite(au.duration))a.dur=Math.round(au.duration*100)/100;
        api.save({['audio/'+aid]:a});recState.open=aid;marks=[];cur=-1;api.toast('Recording added. Now time the subtitles.');api.rerender();return;
      }
      if(act==='remove'){delete a.src;api.save({['audio/'+aid]:a});recState.open='';api.rerender();return;}
      if(act==='time'){recState.open=recState.open===aid?'':aid;marks=[];cur=-1;api.rerender();return;}
      const player=box.querySelector('audio'), items=box.querySelectorAll('.st-lines li'), save=box.querySelector('[data-rec="savetimes"]');
      if(act==='restart'){marks=[];cur=-1;player.currentTime=0;player.play();items.forEach(li=>li.classList.remove('on','set'));save.disabled=true;return;}
      if(act==='mark'){
        if(player.paused&&cur<0)player.play();
        cur++;if(cur>=a.lines.length)return;
        marks[cur]=cur===0?0:Math.round(player.currentTime*100)/100;
        items.forEach((li,i)=>{li.classList.toggle('on',i===cur);if(i===cur){li.classList.add('set');li.querySelector('.tt').textContent=NS.dur(marks[cur]);li.scrollIntoView({block:'nearest'});}});
        if(cur===a.lines.length-1)save.disabled=false;return;
      }
      if(act==='savetimes'){
        a.lines=a.lines.map((l,i)=>Object.assign({},l,{s:marks[i]??l.s}));
        if(player.duration&&isFinite(player.duration))a.dur=Math.round(player.duration*100)/100;
        api.save({['audio/'+aid]:a});api.toast('Subtitle timings saved');recState.open='';api.rerender();
      }
    };
    root.onkeydown=e=>{if(e.code==='Space'&&recState.open&&e.target.tagName!=='INPUT'){e.preventDefault();root.querySelector('[data-rec="mark"]')?.click();}};
    root.tabIndex=-1;
  }
  const pictureState={group:groups[0],filter:'',selected:''};
  const frenchState={filter:'',selected:''};
  const card=(heading,body)=>'<div class="st-top"><h2>'+heading+'</h2></div><div class="st-body"><div class="st-card author-card">'+body+'</div></div>';
  A.view=function(section) {
    if(section==='missing')return missingView();
    if(section==='recordings')return recordingsView();
    if(section==='pictures')return card('Pictures','<label>Where the picture appears<select data-pic-group>'+groups.map(g=>'<option'+(g===pictureState.group?' selected':'')+'>'+esc(g)+'</option>').join('')+'</select></label><label>Find a picture<input data-pic-query type="search" placeholder="Name, handle, caption…" value="'+esc(pictureState.filter)+'"></label><label>Picture<select data-pic-record></select></label><div class="author-art" data-pic-preview></div><p data-pic-desc></p><button class="st-btn pri" data-pic-upload>Choose an image…</button> <button class="st-btn" data-pic-clear>Use initials / no picture</button>'+ (local?' <button class="st-btn" data-reader-export>Export reader HTML</button>':'')+'<p data-pic-status role="status"></p>');
    if(section==='french')return card('Texte français','<label>Rechercher en français ou en anglais<input data-fr-search type="search" placeholder="Un mot ou le début d’une phrase" value="'+esc(frenchState.filter)+'"></label><label>Texte à corriger<select data-fr-key></select></label><label>Original anglais<textarea data-fr-original rows="4"></textarea></label><label>Version française<textarea data-fr-value rows="7"></textarea></label><button class="st-btn pri" data-fr-save>Enregistrer la correction</button>'+ (local?' <button class="st-btn" data-reader-export>Exporter le jeu HTML</button>':'')+'<p data-fr-status role="status"></p>');
  };
  A.bind=function(section,root,api) {
    root.querySelector('[data-reader-export]')?.addEventListener('click',A.exportReader);
    if(section==='missing'){bindMissing(root,api);return;}
    if(section==='recordings'){bindRecordings(root,api);return;}
    const find=sel=>root.querySelector(sel);
    if(section==='pictures'){
      const state=pictureState, group=find('[data-pic-group]'), sel=find('[data-pic-record]'), box=find('[data-pic-preview]'), button=find('[data-pic-upload]'), info=find('[data-pic-status]');let shown=[];
      function preview() {
        const c=shown[sel.selectedIndex];box.replaceChildren();box.className='author-art'+(c?.round?' portrait':'');box.style.background='';
        box.hidden=!c;button.disabled=!c;if(!c)return;
        state.selected=c.id+':'+(c.index??c.app??'');
        if(c.src){const img=new Image();img.src=c.src;img.alt=c.label;box.append(img);}
        else if(c.background){box.style.background=c.background;}
        else if(c.app){box.innerHTML=NS.appIconSvg(c.app);}
        else if(c.table==='convs'){const conv=NS.rec('convs',c.id);box.innerHTML=NS.h.avGroup(conv.members,100,conv);}
        else{box.textContent=NS.initials(c.label.split(' · ').pop());}
        find('[data-pic-desc]').textContent=state.group===groups[0]?'Replaces this photo wherever the same photo is used.':state.group===groups[1]?'Replaces this picture on this post only. Other copies keep their own image.':state.group===groups[2]?'Used everywhere this person has no separate contact or profile picture.':'Applies to this entry.';
      }
      function refresh(){
        shown=choices(state.group).filter(c=>NS.norm(c.label+' '+c.id).includes(NS.norm(state.filter))).sort((a,b)=>a.label.localeCompare(b.label));
        sel.replaceChildren(...shown.map(c=>new Option(c.label,c.id+':'+(c.index??c.app??''))));if(shown.some(c=>c.id+':'+(c.index??c.app??'')===state.selected))sel.value=state.selected;preview();
      }
      group.onchange=()=>{state.group=group.value;state.filter='';find('[data-pic-query]').value='';info.textContent='';refresh();};
      find('[data-pic-query]').oninput=e=>{state.filter=e.target.value;refresh();};
      sel.onchange=()=>{info.textContent='';preview();};
      button.onclick=()=>{
        const c=shown[sel.selectedIndex];if(!c)return;
        api.upload('image',url=>{
          const r=NS.clone(NS.rec(c.table,c.id)||Object.assign({id:c.id},c.slot?{device:c.slot.device,char:c.slot.char,name:c.slot.name}:{}));let lo={};
          if(c.photo){
            const p=NS.clone(NS.rec('photos',c.photo));p.id='p_studio_'+c.id+'_'+c.index;p.device='world';p.src=url;
            lo['photos/'+p.id]=p;r.imgs[c.index]=p.id;
          }else if(c.app){r.appIcons={...r.appIcons,[c.app]:url};}
          else if(c.field==='wallpaper'){r.wallpaper={...r.wallpaper,img:url};}
          else{r[c.field]=url;if(c.table==='photos'){delete r.pending;r.studioReplaced=true;}}
          lo[c.table+'/'+c.id]=r;api.save(lo);refresh();info.textContent='Picture updated.';
        });
      };
      find('[data-pic-clear]').onclick=()=>{
        const c=shown[sel.selectedIndex];if(!c)return;
        const r=NS.clone(NS.rec(c.table,c.id)||Object.assign({id:c.id},c.slot?{device:c.slot.device,char:c.slot.char,name:c.slot.name}:{}));const lo={};
        if(c.photo){const p=NS.clone(NS.rec('photos',c.photo));delete p.src;p.pending=true;lo['photos/'+p.id]=p;}
        else if(c.table==='photos'){delete r.src;r.pending=true;}
        else if(c.app){const icons={...r.appIcons};delete icons[c.app];r.appIcons=icons;}
        else if(c.field==='wallpaper'){r.wallpaper={...r.wallpaper};delete r.wallpaper.img;delete r.wallpaper.photo;}
        else if(c.field==='banner'){delete r.banner;}
        else if(c.table==='characters'){delete r.avatar;}
        else{r[c.field]='none';}
        lo[c.table+'/'+c.id]=r;api.save(lo);refresh();info.textContent='Picture removed.';
      };
      refresh();
    }else if(section==='french'){
      const state=frenchState, menu=find('[data-fr-key]'),source=find('[data-fr-original]'),value=find('[data-fr-value]'),status=find('[data-fr-status]');
      const dict=()=>({...window.NS_LOCALES.fr,...NS.M.frenchEdits});
      function show(){source.value=menu.value||'';value.value=dict()[source.value]||'';state.selected=source.value;}
      function refresh(){
        const n=NS.norm(state.filter);
        let keys=Object.entries(dict()).filter(([k,v])=>!n||NS.norm(k+' '+v).includes(n)).map(([k])=>k);
        keys.sort((a,b)=>Number(NS.norm(b)===n)-Number(NS.norm(a)===n)||a.localeCompare(b));keys=keys.slice(0,180);
        menu.replaceChildren(...keys.map(k=>new Option(k.replace(/\s+/g,' ').slice(0,105),k)));
        if(keys.includes(state.selected))menu.value=state.selected;show();
      }
      find('[data-fr-search]').oninput=e=>{state.filter=e.target.value;status.textContent='';refresh();};
      menu.onchange=show;source.onchange=()=>{value.value=dict()[source.value.trim()]||'';};
      find('[data-fr-save]').onclick=()=>{
        const k=source.value.trim(),v=value.value.trim();if(!k||!v){status.textContent='Saisissez les deux versions.';return;}
        const meta=NS.clone(NS.M);meta.frenchEdits={...meta.frenchEdits,[k]:v};api.save({'meta/main':meta});
        state.selected=k;refresh();status.textContent='Correction enregistrée.';
      };
      refresh();
    }
  };
})(window.NS);

