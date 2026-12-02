
/* Reader preferences, localised presentation and the practice evidence item. */
'use strict';
(function(NS){
  const labels={en:'English',fr:'Français'};
  let lang='en', dictionary={}, originals=new WeakMap(), attributes=new WeakMap(), guide=null;
  const keep=s=>s==null?'':String(s), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function refreshDictionary() {
    dictionary = lang==='fr' ? Object.assign(Object.create(null),window.NS_LOCALES?.fr || {},NS.M?.frenchEdits || {}) : {};
  }
  NS.on('story',refreshDictionary);
  function literal(s){return own(dictionary,s)?dictionary[s]:s;}
  function translate(value){const s=keep(value);if(lang==='en'||!s)return s;const k=s.trim();if(!k)return s;
    if(own(dictionary,k))return s.replace(k,()=>dictionary[k]);
    if(s.includes('\n'))return s.split('\n').map(translate).join('\n');
    if(s.includes(' · '))return s.split(' · ').map(translate).join(' · ');
    if(s.includes(' — '))return s.split(' — ').map(translate).join(' — ');
    if(k.startsWith('Replying to @'))return literal('Replying to')+' '+k.slice(12);
    const comments=k.match(/^View all (\d+) comments$/);
    if(comments)return 'Voir les '+comments[1]+' commentaires';
    const ago=k.match(/^(\d+)([mh]) ago$/);
    if(ago)return new Intl.RelativeTimeFormat(lang,{style:'short'}).format(-Number(ago[1]),ago[2]==='m'?'minute':'hour');
    const numeric=k.match(/^([\d.,\s\u202f]+) (likes|views)$/);
    if(numeric)return numeric[1]+' '+literal(numeric[2]);
    const n=k.match(/^(\d[\d,.]*\s+)(.+)$/);if(n&&own(dictionary,n[2]))return n[1]+literal(n[2]);
    const tail=k.match(/^(.+?)(\s+(?:\d.*|[›🤍❤️]))$/u);if(tail&&own(dictionary,tail[1]))return literal(tail[1])+tail[2];
    return s;}
  NS.tr=translate;NS.language=()=>lang;
  const normalize=s=>keep(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  NS.canonicalQuery=function(q){if(lang==='en')return q;const n=normalize(q);const terms=NS.list('web').flatMap(w=>w.kw||[]).concat(NS.M.searchKeywords||[]);return terms.find(t=>normalize(translate(t))===n)||q;};
  // Walk only presentation nodes. Evidence IDs, date keys, form values and save data stay canonical.
  function display(node){if(node.nodeType===3){const par=node.parentElement;if(!par||par.closest('script,style,textarea,[data-verbatim],#studio,svg,option[data-native]'))return;let orig=originals.get(node);if(!orig||node.data!==orig.shown)orig={source:node.data};const next=translate(orig.source);orig.shown=next;originals.set(node,orig);if(node.data!==next)node.data=next;return;}
    if(node.nodeType!==1||node.matches('script,style,textarea,#studio,[data-verbatim]'))return;
    for(const key of ['placeholder','aria-label','title','alt']){if(!node.hasAttribute(key))continue;const map=attributes.get(node)||{};let info=map[key];const current=node.getAttribute(key);if(!info||current!==info.shown)info={source:current};info.shown=translate(info.source);map[key]=info;attributes.set(node,map);if(current!==info.shown)node.setAttribute(key,info.shown);}
    for(const child of node.childNodes)display(child);
  }
  function formatDate(t,opts){const d=NS.pd(t);return d?new Intl.DateTimeFormat(lang,{...opts,timeZone:'UTC'}).format(d):'';}
  const dateFns={longDate:{weekday:'long',month:'long',day:'numeric'},fullDate:{year:'numeric',month:'long',day:'numeric'},shortDate:{year:'2-digit',month:'2-digit',day:'2-digit'}};
  for(const [key,opts] of Object.entries(dateFns)){const en=NS[key];NS[key]=t=>lang==='en'?en(t):formatDate(t,opts);}
  const originalClock=NS.clockTxt; NS.clockTxt=t=>lang==='en'?originalClock(t):NS.hm(t,true);
  const originalTime=NS.hm; NS.hm=(t,h24)=>originalTime(t,lang==='en'?h24:true);
  const stamp=NS.chatStamp;NS.chatStamp=(t,n)=>lang==='en'?stamp(t,n):'<b>'+NS.esc(NS.dayDiff(t,n)===0?translate('Today'):NS.dayDiff(t,n)===1?translate('Yesterday'):formatDate(t,{weekday:'short',day:'numeric',month:'short'}))+'</b> '+NS.hm(t,true);
  function set(code){if(!labels[code])return;lang=code;refreshDictionary();document.documentElement.lang=code;if(NS.S){NS.S.settings.language=code;NS.save(true);}NS.lsSet('nsfp_language',code);display(document.body);if(NS.ui&&NS.ui.rerender&&NS.S&&NS.D&&NS.D().app)NS.ui.rerender();}
  NS.setLanguage=set;
  function panel(cls){const el=document.createElement('section');el.className='reader-panel '+cls;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.querySelector('#os').appendChild(el);return el;}
  function picker(done){const el=panel('language-panel');el.innerHTML='<div class="reader-inner"><h1 data-verbatim>Choose your language</h1><div class="language-list">'+Object.entries(labels).map(([k,v])=>'<button data-lang="'+k+'" lang="'+k+'" data-verbatim>'+v+'<span>›</span></button>').join('')+'</div></div>';el.querySelector('button').focus();el.onclick=e=>{const b=e.target.closest('[data-lang]');if(!b)return;el.remove();set(b.dataset.lang);done();};}
  NS.pickLanguage=picker;
  NS.readerStart=done=>{const saved=NS.S.settings.language||NS.lsGet('nsfp_language');if(!labels[saved]){picker(done);return;}set(saved);done();};
  NS.languageLabel=()=>labels[lang];
  NS.textBubbles=function(value){let text=translate(value).trim().replace(/\.{2,}/g,'…');if(!text)return [''];
    // Protect periods inside handles, URLs, times and initials. Full stops between thoughts become bubble breaks.
    const chunks=text.replace(/\b(Mr|Mrs|Ms|Dr|Det|Supt|Sr|Sra|Srta|Dra|Mme|Mlle|M)\.(?=\s)/gi,'$1').replace(/\b([A-Z])\.(?=\s+[A-Z])/g,'$1').replace(/\.(?=[”"’']?(?:\s|$))/g,'\u000b').replace(/([?!])\s+(?=[\p{L}¿¡])/gu,'$1\u000b').split(/[\u000b\n]+/).map(p=>p.trim()).filter(p=>p&&!/^[”"’']$/.test(p));return chunks.length?chunks:['…'];};
  const observer=new MutationObserver(mutations=>{if(lang==='en')return;for(const m of mutations){if(m.type==='characterData'||m.type==='attributes')display(m.target);else for(const node of m.addedNodes)display(node);}});
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});
  function finishGuide(){if(!guide)return;const done=guide.done;guide.el.remove();guide=null;NS.S.settings.tutorialSeen=true;NS.save(true);done();}
  function drawGuide(){const g=guide;if(!g)return;const el=g.el;let inner;
    if(g.step===0)inner='<div class="guide-symbol">'+NS.ic.bookmark+'</div><h1>Save your first clue</h1><p>Press and hold the practice message until its menu opens. On a computer, you can also right-click. Choose Save to Evidence.</p><button class="practice-bubble" data-lp="practice:ticket">I left your ticket under the blue mug</button><p class="guide-status" aria-live="polite">'+(g.saved?'Practice item saved':'Practice message')+'</p><button class="guide-next" '+(g.saved?'':'disabled')+' data-guide="next">Continue</button><button class="guide-link" data-guide="menu">Open evidence options</button>';
    else inner='<div class="guide-symbol">'+NS.ic.shield+'</div><h1>Follow a lead</h1><p>Open Evidence, then Leads. Read what each lead asks for and match the items you saved. Some leads need more than one piece.</p><p>The arrows at the top take you back. Open Devices in Evidence to revisit a phone. Check its Calendar agenda, Safari history and messages.</p><p>Open Stuck? in your notebook for a hint. You can replay this guide in Settings.</p><button class="guide-next" data-guide="done">'+(g.replay?'Done':'Start investigation')+'</button><button class="guide-link" data-guide="previous">Back</button>';
    el.innerHTML='<div class="reader-inner">'+inner+'</div>';display(el);el.querySelector('h1').setAttribute('tabindex','-1');el.querySelector('h1').focus();}
  NS.guideMenu=function(x,y){if(!guide)return;NS.ui.ctxMenu(x,y,[{label:'Save to Evidence',icon:NS.ic.bookmarkFill,fn:()=>{if(!guide)return;guide.saved=true;NS.ui.sound('save');drawGuide();}}]);};
  NS.showTutorial=function(done,replay){if(guide)return;const el=panel('tutorial-panel');guide={el,done,step:0,saved:false,replay};drawGuide();function menu(){const r=el.querySelector('.practice-bubble').getBoundingClientRect();NS.guideMenu(r.left+r.width/2,r.top+r.height/2);}
    el.onclick=e=>{const b=e.target.closest('[data-guide]');if(!b)return;switch(b.dataset.guide){case 'menu':menu();break;case 'next':if(guide.saved){guide.step=1;drawGuide();}break;case 'previous':guide.step=0;drawGuide();break;case 'done':finishGuide();break;}};
    el.onkeydown=e=>{if(e.target.matches('.practice-bubble')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();menu();}};};
})(window.NS);

