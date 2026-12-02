/* Read-only forensic music library. No audio, network playback, or required clue. */
'use strict';
(function(NS){
  const ui=NS.ui,h=NS.h,esc=NS.esc;
  const text=(en,fr)=>NS.language()==='fr'?fr:en;
  const field=(record,k)=>NS.language()==='fr'?(record.fr?.[k]??NS.tr(record[k]||'')):(record[k]||'');
  const appOn=id=>typeof id==='string'&&!!(NS.dev(id).apps||[]).includes('spotify');
  function deviceOK(id){return appOn(id)&&(NS.preview.all||(NS.devAuthorized(id)&&(NS.D(id).unlocked||NS.has('in:'+id))));}
  function timeOK(t,id){return !t||NS.preview.all||t<=NS.devNow(id);}
  function visible(record,id){return !!record&&record.device===id&&deviceOK(id)&&NS.visible(record,id)&&timeOK(record.t,id);}
  function trackVisible(p,t,id){return visible(p,id)&&!!t&&NS.visible(t,id)&&timeOK(t.added,id)&&timeOK(t.t,id);}
  function all(id){return NS.list('playlists',p=>visible(p,id));}
  function songs(p,id){return (p.tracks||[]).filter(t=>trackVisible(p,t,id));}
  function listening(id){return NS.list('listening',l=>visible(l,id))[0];}
  function resolveEntry(l,entry){if(!entry||!visible(l,l.device)||!NS.visible(entry,l.device)||!timeOK(entry.t,l.device))return null;
    const p=NS.rec('playlists',entry.playlist),t=p?.tracks?.find(t=>t.id===entry.track);
    return p&&trackVisible(p,t,l.device)?{p,t,entry}:null;}
  const collect=(l,k)=>(l?.[k]||[]).map(e=>resolveEntry(l,e)).filter(Boolean).sort((a,b)=>b.entry.t.localeCompare(a.entry.t));
  function label(p){return field(p,'title');}
  function name(t){return '<span data-verbatim>'+esc(t)+'</span>';}
  function cover(p,size){const url=NS.safeUrl(p.cover),color=/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:'#444';
    return '<span class="sp-cover '+(size||'')+'" style="background:'+color+'">'+(url?'<img src="'+esc(url)+'" alt="">':'<span data-verbatim>'+esc(p.title||'♫')+'</span>')+'</span>';}
  function trackArt(t){const url=NS.safeUrl(t.cover);return '<span class="sp-art">'+(url?'<img src="'+esc(url)+'" alt="">':'<svg viewBox="0 0 32 32" width="23" height="23" aria-hidden="true"><path d="M12 24V9l13-3v15M12 24c0 3-7 4-7 0s7-5 7 0m13-3c0 3-7 4-7 0s7-5 7 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>')+'</span>';}
  const key=(p,t)=>'playlists:'+p.id+(t?':'+t.id:'');
  function playlistRow(p){return '<button class="sp-row" data-a="spPlaylist" data-id="'+esc(p.id)+'"'+h.lp(key(p))+'>'+cover(p,'small')+'<span><b data-verbatim>'+esc(label(p))+'</b><small>'+esc(text('Playlist','Playlist'))+' · '+esc(NS.char(NS.dev(p.device).owner).name)+'</small></span><span class="sp-more">›</span></button>';}
  function trackRow(p,t,k,stamp,focus){return '<button class="sp-row sp-track'+(focus?' sp-focus':'')+'" data-a="spTrack" data-id="'+esc(p.id)+'" data-track="'+esc(t.id)+'"'+(k&&k.startsWith('listening:')?' data-entry-key="'+esc(k)+'"':'')+h.lp(k||key(p,t))+'>'+trackArt(t)+'<span><b data-verbatim>'+esc(t.title)+'</b><small data-verbatim>'+esc(t.artist)+' · '+esc(t.album)+'</small>'+(stamp?'<small>'+esc(stamp)+'</small>':'')+'</span><span class="sp-more">›</span></button>';}
  const tabIcons={home:'<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',library:'<path d="M4 3v18M10 3v18m5-18 5 17"/>'};
  function nav(tab){return '<nav class="sp-tabs" aria-label="'+esc(text('Spotify navigation','Navigation Spotify'))+'">'+[['home',text('Home','Accueil')],['search',text('Search','Rechercher')],['library',text('Your Library','Bibliothèque')]].map(([id,title])=>'<button data-a="spTab" data-tab="'+id+'" '+(tab===id?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+tabIcons[id]+'</svg><span data-verbatim>'+esc(title)+'</span></button>').join('')+'</nav>';}
  function page(title,body,tab,back){const options={title:'Spotify',always:true};if(back)options.back='';return '<div class="view sp-view">'+h.nav(options)+'<div class="scroll sp-scroll"><h1 data-verbatim>'+esc(title)+'</h1>'+body+'</div>'+nav(tab||'library')+'</div>';}
  const empty=()=>h.empty(text('Not available on this device','Indisponible sur cet appareil'));
  function heading(en,fr){return '<h2 data-verbatim>'+esc(text(en,fr))+'</h2>';}
  function link(label,action){return '<button class="sp-link" data-a="'+action+'"><b data-verbatim>'+esc(label)+'</b><span>›</span></button>';}
  function groupRows(id,kind,value,artist){const seen=new Set();return all(id).flatMap(p=>songs(p,id).filter(t=>t[kind]===value&&(!artist||t.artist===artist)).filter(t=>{const k=JSON.stringify([t.title,t.artist,t.album]);if(seen.has(k))return false;seen.add(k);return true;}).map(t=>trackRow(p,t))).join('');}
  NS.apps.spotify={
    render(r,c){
      ui._darkTop=true;
      const id=c.devId,pls=all(id),l=listening(id),tab=r.tab||'home';
      if(!deviceOK(id))return page('Spotify',empty(),'home','');
      if(r.v==='playlist'||r.v==='track'){
        const p=NS.rec('playlists',r.id);if(!visible(p,id))return page('Spotify',empty(),'library','Back');
        if(r.v==='track'){
          const t=(p.tracks||[]).find(t=>t.id===r.track);if(!trackVisible(p,t,id))return page('Spotify',empty(),'library','Back');
          const entry=entryMatch(r.entryKey);const useEntry=entry&&entry.p.id===p.id&&entry.t.id===t.id&&entry.l.device===id;const saveKey=useEntry?r.entryKey:key(p,t);
          const context=useEntry?'<p class="sp-listen-stamp" data-verbatim>'+esc(entry.kind==='recent'?text('Played on','Écouté le'):text('Liked on','Liké le'))+' '+esc(NS.fullDate(entry.entry.t))+' · '+esc(NS.hm(entry.entry.t))+'</p>':'';
          const adder=t.addedBy&&NS.rec('characters',t.addedBy)?'<p data-verbatim>'+esc(text('Added by','Ajouté par'))+' '+esc(NS.char(t.addedBy).name)+'</p>':'';
          return page(t.title,'<div class="sp-hero"'+h.lp(key(p,t))+'>'+trackArt(t)+'<div><b data-verbatim>'+esc(t.artist)+'</b><p data-verbatim>'+esc(t.album)+' · '+esc(t.year)+'</p><p>'+esc(text('Added','Ajouté le'))+' '+esc(NS.fullDate(t.added))+'</p>'+adder+'</div></div>'+context+'<div class="sp-actions">'+
            '<button data-a="spArtist" data-id="'+esc(t.artist)+'">'+esc(text('View artist','Voir l’artiste'))+'</button><button data-a="spAlbum" data-id="'+esc(t.album)+'" data-artist="'+esc(t.artist)+'">'+esc(text('View album','Voir l’album'))+'</button></div><p class="sp-note" data-verbatim>'+esc(text('Read-only library · playback is unavailable','Bibliothèque en lecture seule · lecture audio indisponible'))+'</p>'+link(text(NS.isSaved(saveKey)?'Remove from Evidence':'Save to Evidence',NS.isSaved(saveKey)?'Retirer des preuves':'Ajouter aux preuves'),'spSaveTrack'),'library','Back');
        }
        const collab=(p.collaborators||[]).map(k=>NS.char(k).name).join(', ');
        return page(label(p),'<div class="sp-hero"'+h.lp(key(p))+'>'+cover(p,'large')+'<div><p data-verbatim>'+esc(field(p,'description'))+'</p><b data-verbatim>'+esc(NS.char(NS.dev(id).owner).name)+(collab?' · '+esc(collab):'')+'</b><p>'+esc(text('Playlist','Playlist'))+' · '+songs(p,id).length+' '+esc(text('songs','titres'))+'</p></div></div>'+link(text(NS.isSaved(key(p))?'Remove from Evidence':'Save to Evidence',NS.isSaved(key(p))?'Retirer des preuves':'Ajouter aux preuves'),'spSavePlaylist')+songs(p,id).map(t=>trackRow(p,t)).join(''),'library','Back');
      }
      if(r.v==='artist'||r.v==='album'){const value=String(r.id||''),rows=groupRows(id,r.v,value,r.v==='album'?r.artist:null);return page(rows?value:'Spotify',rows||empty(),'library','Back');}
      if(r.v==='liked'||r.v==='history'){
        const kind=r.v==='liked'?'liked':'recent',entries=collect(l,kind);
        return page(kind==='liked'?text('Liked Songs','Titres likés'):text('Recently played','Écoutés récemment'),entries.map(({p,t,entry})=>trackRow(p,t,'listening:'+l.id+':'+entry.id,NS.fullDate(entry.t)+' · '+NS.hm(entry.t),r.entry===entry.id)).join('')||empty(),'library','Back');
      }
      if(tab==='search'){
        return page(text('Search','Rechercher'),'<input class="sp-search" type="search" value="'+esc(typeof r.q==='string'?r.q:'')+'" placeholder="'+esc(text('Songs, artists or playlists','Titres, artistes ou playlists'))+'" aria-label="'+esc(text('Search','Rechercher'))+'"><div class="sp-results">'+pls.map(playlistRow).join('')+pls.flatMap(p=>songs(p,id).map(t=>trackRow(p,t))).join('')+'</div><p class="sp-no-results" hidden data-verbatim>'+esc(text('No matching results','Aucun résultat'))+'</p>','search','');
      }
      if(tab==='library')return page(text('Your Library','Bibliothèque'),link(text('Liked Songs','Titres likés'),'spLiked')+link(text('Recently played','Écoutés récemment'),'spHistory')+pls.map(playlistRow).join(''),'library','');
      return page('Spotify',heading('Your playlists','Tes playlists')+'<div class="sp-grid">'+pls.map(playlistRow).join('')+'</div>'+heading('Recently played','Écoutés récemment')+collect(l,'recent').slice(0,4).map(({p,t,entry})=>trackRow(p,t,'listening:'+l.id+':'+entry.id,NS.fullDate(entry.t)+' · '+NS.hm(entry.t))).join('')+link(text('See listening history','Voir l’historique d’écoute'),'spHistory')+heading('Liked Songs','Titres likés')+collect(l,'liked').slice(0,3).map(({p,t,entry})=>trackRow(p,t,'listening:'+l.id+':'+entry.id)).join(''),'home','');
    },
    after(v,r){const input=v?.querySelector('.sp-search');if(input){function filter(){const q=NS.norm(input.value);let n=0;for(const row of v.querySelectorAll('.sp-results .sp-row')){row.hidden=!!q&&!NS.norm(row.textContent).includes(q);if(!row.hidden)n++;}const no=v.querySelector('.sp-no-results');if(no)no.hidden=n>0;}filter();input.oninput=()=>{r.q=input.value;filter();NS.save();};}if(r.entry){const hit=v?.querySelector('.sp-focus');if(hit)hit.scrollIntoView({block:'center'});}},
    act:{
      spTab(el){const tab=el.dataset.tab;if(!['home','search','library'].includes(tab))return;const stack=ui.navOf('spotify');stack.splice(0,stack.length,{v:'root',tab});ui.rerender();NS.save();},
      spPlaylist(el){ui.push({v:'playlist',id:el.dataset.id});},
      spTrack(el){ui.push({v:'track',id:el.dataset.id,track:el.dataset.track,entryKey:el.dataset.entryKey});},
      spArtist(el){ui.push({v:'artist',id:el.dataset.id});},
      spAlbum(el){ui.push({v:'album',id:el.dataset.id,artist:el.dataset.artist});},
      spLiked(){ui.push({v:'liked'});},spHistory(){ui.push({v:'history'});},
      spSavePlaylist(){const r=ui.route();toggle('playlists:'+r.id);},
      spSaveTrack(){const r=ui.route(),e=entryMatch(r.entryKey);toggle(e&&e.p.id===r.id&&e.t.id===r.track&&e.l.device===NS.S.active?r.entryKey:'playlists:'+r.id+':'+r.track);}
    }
  };
  function toggle(k){if(NS.isSaved(k))NS.unsaveItem(k);else NS.saveItem(k);ui.rerender();}
  function entryMatch(k){if(typeof k!=='string')return null;const p=k.split(':');if(p.length!==3||p[0]!=='listening')return null;const l=NS.rec('listening',p[1]);if(!l||!visible(l,l.device))return null;const kind=(l.liked||[]).some(e=>e.id===p[2])?'liked':'recent',e=(l[kind]||[]).find(e=>e.id===p[2]),match=resolveEntry(l,e);return match?{...match,l,kind}:null;}
  function musicInfo(k){
    const parts=String(k).split(':');if(parts.length<2||parts.length>3)return null;const [table,id,sub]=parts;if(!id||(parts.length===3&&!sub))return null;
    if(table==='playlists'){
      const p=NS.rec(table,id);if(!p||!visible(p,p.device))return null;
      const t=sub&&(p.tracks||[]).find(t=>t.id===sub);if(sub&&!trackVisible(p,t,p.device))return null;
      return {key:k,table,id,rec:p,dev:p.device,app:'spotify',t:t?t.added:p.t,title:t?t.title:label(p),text:t?t.artist+' · '+t.album:field(p,'description'),sub:t?t.album:label(p),musicRoute:{v:t?'track':'playlist',id,track:t?.id}};
    }
    if(table==='listening'){
      const match=entryMatch(k);if(!match)return null;const {l,kind,entry:e}=match;
      return {key:k,table,id,rec:l,dev:l.device,app:'spotify',t:e.t,title:match.t.title,text:match.t.artist+' · '+match.t.album,sub:kind==='liked'?text('Liked Songs','Titres likés'):text('Recently played','Écoutés récemment'),musicRoute:{v:kind==='liked'?'liked':'history',entry:sub}};
    }
    return null;
  }
  const own=k=>/^(playlists|listening):/.test(String(k));
  const priorInfo=NS.itemInfo;NS.itemInfo=function(k){return own(k)?musicInfo(k):priorInfo.apply(this,arguments);};
  const priorOpen=NS.openItem;NS.openItem=function(k){if(!own(k))return priorOpen.apply(this,arguments);const inf=musicInfo(k);if(!inf){ui.toast(text('Item no longer available','Élément indisponible'));return;}ui.go({dev:inf.dev,app:'spotify',stack:[{v:'root',tab:'library'},inf.musicRoute]});};
  // Optional music bookmarks are real saved items, but never emit a progression flag.
  const priorSave=NS.saveItem;NS.saveItem=function(k,n){if(!own(k))return priorSave.apply(this,arguments);const info=musicInfo(k);if(!info||NS.isSaved(k))return false;
    NS.S.saved[k]={t:Date.now(),note:n||'',dev:info.dev};NS.S.savedOrder.push(k);NS.save();NS.emit('saved',k);return true;};
  NS.spotify={visible,trackVisible,resolveEntry,itemInfo:musicInfo};
  const oldAppName=ui.appName;ui.appName=function(app){return app==='spotify'?'Spotify':oldAppName.apply(this,arguments);};
  const oldIcon=NS.appIconSvg;NS.appIconSvg=function(app){if(app!=='spotify')return oldIcon.apply(this,arguments);return '<svg viewBox="0 0 60 60" class="ai-svg"><rect width="60" height="60" fill="#121212"/><circle cx="30" cy="30" r="22" fill="#1ed760"/><g stroke="#121212" stroke-linecap="round" fill="none"><path d="M15 24Q30 18 45 26" stroke-width="4"/><path d="M18 31Q30 26 42 32" stroke-width="3.5"/><path d="M21 38Q30 34 39 39" stroke-width="3"/></g></svg>';};
})(window.NS);
