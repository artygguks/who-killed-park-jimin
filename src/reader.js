
/* Reader preferences, localised presentation and the practice evidence item. */
'use strict';
(function(NS){
  const labels=NS.catalog?.labels||{en:'English',fr:'Français'};
  let lang='en', dictionary={}, originals=new WeakMap(), attributes=new WeakMap(), guide=null;
  const keep=s=>s==null?'':String(s), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const nativeFrench = {
    'View all {n} comments':'Voir les {n} commentaires', 'Mailboxes':'Boîtes', 'All iCloud':'Tout iCloud', 'Memories':'Souvenirs',
    'METROPOLITAN POLICE · DIGITAL EVIDENCE':'POLICE MÉTROPOLITAINE · PREUVES NUMÉRIQUES',
    'LEAD: DET. KIM SEOKJIN':'ENQUÊTEUR RESPONSABLE : KIM SEOKJIN'
  };
  function refreshDictionary() {
    dictionary = lang==='en'?Object.create(null):Object.assign(Object.create(null),
      lang==='fr'?nativeFrench:null,window.NS_LOCALES?.[lang],
      lang==='fr'?NS.M?.frenchEdits:null,NS.catalog?.dictionary(lang));
  }
  NS.on('story',refreshDictionary);
  function literal(s){return own(dictionary,s)?dictionary[s]:s;}
  function translate(value){const s=keep(value);if(lang==='en'||!s)return s;const k=s.trim();if(!k)return s;
    if(own(dictionary,k))return s.replace(k,()=>dictionary[k]);
    if(s.includes('\n'))return s.split('\n').map(translate).join('\n');
    if(s.includes(' · '))return s.split(' · ').map(translate).join(' · ');
    if(s.includes(' — '))return s.split(' — ').map(translate).join(' — ');
    if(NS.catalog){
      const added=k.match(/^(.+) has been added to the case\.$/);
      if(added)return literal(added[1])+' '+literal('has been added to the case.');
      const count=k.match(/^(\d+) (items?|devices?|members?|comments?|messages?|notifications?|more notifications?|leads?|photos?|recordings?|contacts?|unread messages?|results?|open|pinned)$/);
      const agree=lang==='fr'&&k.match(/^(\d+) (open|found)$/);
      if(agree)return agree[1]+' '+({open:'ouverte',found:'résultat'})[agree[2]]+(Number(agree[1])>1?'s':'');
      if(count&&lang==='es')return count[1]+' '+(count[2]==='open'&&count[1]==='1'?'abierta':literal(count[2]));
    }
    if(k.startsWith('Replying to @'))return literal('Replying to')+' '+k.slice(12);
    const comments=k.match(/^View all (\d+) comments$/);
    if(comments)return literal('View all {n} comments').replace('{n}',comments[1]);
    const ago=k.match(/^(\d+)([mh]) ago$/);
    if(ago)return new Intl.RelativeTimeFormat(lang,{style:'short'}).format(-Number(ago[1]),ago[2]==='m'?'minute':'hour');
    const numeric=k.match(/^([\d.,\s\u202f]+) (likes|views)$/);
    if(numeric)return numeric[1]+' '+literal(numeric[2]);
    const n=k.match(/^(\d[\d,.]*\s+)(.+)$/);if(n&&own(dictionary,n[2]))return n[1]+literal(n[2]);
    const tail=k.match(/^(.+?)(\s+(?:\d.*|[›🤍❤️]))$/u);if(tail&&own(dictionary,tail[1]))return literal(tail[1])+tail[2];
    return s;}
  NS.tr=translate;NS.language=()=>lang;
  NS.copy=(en,fr,es)=>({en,fr,es})[lang]??NS.catalog?.ui(en,lang)??translate(en);
  NS.field=(row,key)=>NS.catalog?NS.catalog.field(row,key):translate(row?.[key]);
  const normalize=s=>keep(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  NS.canonicalQuery=function(q){if(lang==='en')return q;const n=normalize(q);const terms=NS.list('web').flatMap(w=>w.kw||[]).concat(NS.M.searchKeywords||[]);const alias=NS.catalog?.canonical(q,lang,normalize);
    return terms.find(t=>alias&&normalize(t)===normalize(alias))||terms.find(t=>normalize(translate(t))===n)||q;};
  // Walk only presentation nodes. Evidence IDs, date keys, form values and save data stay canonical.
  function display(node){if(node.nodeType===3){const par=node.parentElement;if(!par||par.closest('script,style,textarea,[data-verbatim],#studio,#wi-bar,#wi-dialog,svg,option[data-native]'))return;let orig=originals.get(node);if(!orig||node.data!==orig.shown)orig={source:node.data};const next=translate(orig.source);orig.shown=next;originals.set(node,orig);if(node.data!==next)node.data=next;return;}
    if(node.nodeType!==1||node.matches('script,style,textarea,#studio,#wi-bar,#wi-dialog,[data-verbatim]'))return;
    for(const key of ['placeholder','aria-label','title','alt']){if(!node.hasAttribute(key))continue;const map=attributes.get(node)||{};let info=map[key];const current=node.getAttribute(key);if(!info||current!==info.shown)info={source:current};info.shown=translate(info.source);map[key]=info;attributes.set(node,map);if(current!==info.shown)node.setAttribute(key,info.shown);}
    for(const child of node.childNodes)display(child);
  }
  function formatDate(t,opts){const d=NS.pd(t);return d?new Intl.DateTimeFormat(lang,{...opts,timeZone:'UTC'}).format(d):'';}
  const dateFns={longDate:{weekday:'long',month:'long',day:'numeric'},fullDate:{year:'numeric',month:'long',day:'numeric'},shortDate:{year:'2-digit',month:'2-digit',day:'2-digit'}};
  for(const [key,opts] of Object.entries(dateFns)){const en=NS[key];NS[key]=t=>lang==='en'?en(t):formatDate(t,opts);}
  const originalClock=NS.clockTxt; NS.clockTxt=t=>lang==='en'?originalClock(t):NS.hm(t,true);
  const originalTime=NS.hm; NS.hm=(t,h24)=>originalTime(t,lang==='en'?h24:true);
  const stamp=NS.chatStamp;NS.chatStamp=(t,n)=>lang==='en'?stamp(t,n):'<b>'+NS.esc(NS.dayDiff(t,n)===0?translate('Today'):NS.dayDiff(t,n)===1?translate('Yesterday'):formatDate(t,{weekday:'short',day:'numeric',month:'short'}))+'</b> '+NS.hm(t,true);
  function set(code){if(!Object.hasOwn(labels,code))return;lang=code;refreshDictionary();document.documentElement.lang=code;if(NS.S){NS.S.settings.language=code;NS.save(true);}NS.lsSet('nsfp_language',code);display(document.body);if(NS.ui&&NS.ui.rerender&&NS.S&&NS.D&&NS.D().app)NS.ui.rerender();}
  NS.setLanguage=set;
  function panel(cls){const el=document.createElement('section');el.className='reader-panel '+cls;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.querySelector('#os').appendChild(el);return el;}
  NS.on('saveConflict', () => {
    const el = panel('save-conflict-panel');
    el.setAttribute('aria-labelledby', 'save-conflict-title');
    el.innerHTML = '<div class="reader-inner" data-verbatim><h1 id="save-conflict-title"></h1><p></p>' +
      '<button class="guide-next" data-save-reload></button><button class="guide-link" data-save-stay></button></div>';
    el.querySelector('h1').textContent = NS.copy('Another tab saved this investigation','La sauvegarde a changé dans un autre onglet');
    el.querySelector('p').textContent = NS.copy('Changes in this tab are no longer being saved. Reload the latest save, or keep this tab open to export your copy in Settings.','Les changements dans cet onglet ne sont plus enregistrés. Recharge la dernière sauvegarde, ou garde cet onglet ouvert pour exporter ta copie dans Réglages.');
    const reload = el.querySelector('[data-save-reload]'), stay = el.querySelector('[data-save-stay]');
    reload.textContent = NS.copy('Reload latest save','Charger la dernière sauvegarde');
    stay.textContent = NS.copy('Keep this tab open','Garder cet onglet ouvert');
    reload.onclick = () => location.reload();
    stay.onclick = () => el.remove();
    reload.focus();
  });
  function picker(done){const el=panel('language-panel');el.innerHTML='<div class="reader-inner"><h1 data-verbatim>Choose your language</h1><p data-verbatim lang="fr">Choisissez votre langue</p>'+(labels.es?'<p data-verbatim lang="es">Elige tu idioma</p>':'')+'<div class="language-list">'+Object.entries(labels).map(([k,v])=>'<button data-lang="'+k+'" lang="'+k+'" data-verbatim>'+v+'<span>›</span></button>').join('')+'</div></div>';el.querySelector('button').focus();el.onclick=e=>{const b=e.target.closest('[data-lang]');if(!b)return;el.remove();set(b.dataset.lang);done();};}
  NS.pickLanguage=picker;
  NS.readerStart=done=>{const saved=NS.S.settings.language||NS.lsGet('nsfp_language');if(!NS.S.introDone||!Object.hasOwn(labels,saved)){picker(done);return;}set(saved);done();};
  NS.languageLabel=()=>labels[lang];
  /* One thought per bubble, without its final full stop. A quotation is never cut in two: its marks stay
     together, and a sentence that ends with the quotation ends after the closing mark. */
  const abbreviation=/(?:^|[\s«“"(¿¡])(?:Mr|Mrs|Ms|Dr|Det|Supt|Sr|Sra|Srta|Dra|Mme|Mlle|M)$/;
  NS.splitThoughts=function(text){
    const parts=[];let part='',depth=0;
    const push=()=>{let p=part.trim().replace(/\.$/,'').replace(/\.(\s?[”"»])$/,'$1');if(p)parts.push(p);part='';};
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='\n'&&!depth){push();continue;}
      if(c==='"')depth=depth?0:1;else if(c==='“'||c==='«')depth++;else if((c==='”'||c==='»')&&depth)depth--;
      part+=c;
      if(depth)continue;
      const quoted=/[”"»]/.test(c),end=quoted?(part.match(/([.?!…])\s?[”"»]$/)||[])[1]:c,rest=text.slice(i+1);
      if(!/[.?!]/.test(end||'')||!/^\s/.test(rest))continue;
      if(end==='.'&&!quoted){if(!abbreviation.test(part.slice(0,-1))&&!(/[ap]\. ?m\.$/.test(part)&&/^\s+\p{Ll}/u.test(rest)))push();}
      else if(/^\s+[\p{Lu}¿¡«“"]/u.test(rest)||!quoted&&/^\s+\p{L}/u.test(rest))push();
    }
    push();return parts;
  };
  NS.textBubbles=function(value,row){
    const text=(row&&NS.catalog?NS.field(row,'x'):translate(value)).trim().replace(/\.{2,}/g,'…');
    if(!text)return [''];
    const parts=NS.splitThoughts(text);return parts.length?parts:['…'];
  };
  const observer=new MutationObserver(mutations=>{if(lang==='en')return;for(const m of mutations){if(m.type==='characterData'||m.type==='attributes')display(m.target);else for(const node of m.addedNodes)display(node);}});
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});
  function finishGuide(){if(!guide)return;const done=guide.done;guide.el.remove();guide=null;NS.S.settings.tutorialSeen=true;NS.save(true);done();}
  // Keep the guide's UI copy separate from the story dictionary; it never becomes evidence.
  const guideCopy = [["Navigate the phones","Naviguer entre les téléphones"],["Use the back arrow to return to the previous screen. Tap or swipe up from the home indicator to leave an app.","Utilise la flèche de retour pour revenir à l’écran précédent. Touche l’indicateur d’accueil ou balaie-le vers le haut pour quitter une app."],["In Evidence, open Forensic images to switch between phones already added to the case. You can revisit them whenever you need to.","Dans Preuves, ouvre Copies des téléphones pour passer d’un téléphone versé au dossier à un autre. Tu peux y revenir à tout moment."],["Review the records","Examiner les éléments du dossier"],["Read messages, look at photos and open documents. Save useful items with the bookmark or the long-press menu. Open Saved in Evidence to find them again.","Lis les messages, regarde les photos et ouvre les documents. Enregistre les éléments utiles avec le signet ou le menu d’appui long. Retrouve-les dans les éléments enregistrés de Preuves."],["Recordings use timed subtitles. Review them fully before relying on their summaries. You can pause, resume or consult the available transcript.","Les enregistrements affichent des sous-titres synchronisés. Consulte-les jusqu’au bout avant de te fier à leur résumé. Tu peux mettre en pause, reprendre ou consulter la transcription disponible."],["Follow the investigation","Suivre l’enquête"],["When a live conversation offers replies, choose the one you want to send and let the conversation unfold. Some leads ask you to attach several saved items.","Lorsqu’une conversation en direct propose des réponses, choisis celle que tu veux envoyer et laisse l’échange se dérouler. Certaines pistes demandent de joindre plusieurs éléments enregistrés."],["Read the current leads and check your saved evidence. If you need help, open Stuck? Get a nudge in Evidence. Ask for a bigger nudge only if you need it.","Lis les pistes ouvertes et consulte les éléments enregistrés. Si tu bloques, demande un indice dans Preuves. Demande un indice plus précis seulement si nécessaire."],["Recovered devices may be locked or contain only a partial backup. Look at information you already have instead of guessing endlessly.","Certains appareils récupérés sont verrouillés ou ne contiennent qu’une sauvegarde partielle. Appuie-toi sur les informations dont tu disposes plutôt que de multiplier les essais au hasard."],["More about navigating and reviewing evidence","En savoir plus sur la navigation et l’examen des preuves"]];
  NS.guideCopy=guideCopy;
  function guideText(i){return NS.esc(NS.copy(...guideCopy[i]));}
  function guideDetail(){
    return '<details class="guide-details"><summary data-verbatim>'+guideText(10)+'</summary><div data-verbatim>'+
      '<h2>'+guideText(0)+'</h2><p>'+guideText(1)+'</p><p>'+guideText(2)+'</p>'+
      '<h2>'+guideText(3)+'</h2><p>'+guideText(4)+'</p><p>'+guideText(5)+'</p>'+
      '<h2>'+guideText(6)+'</h2><p>'+guideText(7)+'</p><p>'+guideText(8)+'</p><p>'+guideText(9)+'</p></div></details>';
  }
  function drawGuide(){const g=guide;if(!g)return;const el=g.el;let inner;
    if(g.step===0)inner='<div class="guide-symbol">'+NS.ic.bookmark+'</div><h1>Save your first clue</h1><p>Press and hold the practice message until its menu opens. On a computer, you can also right-click. Choose Save to Evidence.</p><button class="practice-bubble" data-lp="practice:ticket">I left your ticket under the blue mug</button><p class="guide-status" aria-live="polite">'+(g.saved?'Practice item saved':'Practice message')+'</p><button class="guide-next" '+(g.saved?'':'disabled')+' data-guide="next">Continue</button><button class="guide-link" data-guide="menu">Open evidence options</button>';
    else if(g.step===1) inner='<div class="guide-symbol">'+NS.ic.shield+'</div><h1>Follow a lead</h1><p>Open Evidence, then Leads. Read what each lead asks for and match the items you saved. Some leads need more than one piece.</p><p>The arrows at the top take you back. Open Devices in Evidence to revisit a phone. Check its Calendar agenda, Safari history and messages.</p><p>Open Stuck? in your notebook for a hint. You can replay this guide in Settings.</p>'+guideDetail()+'<button class="guide-next" data-guide="nextEvidence">'+NS.esc(NS.copy('Continue','Continuer'))+'</button><button class="guide-link" data-guide="previous">Back</button>';
    else inner='<div class="guide-symbol">'+NS.ic.shield+'</div><div data-verbatim><h1>'+NS.esc(NS.copy('Understand your evidence','Comprendre les preuves'))+'</h1><p style="color:#269a53">● '+NS.esc(NS.copy('Green: ready to submit for an open lead.','Vert : prête à envoyer pour une piste ouverte.'))+'</p><p style="color:#c47d12">● '+NS.esc(NS.copy('Orange: keep it for later. It becomes green when relevant.','Orange : garde-la pour plus tard. Elle deviendra verte au bon moment.'))+'</p><p style="color:#d34b50">● '+NS.esc(NS.copy('Red: not relevant to submissions.','Rouge : non pertinente pour les envois.'))+'</p><p>'+NS.esc(NS.copy('After a successful submission, find evidence in Used. Items still needed remain in Collected.','Après un envoi accepté, retrouve les preuves dans Utilisées. Une preuve encore nécessaire reste dans Collectées.'))+'</p></div><button class="guide-next" data-guide="done" data-verbatim>'+NS.esc(g.replay?NS.copy('Done','Terminer'):NS.copy('Start investigation','Commencer l’enquête'))+'</button><button class="guide-link" data-guide="previous">Back</button>';
    inner+='<button class="guide-link" data-guide="done" data-verbatim>'+NS.esc(NS.copy('Skip tutorial','Passer le tutoriel'))+'</button>';
    el.innerHTML='<div class="reader-inner">'+inner+'</div>';display(el);el.querySelector('h1').setAttribute('tabindex','-1');el.querySelector('h1').focus();}
  NS.guideMenu=function(x,y){if(!guide)return;NS.ui.ctxMenu(x,y,[{label:'Save to Evidence',icon:NS.ic.bookmarkFill,fn:()=>{if(!guide)return;guide.saved=true;NS.ui.sound('save');drawGuide();}}]);};
  NS.showTutorial=function(done,replay){if(guide)return;const el=panel('tutorial-panel');guide={el,done,step:0,saved:false,replay};drawGuide();function menu(){const r=el.querySelector('.practice-bubble').getBoundingClientRect();NS.guideMenu(r.left+r.width/2,r.top+r.height/2);}
    el.onclick=e=>{const b=e.target.closest('[data-guide]');if(!b)return;switch(b.dataset.guide){case 'menu':menu();break;case 'next':if(guide.saved){guide.step=1;drawGuide();}break;case 'nextEvidence':guide.step=2;drawGuide();break;case 'previous':guide.step=Math.max(0,guide.step-1);drawGuide();break;case 'done':finishGuide();break;}};
    el.onkeydown=e=>{if(e.target.matches('.practice-bubble')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();menu();}};};
})(window.NS);

