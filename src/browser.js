
/* Safari's recovered history, local browsing and the in-story Archive. */
'use strict';
(function(NS){
  const ui=NS.ui, h=NS.h, esc=NS.esc;
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const now=id=>NS.devNow(id);
  function allowed(w,id) { return !!w && (NS.preview.all || ((!w.onlyDevices || w.onlyDevices.includes(id)) && (!w.t || w.t<=now(id)) && NS.visible(w,id))); }
  NS.browserAllows=allowed;
  function state(id) {const d=NS.D(id); return d.browser || (d.browser={queries:[],visits:[],bookmarks:[]});}
  function record(list,key,value,id) {const s=state(id);s[list]=[{[key]:value,t:now(id)},...s[list].filter(x=>x[key]!==value)].slice(0,80);NS.save();}
  function history(id) {
    const visits=state(id).visits;
    const seeded=NS.list('web',w=>w.hist && w.hist[id] && w.hist[id]<=now(id)).map(w=>({id:w.id,t:w.hist[id]})).sort((a,b)=>b.t.localeCompare(a.t));
    const seen=new Set();return visits.concat(seeded).filter(e=>{if(seen.has(e.id)||!allowed(NS.rec('web',e.id),id))return false;seen.add(e.id);return true;});
  }
  function searches(id){const seen=new Set();return state(id).queries.concat(NS.dev(id).recentSearches||[]).filter(e=>{const k=norm(e.q);if(!k||e.t>now(id)||seen.has(k))return false;seen.add(k);return true;});}
  function row(action,value,title,sub,kind){return NS.rowBtn({a:action,data:' data-value="'+esc(value)+'"',lp:kind?'web:'+value:null,lead:kind?NS.ic.globe:NS.ic.search,title,sub});}
  function historyRows(id,all){const v=history(id);return (all?v:v.slice(0,4)).map(e=>{const w=NS.rec('web',e.id);return row('page',w.id,w.title,NS.shortDate(e.t)+' · '+NS.hm(e.t),true);}).join('');}
  function searchRows(id,all){return searches(id).slice(0,all?80:5).map(e=>row('query',e.q,NS.tr(e.q),NS.shortDate(e.t)+' · '+NS.hm(e.t))).join('');}
  function address(val,id){return '<div class="urlbar glass"><span>'+NS.ic.search+'</span><input aria-label="Address" placeholder="Search or enter website" enterkeyhint="go" value="'+esc(val||'')+'">'+(id?h.icbtn(NS.isSaved('web:'+id)?NS.ic.bookmarkFill:NS.ic.bookmark,'savePage',' data-value="'+esc(id)+'"','Save to Evidence'):'')+h.icbtn(NS.ic.tabs,'startPage','','Start page')+'</div>';}
  function group(title,html){return '<h3>'+esc(title)+'</h3><div class="grp browser-group">'+html+'</div>';}
  function start(id){const favs=NS.list('web',w=>allowed(w,id)&&(w.fav||[]).includes(id));const tabs=NS.list('web',w=>allowed(w,id)&&(w.tabs||[]).includes(id));
    return NS.view('<div class="scroll notop"><div class="sstart">'+(favs.length?'<h3>Favorites</h3><div class="favs">'+favs.map(w=>'<button data-a="page" data-value="'+esc(w.id)+'"><span class="fi" style="background:'+esc(w.color||'#253655')+'">'+esc(w.archive?'AO3':w.site[0])+'</span>'+esc(w.site)+'</button>').join('')+'</div>':'')+(tabs.length?group('Open Tabs',tabs.map(w=>row('page',w.id,w.title,w.url,true)).join('')):'')+group('Recent searches',searchRows(id,false))+group('Recently visited',historyRows(id,false)+NS.rowBtn({a:'history',title:'Show all history',cls:'link'}))+'</div></div>'+address(''),{grouped:true});}
  function cleanAddress(q){return String(q||'').trim().replace(/^https?:\/\/(?:www\.)?/i,'').replace(/^www\./,'').replace(/\/+$/,'').toLowerCase();}
  function openPage(page,id,chapter){if(!allowed(NS.rec('web',page),id))return;record('visits','id',page,id);ui.push({v:'page',id:page,chapter:chapter||1});}
  NS.openBrowserPage=openPage;
  function search(q,id){q=String(q||'').trim();if(!q)return;record('queries','q',q,id);NS.searched(q);const canonical=NS.canonicalQuery(q);if(canonical!==q)NS.searched(canonical);
    const url=cleanAddress(q);const chapter=url.match(/^(archiveofourown\.org\/works\/[a-z0-9-]+)\/chapters\/(\d+)$/);const w=NS.list('web',w=>allowed(w,id)&&cleanAddress(w.url)===(chapter?chapter[1]:url))[0]; if(w)openPage(w.id,id,chapter?+chapter[2]:1);else ui.push({v:'search',id:q});}
  function matches(q,id){const n=norm(q),tokens=n.split(/\s+/).filter(t=>t.length>1);const other=norm(NS.canonicalQuery(q));return NS.list('web',w=>allowed(w,id)).map(w=>{
    const kw=(w.kw||[]).flatMap(k=>[norm(k),norm(NS.tr(k))]);const title=norm(w.title+' '+NS.tr(w.title)+' '+w.site+' '+w.url);const body=w.hidden?'':norm((w.body||'')+' '+NS.tr(w.body||'')+' '+(w.tags||[]).join(' '));
    const exact=kw.includes(n)||kw.includes(other);const match=(title+' '+kw.join(' ')+' '+body);
    const score=(title===n?180:0)+(exact?90:0)+(title.includes(n)?50:0)+(tokens.length&&tokens.every(t=>match.includes(t))?24:0);
    return {w,score:(!w.hidden||exact)?score:0};}).filter(r=>r.score).sort((a,b)=>b.score-a.score||(b.w.rank||0)-(a.w.rank||0)).map(r=>r.w);}
  function btn(a,value,label,cls){return '<button class="'+(cls||'')+'" data-a="'+a+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';}
  function snippet(w){const src=w.snippet||w.summary;const t=src?NS.tr(src):NS.tr(w.body||'');const line=t.split('\n').map(l=>l.replace(/^#+\s*|^[-*•]\s+/,'').replace(/\*\*?|__/g,'').trim()).filter(Boolean);return line.slice(0,2).join(' · ');}
  function results(q,id){const found=matches(q,id);return NS.view('<div class="scroll notop"><div class="sstart"><h3><span>Search results</span> · '+esc(q)+'</h3>'+ (found.map(w=>'<button class="sresult" data-a="page" data-value="'+esc(w.id)+'"><small>'+esc(w.url)+'</small><b>'+esc(w.title)+'</b><span>'+esc(snippet(w).slice(0,155))+'</span></button>').join('')||h.empty('No results','Try a name, a place or a phrase from the case.'))+'</div></div>'+address(q),{grouped:true});}
  const workList=id=>NS.list('web',w=>w.archive==='work'&&allowed(w,id));
  function archiveTop() {return '<header class="arc-header">'+btn('arcHome','','Archive of Our Own','arc-wordmark')+'<span>beta</span></header><nav class="arc-nav">'+btn('page','w_ao3_author','Author profile')+btn('arcHome','','Works')+btn('arcTags','','Tags')+btn('arcMarks','','Bookmarks')+'</nav>';}
  function tags(w){return [w.fandom,...w.tags].map(t=>btn('arcTag',t,t,'arc-tag')).join(' ');}
  function words(w){return w.chapters.reduce((n,c)=>n+c[1].trim().split(/\s+/).length,0);}
  const local=(en,fr)=>NS.copy?NS.copy(en,fr):NS.language()==='fr'?fr:en;
  function excerptCard(w){return '<article class="arc-card"><div class="arc-heading">'+btn('page',w.id,w.title,'arc-title')+'<div>artygguk</div></div><small>'+esc(w.rating)+' · '+(NS.catalog?NS.copy('English excerpt','Extrait en français','Fragmento en español'):local('English excerpt','Extrait en anglais'))+'</small><div class="arc-tags">'+tags(w)+'</div><p>'+esc(w.summary)+'</p></article>';}
  function workCard(w){if(w.excerpt)return excerptCard(w);return '<article class="arc-card"><div class="arc-rating" aria-label="General audiences">G</div><div class="arc-heading">'+btn('page',w.id,NS.tr(w.title),'arc-title')+'<div>'+'<span class="arc-author">'+esc(NS.tr(w.author))+'</span>'+'</div></div><small>'+esc(NS.fullDate(w.t))+'</small><div class="arc-tags">'+tags(w)+'</div><p>'+esc(NS.tr(w.summary))+'</p><footer><span>'+words(w)+' <span>words</span></span><span>'+w.chapters.length+'/'+w.chapters.length+' <span>chapters</span></span><span>'+w.kudos+' <span>kudos</span></span></footer></article>';}
  function popularTags(all) {
    const counts=new Map();
    all.forEach(w=>w.tags.forEach(tag=>counts.set(tag,(counts.get(tag)||0)+1)));
    return '<aside class="arc-popular"><b>Popular tags on this shelf</b><div class="arc-tags">'+
      Array.from(counts).filter(pair=>pair[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,6)
        .map(([tag,n])=>btn('arcTag',tag,NS.tr(tag)+' ('+n+')','arc-tag')).join(' ')+'</div></aside>';
  }
  function authorCard() {
    return '<article class="arc-author-card"><small>Archive of Our Own</small><h2>artygguk</h2><a class="arc-real-profile" href="https://archiveofourown.org/users/artygguk" target="_blank" rel="noopener noreferrer">Open artygguk on AO3</a><p>This link opens the author’s real AO3 profile in a new tab.</p></article>';
  }
  function archiveView(r,id){const all=workList(id);const w=r.v==='page'?NS.rec('web',r.id):null;const prefix=archiveTop();let content, url='archiveofourown.org';
    if(w && w.archive==='profile'){
      url=w.url;
      content=authorCard()+'<h2>'+local('Works by artygguk','Œuvres d’artygguk')+'</h2>'+all.filter(x=>x.excerpt).map(excerptCard).join('')+btn('arcHome','','Browse works','arc-tool');
    }else if(w&&w.excerpt){
      url=w.url;
      content='<article class="arc-work"><h1>'+esc(w.title)+'</h1><div class="arc-by">artygguk</div><small>'+esc(w.rating)+' · '+esc(w.warning)+'</small><p>'+(NS.catalog?NS.copy('Opening excerpt · English','Début de l’œuvre · français','Inicio de la obra · Español'):local('Opening excerpt · English','Début de l’œuvre · anglais'))+'</p>'+(NS.catalog?NS.field(w.chapters[0],1):w.chapters[0][1]).split('\n\n').map(p=>'<p data-verbatim lang="'+(NS.catalog?NS.language():'en')+'">'+esc(p)+'</p>').join('')+'<div class="arc-tools">'+btn('arcMark',w.id,state(id).bookmarks.includes(w.id)?'Remove bookmark':'Bookmark','arc-tool')+'<a href="https://'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+local('Continue on AO3','Lire la suite sur AO3')+'</a></div></article>';
    }else if(w&&w.archive==='work'){
      const ch=Math.max(1,Math.min(w.chapters.length,Number(r.chapter)||1)),part=w.chapters[ch-1];url=w.url+(w.chapters.length>1?'/chapters/'+ch:'');
      const marked=state(id).bookmarks.includes(w.id);
      const move=(num,label)=>btn('arcChapter',num,label,'arc-tool');
      content='<article class="arc-work"><div class="arc-facts"><b>Rating</b><span>'+esc(w.rating)+'</span><b>Archive warning</b><span>No Archive Warnings Apply</span><b>Category</b><span>'+esc(w.category)+'</span><b>Tags</b><span>'+tags(w)+'</span></div><h1>'+esc(NS.tr(w.title))+'</h1><div class="arc-by">'+'<span class="arc-author">'+esc(NS.tr(w.author))+'</span>'+'</div><p class="arc-summary">'+esc(NS.tr(w.summary))+'</p><div class="arc-tools">'+btn('arcMark',w.id,marked?'Remove bookmark':'Bookmark','arc-tool')+'<label><span>Chapter index</span><select aria-label="Chapter index" data-chapters>'+w.chapters.map((c,i)=>'<option value="'+(i+1)+'"'+(i+1===ch?' selected':'')+'>'+(i+1)+' · '+esc(NS.tr(c[0]))+'</option>').join('')+'</select></label></div><h2>'+esc(ch+'. '+NS.tr(part[0]))+'</h2>'+part[1].split('\n\n').map(p=>'<p>'+esc(NS.tr(p))+'</p>').join('')+'<div class="arc-tools">'+(ch>1?move(ch-1,'Previous chapter'):'')+(ch<w.chapters.length?move(ch+1,'Next chapter'):'')+'</div><p class="arc-stats">'+w.kudos+' <span>readers left kudos</span></p><h3>Comments</h3>'+((w.readerComments||[]).map(pair=>'<blockquote><b>'+esc(pair[0])+'</b><p>'+esc(NS.tr(pair[1]))+'</p></blockquote>').join('')||'<p>No comments yet</p>')+'</article>';
    }else if(r.v==='arcTags'){const ts=Array.from(new Set(all.flatMap(w=>[w.fandom,...w.tags]))).sort();content='<h2>Browse tags</h2><div class="arc-tags">'+ts.map(t=>btn('arcTag',t,t,'arc-tag')).join(' ')+'</div>';}
    else{let list=all;const q=norm(r.q);if(r.v==='arcMarks')list=list.filter(w=>state(id).bookmarks.includes(w.id));if(r.tag)list=list.filter(w=>[w.fandom,...w.tags].includes(r.tag));if(r.author)list=list.filter(w=>w.author===r.author);
      if(q)list=list.filter(w=>{const vals=[w.title,w.summary,w.author,w.fandom,...w.tags,...(w.kw||[])];return q.split(' ').every(t=>norm(vals.flatMap(v=>[v,NS.tr(v)]).join(' ')).includes(t));});list.sort(r.sort==='kudos'?(a,b)=>b.kudos-a.kudos:(a,b)=>b.t.localeCompare(a.t));
      content=(w&&w.archive==='home'?authorCard():'')+'<h2>'+esc(r.tag||r.author||(r.v==='arcMarks'?'Bookmarks':'BTS bookshelf'))+'</h2><form class="arc-search"><input name="q" aria-label="Search works" placeholder="Search works" value="'+esc(r.q||'')+'"><select aria-label="Sort works" name="sort"><option value="date">Date updated</option><option value="kudos"'+(r.sort==='kudos'?' selected':'')+'>Kudos</option></select><button type="submit">Search</button></form>'+((!r.q&&!r.tag&&r.v!=='arcMarks')?popularTags(all):'')+'<div class="arc-count">'+list.length+' <span>works</span></div>'+ ((q && 'artygguk'.includes(q) ? authorCard() : '')+list.map(workCard).join('')||h.empty(r.v==='arcMarks'?'No bookmarks yet':'No works found'));}
    return NS.view('<div class="scroll notop"><section class="archive">'+prefix+'<main>'+content+'</main></section></div>'+address(url,w&&w.id));}
  function pressPosts(w,id) {
    return (w.pressEntries || []).map(key=>NS.rec('posts',key)).filter(p=>{
      const by=p && NS.rec('profiles',p.by);
      return by && !by.private && !p.archived && !p.deleted && !p.story && NS.visible(p,id) && NS.ok(by.req) && p.t<=now(id);
    }).sort((a,b)=>b.t.localeCompare(a.t));
  }
  NS.pressHas=(key,id)=>{const w=NS.rec('web','w_courier_updates');return allowed(w,id)&&pressPosts(w,id).some(p=>p.id===key);};
  function pressDigest(w,id) {
    return pressPosts(w,id).map(p=>{
      const profile=NS.rec('profiles',p.by), photo=p.imgs && p.imgs[0];
      const av=NS.safeUrl(profile.avatar)&&profile.avatar!=='none'?'<span class="av" style="width:36px;height:36px"><img alt="" src="'+esc(NS.safeUrl(profile.avatar))+'"></span>':h.av(profile.char||profile.name,36,'',{avatar:profile.avatar==='none'?'none':''});
      const pic=photo&&!NS.photoPending(NS.rec('photos',photo))?'<img loading="lazy" src="'+esc(h.photoUrl(photo))+'" alt="'+esc(NS.tr((NS.rec('photos',photo)||{}).alt || ''))+'">':'';
      return '<article class="press-entry" id="press-'+esc(p.id)+'"'+h.lp('posts:'+p.id)+'><div class="pe-h">'+av+'<span><b>'+esc(profile.name)+'</b><small>@'+esc(profile.handle)+'</small></span><span class="pe-x">'+(p.app==='chirp'?'X':'')+'</span></div>'+
        '<p>'+esc(NS.tr(p.x))+'</p>'+pic+'<time>'+esc(NS.hm(p.t,true)+' · '+NS.fullDate(p.t))+'</time></article>';
    }).join('');
  }
  function pageView(r,c,evidence){const w=NS.rec('web',r.id),id=evidence?NS.mainDev():c.devId;if(!allowed(w,id))return NS.view(h.empty('Page unavailable'));if(w.archive)return archiveView(r,id);
    const site=NS.sites?.article(w,id,w.pressEntries?pressDigest(w,id):'');
    if(site)return NS.view('<div class="scroll notop"><div class="site-page">'+site+'</div></div>'+address(w.url,w.id));
    return NS.view('<div class="scroll notop"><div class="web"'+h.lp('web:'+w.id)+'><div class="site '+esc(w.style||'news')+'"><span>'+esc(w.site)+'</span><span>'+esc(w.section||'')+'</span></div>'+(w.archived?'<div class="arch"><span>Archived snapshot</span> · '+esc(NS.fullDate(w.archived))+'</div>':'')+'<div class="wb">'+(w.kicker?'<small>'+esc(w.kicker)+'</small>':'')+'<h1>'+esc(w.title)+'</h1><div class="by">'+esc([w.by,w.t?NS.fullDate(w.t)+(w.showTime?' · '+NS.hm(w.t):''):''].filter(Boolean).join(' · '))+'</div>'+(w.img?'<div class="hero" style="background-image:url(\''+h.photoUrl(w.img)+'\')" data-a="openPhotoSheet" data-id="'+esc(w.img)+'"></div>':'')+NS.md(w.body)+(w.pressEntries?pressDigest(w,id):'')+'</div></div></div>'+address(w.url,w.id));}
  NS.pageView=(r,c)=>pageView(r,c,true);
  NS.apps.safari={render(r,c){const id=c.devId;if(r.v==='site')return NS.view('<div class="scroll notop"><div class="site-page">'+NS.sites.hub(r.site,r.section,id)+'</div></div>'+address(NS.sites.base(r.site)));if(r.v==='page')return pageView(r,c);if(r.v.startsWith('arc'))return archiveView(r,id);if(r.v==='search')return results(r.id,id);if(r.v==='history')return NS.view(h.nav({back:'Start',title:'History'})+'<div class="scroll"><div class="sstart">'+group('Search history',searchRows(id,true))+group('Visited pages',historyRows(id,true))+'</div></div>',{grouped:true});return start(id);},
    after(v,r,c){if (r.post && NS.pressHas(r.post,c.devId)) v.querySelector('#press-'+CSS.escape(r.post))?.scrollIntoView({block:'center'});if(r.v==='page'&&allowed(NS.rec('web',r.id),c.devId))NS.viewed('web',r.id);const input=v.querySelector('.urlbar input');if(input)input.addEventListener('keydown',e=>{if(e.key==='Enter')search(input.value,c.devId);});const form=v.querySelector('.arc-search');if(form)form.onsubmit=e=>{e.preventDefault();ui.push({...r,v:r.v==='arcMarks'?'arcMarks':'arcList',q:form.elements.q.value.trim(),sort:form.elements.sort.value});};const chapter=v.querySelector('[data-chapters]');if(chapter)chapter.onchange=()=>ui.push({...r,chapter:+chapter.value});},
    act:{page:el=>openPage(el.dataset.value,NS.S.active),query:el=>search(el.dataset.value,NS.S.active),history:()=>ui.push({v:'history'}),startPage(){ui.navOf('safari').splice(1);NS.save();ui.rerender();},savePage(el){const k='web:'+el.dataset.value;if(NS.isSaved(k))NS.unsaveItem(k);else{NS.saveItem(k);ui.toast('Saved to Evidence');}ui.rerender();},arcHome:()=>ui.push({v:'arcList'}),arcTags:()=>ui.push({v:'arcTags'}),arcMarks:()=>ui.push({v:'arcMarks'}),arcTag:el=>ui.push({v:'arcList',tag:el.dataset.value}),arcAuthor:el=>ui.push({v:'arcList',author:el.dataset.value}),arcChapter:el=>ui.push({...ui.route(),chapter:+el.dataset.value}),arcMark(el){const s=state(NS.S.active),id=el.dataset.value;s.bookmarks=s.bookmarks.includes(id)?s.bookmarks.filter(k=>k!==id):s.bookmarks.concat(id);NS.save();ui.rerender();}}};
})(window.NS);

