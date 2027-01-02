/* Websites inside the case browser. Each site has its own template, so a newspaper looks like a newspaper,
   a school looks like a school and a government page looks like one. Everything stays offline. */
'use strict';
(function(NS){
  const esc=NS.esc,h=NS.h,ui=NS.ui,T=s=>esc(NS.tr(s));
  const sites={
    courier:{kind:'news',name:'The Seoul Courier',url:'seoulcourier.example',home:'w_courier_home',sections:{
      'Education':['w_courier_jimin','w_courier_cams','w_courier_2025','w_courier_tip','w_courier_plaque'],
      'City':['w_courier_budget','w_courier_resign','w_courier_arrest','w_courier_trial'],
      'Photos':['w_auction'],'School community':['w_courier_updates'],'About':['w_courier_contact','w_courier_corrections']}},
    school:{kind:'school',name:'Hanseong Academy',ko:'한성고등학교',url:'hanseong.ac.kr',home:'w_hanseong_home',sections:{
      'News':['w_hanseong_stmt26','w_hanseong_stmt25','w_hanseong_review','w_hanseong_council','w_hanseong_film','w_hanseong_sport','w_hanseong_robotics','w_maths'],
      'Families':['w_hanseong_parents','w_hanseong_facilities','w_gate'],
      'Students':['w_hanseong_lib','w_photoform','w_transfer','w_showcase','w_hanseong_peer']},
      by:{w_hanseong_stmt26:'Office of the Principal',w_hanseong_stmt25:'Office of the Principal',w_hanseong_parents:'Office of the Principal',w_hanseong_review:'Office of the Principal',
        w_hanseong_facilities:'Facilities office',w_gate:'School office',w_hanseong_lib:'Library',w_photoform:'Pastoral office',w_transfer:'School office',w_showcase:'Dance club',
        w_hanseong_peer:'Pastoral office',w_hanseong_council:'Student council',w_hanseong_film:'Arts department',w_hanseong_sport:'Sport department',w_hanseong_robotics:'Science department',w_maths:'Mathematics department'},
      attach:{w_hanseong_parents:['Letter_to_families_20260211.pdf','182 KB'],w_hanseong_facilities:['Facilities_notice_0203.pdf','96 KB'],w_transfer:['Transfer_request_form.hwp','41 KB'],w_photoform:['Image_report_form.pdf','58 KB']}},
    restaurant:{kind:'shop',name:'Sorae',ko:'소래',url:'sorae.example',tag:'Modern Korean · Cheongdam',hours:'Lunch 11:30–14:30 · Dinner 17:30–22:00',addr:'18 Dosan-daero 81-gil, Gangnam-gu, Seoul',insta:'@sorae.cheongdam',sections:{'Reservations':['w_sorae']},nav:['Menu','Reservations','Private rooms','Gift cards']},
    florist:{kind:'shop',name:'Seongbuk Flower Market',ko:'성북꽃시장',url:'seongbukflowers.example',tag:'Florist since 1987',hours:'Every day from 7:00 · Sundays until 13:00',addr:'52 Seongbuk-ro, Seongbuk-gu, Seoul',insta:'@seongbuk.flowers',sections:{'Shop':['w_flowers']},nav:['Bouquets','Columbarium','Events','Find us']},
    bamboo:{kind:'board',name:'Hanseong Bamboo Forest',ko:'한성 대나무숲',url:'bambooforest.example',sections:{'Board':['w_bamboo']}},
    sen:{kind:'gov',name:'Seoul Office of Education',ko:'서울특별시교육청',url:'sen.example',color:'#1f5fa8',dept:'Student Safety Division',phone:'117 (24 hours)',sections:{'Report':['w_tae_search']},nav:['Schools','Parents','Student safety','Report']},
    privacy:{kind:'gov',name:'Personal Information Protection Office',ko:'개인정보보호처',url:'privacy.example',color:'#3b5b7a',dept:'Public Guidance Team',phone:'182',sections:{'FAQ':['w_cctv']},nav:['Your rights','CCTV','Report','FAQ']},
    police:{kind:'gov',name:'Seoul Metropolitan Police',ko:'서울경찰청',url:'police.example',color:'#173a6e',dept:'Youth Protection Unit',phone:'112 (emergency) · 182 (other enquiries)',sections:{'Young people':['w_police_youth']},nav:['Report a crime','Young people','Victims','Contact']},
    snu:{kind:'portal',name:'Seoul National University',sub:'Office of Admissions',url:'admissions.snu.example',color:'#0f2e5c',sections:{'My application':['w_snu']}},
    arts:{kind:'uni',name:'Seoul Arts University',sub:'Admissions',url:'admissions.seoularts.example',color:'#7a1730',sections:{'Dance':['w_arts_admissions']},nav:['Programmes','Admissions','Campus','News']}
  };
  const info={};
  for(const [site,g] of Object.entries(sites)){
    if(g.home)info[g.home]={site,section:''};
    for(const [section,items] of Object.entries(g.sections))for(const id of items)info[id]=info[id]||{site,section};
  }
  const profile=id=>info[id], allowed=(r,id)=>NS.browserAllows(r,id);
  function items(site,section,id){
    const ids=section?sites[site].sections[section]||[]:Object.values(sites[site].sections).flat();
    return ids.map(key=>NS.rec('web',key)).filter(w=>w&&allowed(w,id)&&(!w.hidden||NS.has('view:'+w.id)||NS.has('web:'+w.id))&&w.id!==sites[site].home)
      .sort((a,b)=>b.t.localeCompare(a.t));
  }
  const now=id=>NS.devNow(id||NS.S.active);
  const dot=s=>s.slice(0,10).replace(/-/g,'.');
  const photo=pid=>NS.rec('photos',pid);
  const real=pid=>{const p=photo(pid);return p&&!NS.photoPending(p);};
  function figure(pid,cls,caption,credit){
    const p=photo(pid);if(!p)return '';
    const cap=caption||p.cap||'';
    const media=real(pid)?'<img loading="lazy" alt="'+esc(NS.tr(p.alt||''))+'" src="'+esc(h.photoUrl(pid))+'">'
      :'<span class="ws-noimg">'+NS.ic.photo+'<span>'+T('Image unavailable in this copy')+'</span></span>';
    return '<figure class="ws-fig '+(cls||'')+'"><button data-a="openPhotoSheet" data-id="'+esc(pid)+'" aria-label="'+esc(NS.tr(p.alt||cap||'Photo'))+'">'+media+'</button>'+
      (cap||credit?'<figcaption>'+(cap?esc(NS.tr(cap)):'')+(credit?' <span class="ws-credit">'+T(credit)+'</span>':'')+'</figcaption>':'')+'</figure>';
  }
  function gallery(w){
    if(!w.gallery||!w.gallery.length)return '';
    return '<div class="ws-gallery">'+w.gallery.map(g=>figure(g.img,'',g.cap,w.site==='The Seoul Courier'?'Photo: Bae Jin':'')).join('')+'</div>';
  }
  function body(w){
    let html=NS.md(w.body);
    /* corrections and updates read as notes, the way a newsroom prints them */
    html=html.replace(/<p class="md-p"><i>((?:Correction|Rectificatif)[\s\S]*?)<\/i><\/p>/g,'<p class="ws-correction"><b>'+T('Correction')+'</b>$1</p>');
    return html+gallery(w);
  }
  const navBtn=(site,section,label,on)=>'<button data-a="siteNav" data-site="'+esc(site)+'" data-section="'+esc(section||'')+'"'+(on?' aria-current="page"':'')+'>'+T(label)+'</button>';
  const inert=list=>(list||[]).map(x=>'<span>'+T(x)+'</span>').join('');

  /* ---------------- The Seoul Courier ---------------- */
  const SEOUL_TEMP=[-4,-1,6,13,18,23,26,27,22,15,7,-1];
  function courierTop(site,section,id){
    const g=sites[site],t=now(id),m=Number(t.slice(5,7))-1;
    const nav=Object.keys(g.sections).filter(k=>k!=='About'&&items(site,k,id).length);
    return '<div class="nw-util"><span>'+esc(NS.longDate(t))+'</span><span>'+T('Seoul')+' '+SEOUL_TEMP[m]+'°C</span><span class="nw-sub">'+T('Subscribe')+'</span></div>'+
      '<header class="nw-mast"><span class="nw-ic" aria-hidden="true">'+NS.ic.dots+'</span><button class="nw-name" data-a="siteNav" data-site="courier" data-verbatim>The Seoul Courier</button><span class="nw-ic" aria-hidden="true">'+NS.ic.search+'</span></header>'+
      '<div class="nw-tag">'+T('Independent journalism for Seoul since 1952')+'</div>'+
      '<nav class="nw-nav" aria-label="'+T('Sections')+'">'+navBtn(site,'','Home',!section)+nav.map(k=>navBtn(site,k,k,k===section)).join('')+'</nav>'+liveStrip(site,id);
  }
  function liveStrip(site,id){
    const live=NS.rec('web','w_courier_updates');
    if(!live||!allowed(live,id))return '';
    return '<button class="nw-live" data-a="siteArticle" data-id="w_courier_updates"><i></i><b>'+T('Live')+'</b><span>'+esc(NS.tr(live.title))+'</span>'+NS.ic.chev+'</button>';
  }
  function courierFoot(){
    return '<footer class="nw-foot"><div class="nw-fname">The Seoul Courier</div><div class="nw-flinks">'+
      '<button data-a="siteArticle" data-id="w_courier_contact">'+T('Contact us')+'</button><button data-a="siteArticle" data-id="w_courier_corrections">'+T('Corrections')+'</button>'+inert(['About us','Advertise','Terms','Privacy'])+'</div>'+
      '<p>© 2026 The Seoul Courier Co., Ltd. · '+T('14 Sejong-daero, Jung-gu, Seoul 04519')+'</p></footer>';
  }
  function kicker(w,site){const where=profile(w.id);return where&&where.section?'<span class="nw-kick">'+T(where.section)+'</span>':'';}
  function card(w,kind,site){
    const pic=w.img&&real(w.img)?'<img loading="lazy" alt="" src="'+esc(h.photoUrl(w.img))+'">':'';
    if(kind==='lead')return '<button class="nw-lead" data-a="siteArticle" data-id="'+esc(w.id)+'">'+(w.img?(pic||'<span class="ws-noimg">'+NS.ic.photo+'</span>'):'')+kicker(w,site)+'<b>'+esc(NS.tr(w.title))+'</b><span class="nw-dek">'+esc(NS.excerpt(firstPara(w),150))+'</span><small>'+esc(byline(w,true))+'</small></button>';
    if(kind==='row')return '<button class="nw-row" data-a="siteArticle" data-id="'+esc(w.id)+'"><span>'+kicker(w,site)+'<b>'+esc(NS.tr(w.title))+'</b><small>'+esc(ago(w))+'</small></span>'+(pic?'<img loading="lazy" alt="" src="'+esc(h.photoUrl(w.img))+'">':'')+'</button>';
    return '';
  }
  function firstPara(w){return (NS.tr(w.body||'').split('\n').find(l=>l.trim()&&!/^\*\*|^\*/.test(l.trim()))||'').replace(/\*\*?/g,'');}
  function byline(w,short){const by=w.by?NS.tr(w.by):'';return [short?by.replace(/,.*$/,''):by,NS.fullDate(w.t)].filter(Boolean).join(' · ');}
  function ago(w){return NS.fullDate(w.t)+(w.showTime?' · '+NS.hm(w.t,true):'');}
  function courierHub(site,section,id){
    const g=sites[site],about=new Set(g.sections.About||[]);
    const all=items(site,section,id).filter(w=>section==='About'||!about.has(w.id));
    if(!all.length)return h.empty('Page unavailable');
    if(section){
      return '<h2 class="nw-sec">'+T(section)+'</h2>'+card(all[0],'lead',site)+all.slice(1).map(w=>card(w,'row',site)).join('');
    }
    const news=all.filter(w=>!w.pressEntries);
    const most=news.slice().sort((a,b)=>(b.rank||0)-(a.rank||0)||b.t.localeCompare(a.t)).slice(0,5);
    let out=(news[0]?card(news[0],'lead',site):'')+'<h2 class="nw-h">'+T('Top stories')+'</h2>'+news.slice(1,5).map(w=>card(w,'row',site)).join('');
    out+='<h2 class="nw-h">'+T('Most read')+'</h2><ol class="nw-most">'+most.map(w=>'<li><button data-a="siteArticle" data-id="'+esc(w.id)+'">'+esc(NS.tr(w.title))+'</button></li>').join('')+'</ol>';
    for(const sec of ['Education','City','Photos']){
      const list=items(site,sec,id).filter(w=>!news.slice(0,5).includes(w));
      if(list.length)out+='<h2 class="nw-h">'+T(sec)+'</h2>'+list.slice(0,4).map(w=>card(w,'row',site)).join('');
    }
    out+='<div class="nw-news"><b>'+T('The Education Briefing')+'</b><span>'+T('Seoul’s schools and universities, every Friday morning.')+'</span><div><input type="email" placeholder="'+T('Email address')+'" aria-label="'+T('Email address')+'" readonly><span class="nw-btn">'+T('Sign up')+'</span></div></div>';
    return out;
  }
  function courierArticle(w,id,press){
    const where=profile(w.id),related=items('courier',where.section,id).filter(r=>r.id!==w.id).slice(0,4);
    const by=w.by?NS.tr(w.by):T('The Seoul Courier');
    return '<article class="nw-art"'+h.lp('web:'+w.id)+'>'+kicker(w,'courier')+'<h1>'+esc(NS.tr(w.title))+'</h1>'+
      (w.archived?'<p class="ws-arch">'+T('Archived snapshot')+' · '+esc(NS.fullDate(w.archived))+'</p>':'')+
      '<div class="nw-by"><span class="nw-av">'+esc(NS.initials(by.replace(/^(By|Par|Photographs by|Photos)\s+/i,'')))+'</span><span><b>'+esc(by)+'</b><small>'+esc(NS.longDate(w.t))+(w.showTime?' · '+esc(NS.hm(w.t,true))+' KST':'')+'</small></span></div>'+
      '<div class="nw-share" aria-hidden="true">'+NS.ic.link+NS.ic.share+NS.ic.bookmark+'</div>'+
      (w.img?figure(w.img,'nw-hero','',w.id.startsWith('w_courier')?'The Seoul Courier':''):'')+
      '<div class="nw-body">'+body(w)+(press||'')+'</div></article>'+
      (related.length?'<aside class="nw-more"><h2 class="nw-h">'+T('More in')+' '+T(where.section)+'</h2>'+related.map(r=>card(r,'row','courier')).join('')+'</aside>':'');
  }

  /* ---------------- Hanseong Academy ---------------- */
  const crest=(size)=>'<svg class="hs-crest" viewBox="0 0 40 46" width="'+size+'" height="'+Math.round(size*1.15)+'" aria-hidden="true"><path d="M20 1 38 7v15c0 12-8 19-18 23C10 41 2 34 2 22V7z" fill="#13284b" stroke="#c9a14a" stroke-width="2"/><path d="M13 13v20M27 13v20M13 23h14" stroke="#e9d39a" stroke-width="3" fill="none"/><path d="M9 37c4 3 7 4 11 5 4-1 7-2 11-5" stroke="#c9a14a" stroke-width="1.4" fill="none"/></svg>';
  function schoolTop(site,section,id){
    const g=sites[site],nav=Object.keys(g.sections).filter(k=>items(site,k,id).length);
    return '<div class="hs-util">'+inert(['Students','Families','Alumni','Admissions'])+'<span class="hs-lang">KOR | <b>'+NS.copy('ENG','FRA','ESP')+'</b></span></div>'+
      '<header class="hs-mast"><button class="hs-name" data-a="siteNav" data-site="school">'+crest(34)+'<span data-verbatim><b>'+NS.copy('HANSEONG ACADEMY','LYCÉE HANSEONG','ACADEMIA HANSEONG')+'</b><small>'+esc(g.ko)+' · '+T('Since 1921')+'</small></span></button><span class="hs-ic" aria-hidden="true">'+NS.ic.dots+'</span></header>'+
      '<nav class="hs-nav">'+navBtn(site,'','Home',!section)+nav.map(k=>navBtn(site,k,k,k===section)).join('')+'</nav>';
  }
  function schoolFoot(){
    return '<footer class="hs-foot">'+crest(30)+'<div><b>Hanseong Academy</b><p>'+T('34 Hanseong-ro, Gangnam-gu, Seoul 06321')+'<br>'+T('Office')+' 02-555-0192 · '+T('Weekdays 08:00–17:00')+'</p><div class="hs-flinks">'+inert(['Privacy policy','Accessibility','Sitemap','Hanseong Academy Foundation'])+'</div><small>© 1921–2026 Hanseong Academy</small></div></footer>';
  }
  const SCHOOL_TAG={News:'News',Families:'Families',Students:'Students'};
  function noticeRow(w){
    const where=profile(w.id);
    return '<button class="hs-row" data-a="siteArticle" data-id="'+esc(w.id)+'"><span class="hs-chip hs-'+esc((where.section||'').toLowerCase())+'">'+T(SCHOOL_TAG[where.section]||where.section)+'</span><b>'+esc(NS.tr(w.title))+'</b><small>'+dot(w.t)+'</small></button>';
  }
  function schoolHub(site,section,id){
    const all=items(site,section,id);
    if(!all.length)return h.empty('Page unavailable');
    if(section)return '<div class="hs-crumb">'+T('Home')+' › '+T(section)+'</div><h2 class="hs-h">'+T(section)+'</h2><div class="hs-board">'+all.map(noticeRow).join('')+'</div>';
    const t=now(id), urgent=all.find(w=>/stmt26|parents/.test(w.id)&&(NS.pd(t)-NS.pd(w.t))<7*864e5);
    let out=(urgent?'<button class="hs-alert" data-a="siteArticle" data-id="'+esc(urgent.id)+'"><b>'+T('Important')+'</b><span>'+esc(NS.tr(urgent.title))+'</span>'+NS.ic.chev+'</button>':'')+
      '<div class="hs-hero">'+crest(64)+'<div><b>'+T('Truth and Service')+'</b><span>'+T('A school in Seoul since 1921')+'</span></div></div>'+
      '<h2 class="hs-h">'+T('Notices')+'</h2><div class="hs-board">'+all.slice(0,8).map(noticeRow).join('')+'</div>';
    const quick=[['w_hanseong_lib','Library'],['w_photoform','Report an image'],['w_gate','Visiting us'],['w_transfer','Transfers'],['','Lunch menu'],['','Academic calendar']];
    out+='<h2 class="hs-h">'+T('Quick links')+'</h2><div class="hs-quick">'+quick.map(([wid,label])=>{
      const w=wid&&NS.rec('web',wid),ok=w&&allowed(w,id);
      return ok?'<button data-a="siteArticle" data-id="'+esc(wid)+'">'+T(label)+'</button>':'<span>'+T(label)+'</span>';
    }).join('')+'</div>';
    return out;
  }
  function schoolArticle(w,id){
    const where=profile(w.id),list=items('school',where.section,id),i=list.findIndex(x=>x.id===w.id);
    const prev=list[i+1],next=list[i-1],g=sites.school,att=g.attach[w.id];
    return '<div class="hs-crumb">'+T('Home')+' › '+T(where.section)+'</div><article class="hs-art"'+h.lp('web:'+w.id)+'><h1>'+esc(NS.tr(w.title))+'</h1>'+
      (w.archived?'<p class="ws-arch">'+T('Archived snapshot')+' · '+esc(NS.fullDate(w.archived))+'</p>':'')+
      '<div class="hs-meta"><span>'+T('Posted')+' '+dot(w.t)+'</span><span>'+T(g.by[w.id]||'School office')+'</span><span>'+T('Views')+' '+(120+NS.hash(w.id)%2400).toLocaleString(NS.language())+'</span></div>'+
      (att?'<div class="hs-attach">'+NS.ic.doc+'<span><b>'+esc(att[0])+'</b><small>'+esc(att[1])+'</small></span></div>':'')+
      (w.img?figure(w.img,'hs-fig'):'')+'<div class="hs-body">'+body(w)+'</div></article>'+
      '<div class="hs-pn">'+(next?'<button data-a="siteArticle" data-id="'+esc(next.id)+'"><small>'+T('Next')+'</small>'+esc(NS.tr(next.title))+'</button>':'')+(prev?'<button data-a="siteArticle" data-id="'+esc(prev.id)+'"><small>'+T('Previous')+'</small>'+esc(NS.tr(prev.title))+'</button>':'')+'</div>'+
      '<div class="hs-back"><button data-a="siteNav" data-site="school" data-section="'+esc(where.section)+'">'+T('Back to list')+'</button></div>';
  }

  /* ---------------- government pages ---------------- */
  function govPage(site,w,id){
    const g=sites[site];
    // The navigation action differs from a Report document's noun.
    const label=x=>x==='Report'&&NS.copy?esc(NS.copy('Report','Signaler','Denunciar')):T(x);
    return '<div class="gv" style="--gv:'+g.color+'"><div class="gv-strip"><i></i>'+T('This is an official government website.')+'</div>'+
      '<header class="gv-mast"><span class="gv-mark" aria-hidden="true"></span><span><b>'+T(g.name)+'</b><small>'+esc(g.ko)+'</small></span><span class="gv-ic" aria-hidden="true">'+NS.ic.search+NS.ic.dots+'</span></header>'+
      '<nav class="gv-nav">'+g.nav.map(x=>'<span>'+label(x)+'</span>').join('')+'</nav><div class="gv-crumb">'+T('Home')+' › '+label(Object.keys(g.sections)[0])+'</div>'+
      '<article class="gv-art"'+h.lp('web:'+w.id)+'><h1>'+esc(NS.tr(w.title))+'</h1><div class="gv-body">'+body(w)+'</div>'+
      '<div class="gv-help"><b>'+T('Was this page helpful?')+'</b><span>'+T('Yes')+'</span><span>'+T('No')+'</span></div>'+
      '<p class="gv-upd">'+T('Last updated')+' '+dot(w.t)+' · '+T(g.dept)+'</p></article>'+
      '<footer class="gv-foot"><b>'+T(g.name)+'</b><p>'+T('Phone')+' '+esc(g.phone)+'</p><div>'+inert(['Privacy policy','Terms of use','Accessibility'])+'</div></footer></div>';
  }
  /* ---------------- university admissions ---------------- */
  function portalPage(site,w,id){
    const g=sites[site],steps=[['Application submitted','2025.09.12',1],['Documents verified','2025.11.28',1],['Interview','2026.02.13 10:00',2],['Result','2026.03.06',0]];
    return '<div class="un" style="--un:'+g.color+'"><header class="un-mast"><b>'+T(g.name)+'</b><small>'+T(g.sub)+'</small><span class="un-user">PARK JIMIN ▾</span></header>'+
      '<nav class="un-nav">'+['My application','Documents','Interview','Messages'].map((x,i)=>'<span'+(i===0?' class="on"':'')+'>'+T(x)+'</span>').join('')+'</nav>'+
      '<article class="un-art"'+h.lp('web:'+w.id)+'><h1>'+esc(NS.tr(w.title))+'</h1><ol class="un-steps">'+steps.map(s=>'<li class="s'+s[2]+'"><b>'+T(s[0])+'</b><small>'+esc(s[1])+'</small></li>').join('')+'</ol><div class="un-body">'+body(w)+'</div></article>'+
      '<footer class="un-foot">'+T(g.name)+' · '+T('Office of Admissions')+' · 02-880-0000</footer></div>';
  }
  function uniPage(site,w,id){
    const g=sites[site];
    return '<div class="un" style="--un:'+g.color+'"><header class="un-mast"><b>'+T(g.name)+'</b><small>'+T(g.sub)+'</small></header><nav class="un-nav">'+g.nav.map((x,i)=>'<span'+(i===1?' class="on"':'')+'>'+T(x)+'</span>').join('')+'</nav>'+
      '<div class="un-hero"><small>'+T('School of Dance')+'</small><b>'+esc(NS.tr(w.title))+'</b></div><article class="un-art"'+h.lp('web:'+w.id)+'><div class="un-body">'+body(w)+'</div></article>'+
      '<footer class="un-foot">'+T(g.name)+' · '+T('Admissions office')+'</footer></div>';
  }
  /* ---------------- small businesses ---------------- */
  function shopPage(site,w,id){
    const g=sites[site];
    return '<div class="sh sh-'+site+'"><header class="sh-mast"><b>'+esc(g.name)+'</b><small>'+esc(g.ko)+' · '+T(g.tag)+'</small></header><nav class="sh-nav">'+g.nav.map((x,i)=>'<span'+((site==='restaurant'&&i===1)||(site==='florist'&&i===1)?' class="on"':'')+'>'+T(x)+'</span>').join('')+'</nav>'+
      '<div class="sh-hours">'+NS.ic.clock+'<span>'+T(g.hours)+'</span></div><div class="sh-acts" aria-hidden="true"><span>'+NS.ic.phone+T('Call')+'</span><span>'+NS.ic.pin+T('Directions')+'</span><span>'+NS.ic.link+esc(g.insta)+'</span></div>'+
      '<article class="sh-art"'+h.lp('web:'+w.id)+'><h1>'+esc(NS.tr(w.title))+'</h1>'+body(w)+'</article><footer class="sh-foot">'+esc(g.name)+' · '+T(g.addr)+'</footer></div>';
  }
  /* ---------------- anonymous board ---------------- */
  function boardPage(site,w,id){
    const g=sites[site],lines=NS.tr(w.body||'').split('\n').filter(l=>l.trim());
    let lastDate='';
    const posts=lines.map(l=>{
      // The date label can be localized, while the ID and heading separators stay the same.
      const m=l.match(/^\*\*#(\d+)(?:\s*·\s*([^*]+?))?\*\*\s*[—-]\s*(.*)$/);
      if(!m)return '';
      if(m[2])lastDate=m[2].trim();
      return '<div class="bb-post"><div class="bb-h"><b>#'+esc(m[1])+'</b><small>'+esc((m[2]||lastDate).replace(/-/g,'.'))+'</small></div><p>'+esc(m[3])+'</p><div class="bb-f"><span>'+NS.ic.heart+'</span><span>'+NS.ic.comment+'</span></div></div>';
    }).join('');
    return '<div class="bb"><header class="bb-mast"><span class="bb-logo" aria-hidden="true">竹</span><span><b>'+T(g.name)+'</b><small>'+esc(g.ko)+' · '+T('Anonymous. Moderated. Posts go up within a day.')+'</small></span></header>'+
      '<div class="bb-cta"><span>'+T('Submit anonymously')+'</span></div><article class="bb-list"'+h.lp('web:'+w.id)+'>'+posts+'</article>'+
      '<footer class="bb-foot">'+T('This page is not run by Hanseong Academy. Posts are anonymous and checked before they go up.')+'</footer></div>';
  }

  function hub(site,section,id){
    const g=sites[site];if(!g)return h.empty('Page unavailable');
    if(g.kind==='news')return '<section class="ws ws-news">'+courierTop(site,section,id)+'<main class="nw-main">'+courierHub(site,section,id)+'</main>'+courierFoot()+'</section>';
    if(g.kind==='school')return '<section class="ws ws-school">'+schoolTop(site,section,id)+'<main class="hs-main">'+schoolHub(site,section,id)+'</main>'+schoolFoot()+'</section>';
    const first=Object.values(g.sections).flat().map(k=>NS.rec('web',k)).find(w=>w&&allowed(w,id));
    return first?renderArticle(first,id,''):h.empty('Page unavailable');
  }
  function renderArticle(w,id,pressHtml){
    const where=profile(w.id);if(!where)return null;
    const {site}=where,g=sites[site];
    if(w.id===g.home)return hub(site,'',id);
    if(g.kind==='news')return '<section class="ws ws-news">'+courierTop(site,where.section,id)+'<main class="nw-main">'+courierArticle(w,id,pressHtml)+'</main>'+courierFoot()+'</section>';
    if(g.kind==='school')return '<section class="ws ws-school">'+schoolTop(site,where.section,id)+'<main class="hs-main">'+schoolArticle(w,id)+'</main>'+schoolFoot()+'</section>';
    const page=g.kind==='gov'?govPage(site,w,id):g.kind==='portal'?portalPage(site,w,id):g.kind==='uni'?uniPage(site,w,id):g.kind==='board'?boardPage(site,w,id):shopPage(site,w,id);
    return '<section class="ws ws-'+g.kind+'">'+page+'</section>';
  }
  ui.actions.siteNav=function(el){
    const r={v:'site',site:el.dataset.site,section:el.dataset.section||''};
    if(NS.D().app==='safari')ui.push(r);else ui.go({dev:NS.mainDev(),app:'safari',r});
  };
  ui.actions.siteArticle=function(el){
    const w=NS.rec('web',el.dataset.id), id=NS.D().app==='safari'?NS.S.active:NS.mainDev();
    if(!w||!allowed(w,id))return;
    if(NS.D().app==='safari')NS.openBrowserPage(w.id,id);
    else ui.go({dev:id,app:'safari',r:{v:'page',id:w.id}});
  };
  NS.sites={hub,article:renderArticle,base:site=>sites[site]?.url||''};
})(window.NS);
