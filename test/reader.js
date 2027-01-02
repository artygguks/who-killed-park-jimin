/* Run after node build.js. Checks every supported reader language against the same case. */
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const document = {body:{nodeType:0},documentElement:{}};
const ctx = {console,document,Date,Intl,JSON,Math,setTimeout:()=>0,clearTimeout:()=>{},setInterval:()=>0,clearInterval:()=>{},
  localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
  MutationObserver:class {observe() {}},atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window = ctx;
vm.createContext(ctx);
for (const file of ['util','core','locale-data','edition-fr','editorial-fr-convs','editorial-fr-social','editorial-fr-documents','editorial-fr-web','editorial-fr','reader']) {
  vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),ctx,{filename:file+'.js'});
}
const NS = ctx.NS, story = JSON.parse(fs.readFileSync(path.join(root,'test/story.plain.json')));
NS.BASE = story; NS.mergeStory(); NS.S = NS.freshState();
assert.deepEqual(Object.keys(ctx.NS_LOCALES).sort(), ['fr']);
// Story translations may be authored in the Writer and saved in meta/main.
// Match the runtime dictionary: Writer overrides take precedence over bundled strings.
const frenchStory = Object.assign(Object.create(null), ctx.NS_LOCALES.fr, story.meta.main.frenchEdits || {});
// Tutorial content is bilingual, generic and deliberately separate from story/evidence.
assert.equal(NS.guideCopy.length,11);
for(const pair of NS.guideCopy){assert.equal(pair.length,2);assert.ok(pair.every(x=>typeof x==='string'&&x.trim().length>0));assert.ok(pair.every(x=>!/(Sehyun|Seokjin|Jimin|Namjoon|\b20\d\d\b)/i.test(x)));}
// Bundled app icon images (rather than generated placeholder SVGs).
for (const app of ['spotify','reddit']) {
  const expected='media/icon-'+app+'.png';
  assert.equal(story.meta.main.appIcons[app],expected);
  const png=fs.readFileSync(path.join(root,expected));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),192);
  assert.equal(png.readUInt32BE(20),192);
}
// Full-screen photo viewer must not share the gallery's navigation stacking level.
const galleryCSS = fs.readFileSync(path.join(root,'src/style.css'),'utf8');
const layer = selector => Number(galleryCSS.match(new RegExp(selector+'\\{[^}]*?z-index:(\\d+)'))?.[1]);
assert.ok(layer('\\.pview') > layer('\\.nav') && layer('\\.pview') > layer('\\.tabbar'),'Gallery chrome overlays the photo viewer');
assert.match(galleryCSS,/\.appwin \.stack:has\(> \.pview\) > \.view\{visibility:hidden;pointer-events:none\}/,'Photo viewer must isolate the underlying view without resetting it');
const devices = Object.values(story.devices);
assert.equal(new Set(devices.map(d=>d.recentSearches.map(s=>s.q).join('|'))).size, devices.length);
assert.ok(devices.every(d=>d.apps.includes('safari') && d.apps.includes('calendar')));
const socials=['glimpse','chirp'];
for(const d of devices) {
  if(['seokjin','seokjin_work','namjoon'].includes(d.id)) {
    for(const app of socials) assert.ok(!d.apps.includes(app)&&!d.home.flat(Infinity).includes(app)&&!d.dock.includes(app));
    assert.ok(!Object.values(story.convs).some(c=>socials.includes(c.app)&&c.devices.includes(d.id)));
  }
}
assert.ok(socials.every(a=>story.devices.jimin.apps.includes(a)&&story.devices.taehyung.apps.includes(a)));
assert.ok(Object.values(story.convs).some(c=>c.app==='chirp' && c.devices.includes('taehyung')));
const IG=Object.values(story.posts).filter(p=>p.by==='pf_jimin' && !p.archived && !p.story).sort((a,b)=>b.t.localeCompare(a.t));
assert.deepEqual([IG[0].id,IG[0].t],['po_j_lib','2026-02-10T20:58']);
assert.ok(IG.filter(p=>p.t.startsWith('2026')).length>=4);
for (const p of Object.values(story.posts)) {
  assert.equal(story.profiles[p.by].app,p.app,p.id);
  for(const c of p.cmts||[])assert.equal(story.profiles[c.by].app,p.app,p.id+' reply');
}
const interviews=Object.values(story.audio).filter(a=>a.kind==='interview');
assert.equal(interviews.length,8);
for(const a of interviews) {
  assert.ok(a.lines.filter(l=>['seokjin','namjoon'].includes(l.who)&&l.x.includes('?')).length>=5,a.id);
  assert.ok(a.lines.every((l,i)=>l.s<a.dur&&(!i||a.lines[i-1].s<l.s)),a.id);
}
assert.ok(story.audio.a_int_jk.lines.find(l=>l.x.includes('I can’t tell you whose fingers')));
const fw=Object.values(story.web).filter(w=>w.archive==='work');
assert.deepEqual(fw.map(w=>w.id).sort(), ['w_author_96298816','w_author_82923366','w_author_91064941','w_author_81028566'].sort());
assert.ok(fw.every(w=>w.fandom.includes('BTS')&&w.author==='artygguk'&&w.tags.length>=4&&w.chapters.length&&w.excerpt));
assert.deepEqual(Object.values(story.web).filter(w=>w.archive==='profile').map(w=>w.url),['archiveofourown.org/users/artygguk']);
for(const id of story.web.w_courier_updates.pressEntries) {
 const p=story.posts[id];assert.ok(p,id);assert.ok(!story.profiles[p.by].private,id);
}
for(const w of Object.values(story.web).filter(w=>!w.archive)){
  // The field catalogue counts when its English is the current body.
  const row=require('../localization/catalog.cjs').compile(story).entries['web/'+w.id+'/body'];
  assert.ok(frenchStory[w.body]||(row&&row[0]===w.body&&row[1]),w.id+' French body');
}
assert.ok(story.cal.ev_sjw_off);
for(const owner of ['jimin','taehyung']) for(const app of socials) {
  assert.ok(story.devices[owner].home.some(page=>page.includes(app)),owner+' missing standalone '+app);
}
assert.ok(!story.web.w_speaking && !Object.values(story.web).some(w=>w.url?.startsWith('sound.example/')));
for(const a of Object.values(story.audio).filter(a=>a.trackType==='archive')) assert.ok(!NS.ok(a.req),'Reader can access a production reference');
assert.ok(Object.values(story.audio).every(a=>!a.src || !/^media\/live-/.test(a.src)),'A recording still uses a livestream mix');
assert.ok(Object.values(story.audio).every(a=>(a.lines||[]).length),'A recording has no transcript');
// Writer translations are keyed by record and source, not just literal text.
const writerFrench = new Set(Object.values(story.meta.main.localizedEdits || {})
  .filter(e => typeof e.fr?.source === 'string' && typeof e.fr?.value === 'string' && e.fr.value.trim())
  .map(e => e.fr.source));
const storyLines = new Set();
for (const c of Object.values(story.convs)) for (const m of c.msgs) if (m.x && m.f!=='sys') storyLines.add(m.x);
for (const p of Object.values(story.posts)) { storyLines.add(p.x); for (const c of (p.cmts||[])) storyLines.add(c.x); }
for (const a of Object.values(story.audio).filter(a=>a.trackType!=='archive')) for (const l of a.lines||[]) storyLines.add(l.x);
// Lines translated by field in the localisation catalogue count as translated too.
const storyTables=Object.fromEntries(Object.keys(require('../content/lib').story).map(t=>[t,story[t]||{}]));
for(const [en] of Object.values(require('../localization/catalog.cjs').compile(storyTables).entries))writerFrench.add(en);
for (const lang of ['en','fr']) {
  NS.setLanguage(lang);
  assert.equal(NS.language(),lang);
  assert.equal(document.documentElement.lang,lang);
  if (lang!=='en') for (const line of storyLines) {
    if (!line || !/[a-z]/i.test(line) || frenchStory[line] || writerFrench.has(line)) continue;
    // New English text from the Writer falls back to English until it is translated. Say so,
    // but do not hold back every other edit in the same save. The strict check still refuses it.
    assert.notEqual(process.env.WKPJ_STRICT_LOCALIZATION,'1',lang+' missing: '+line);
    console.log('::warning title=Translation needed::No '+lang+' text yet, English is shown: '+line.replace(/\s+/g,' '));
  }
  for (const c of Object.values(story.convs)) for (const m of c.msgs) {
    if (m.f==='sys' || !m.x) continue;
    for (const b of NS.textBubbles(m.x)) assert.ok(!b.trim().endsWith('.'),lang+' full stop: '+b);
  }
  for (const ending of ['canon','alt']) {
    const result=NS.solve({path:ending});
    assert.ok(result.flags['ending:'+ending] && result.flags.epilogueDone,lang+': '+ending);
  }
}
NS.setLanguage('fr');
// Check the actual reader uses the saved Writer overrides, not just the test dictionary.
for (const [source, translated] of Object.entries(story.meta.main.frenchEdits || {})) {
  assert.equal(NS.tr(source), translated, 'Writer French override: '+source);
}
// The source and Writer must have the same native interface strings as the release.
for(const [en,fr] of Object.entries({'Swipe up to open':'Balayez vers le haut pour ouvrir','Swipe up to unlock':'Balayez vers le haut pour déverrouiller','To:':'À :','Open Messages':'Ouvrir dans Messages','Sent':'Envoyés','Office of the Principal':'Bureau du proviseur'})){
  assert.equal(ctx.NS_LOCALES.fr[en],fr,'source localization: '+en);
}
for(const table of ['web','docs','notes','mails']) for(const r of Object.values(story[table])) {
  if(!r.body||r.archive)continue;
  assert.ok(frenchStory[r.body]||writerFrench.has(r.body),table+'/'+r.id+' complete French text');
}
assert.ok(NS.md(story.docs.d_stmt_jk.body).includes('avant d’être supprimée'));
assert.ok(NS.md(story.docs.d_stmt_hoseok.body).includes('Hoseok s’est rendu à la bibliothèque'));
assert.ok(NS.tr(story.requests.r_alibi.ask).includes('entre 21 h et 22 h'));
// A quotation is never split over two bubbles, and a title keeps its full stop.
const thoughts=s=>[...NS.splitThoughts(s)];
assert.deepEqual(thoughts('He told us Jimin “got what he deserved.” Listen to it again.'),['He told us Jimin “got what he deserved”','Listen to it again']);
assert.deepEqual(thoughts('He said: “You’ll find it. It’s the day I stopped being his friend.”'),['He said: “You’ll find it. It’s the day I stopped being his friend”']);
assert.deepEqual(thoughts('Il a dit « Vous trouverez. C’est le jour. » Écoute encore.'),['Il a dit « Vous trouverez. C’est le jour »','Écoute encore']);
assert.deepEqual(thoughts('M. Seo te verra jeudi. Sois à l’heure.'),['M. Seo te verra jeudi','Sois à l’heure']);
assert.deepEqual(thoughts('just signed in at building C. i was early'),['just signed in at building C','i was early']);
{
  const rows=Object.values(story.convs).flatMap(c=>c.msgs).map(m=>m.x);
  const live=v=>{if(Array.isArray(v))v.forEach(live);else if(v&&typeof v==='object'){if((v.me||v.msg)&&v.x)rows.push(v.x);Object.values(v).forEach(live);}};
  for(const t of ['events','requests','dialogues','deduction'])live(story[t]);
  const spoken=rows.filter(Boolean), lines=spoken.concat(spoken.map(x=>frenchStory[x]).filter(Boolean));
  const count=(s,c)=>s.split(c).length;
  for(const line of lines)for(const b of thoughts(line))
    assert.ok(count(b,'“')===count(b,'”')&&count(b,'«')===count(b,'»')&&count(b,'"')%2===1,'Split quotation: '+b);
}
assert.equal(NS.textBubbles('are you home?').join(' '),'t’es rentré ?');
assert.equal(NS.textBubbles('The true one.').join(' '),'Le vrai');
NS.setLanguage('es');assert.equal(NS.language(),'fr');
NS.setLanguage('pt-BR');assert.equal(NS.language(),'fr');
const family=story.convs.c_s_hyung, key='m:'+family.id+':'+family.msgs[0].id;
assert.equal(NS.itemInfo(key),null);
NS.flag('req:r_family',true);assert.ok(NS.itemInfo(key));
console.log('Reader checks passed in English and French, including both endings in each language.');

// Temporary external visual references stay in the private Writer, never as Reader hotlinks.
{
  const project = require('../src/reader-record');
  const ids = ["p_ta_preview_glasses","p_ta_preview_drink","p_ta_preview_rain","p_ta_preview_cafe","p_ta_preview_winter","p_ta_preview_hall","p_ta_preview_read","p_ta_preview_mirror","p_mg_candidate_court","p_feed_jk_self","p_feed_mg_night","p_feed_mg_shoes","p_feed_jk_notes","p_feed_yuna_practice","p_feed_nari_music","p_feed_dahye_robot","p_feed_sy_friends"];
  for (const id of ids) {
    const photo=story.photos[id];
    assert.ok(photo,id);
    const projected=JSON.parse(project('photos',photo));
    assert.equal(projected.id,id);
    if(/^https?:\/\//i.test(photo.src||'')) {
      assert.equal(projected.src,undefined,id);
      assert.equal(projected.pending,true,id);
      assert.ok(photo.src,id+' original remains in Writer');
    }
    const replacement={...photo,src:'media/writer-approved.jpg',pending:false};
    assert.deepEqual(JSON.parse(project('photos',replacement)),replacement,id+' author replacement must publish');
  }
  assert.deepEqual(JSON.parse(project('photos',story.photos.p_real_taehyung)),story.photos.p_real_taehyung);
}

// Claude #102: pinned titles and translated previews must remain separately translatable.
{
  const apps = fs.readFileSync(path.join(root,'src/apps.js'),'utf8');
  assert.ok(apps.includes("<span aria-hidden=\"true\">📌</span> "));
  assert.ok(apps.includes("NS.tr(n.body || '')"));
  assert.ok(NS.guideCopy.some(pair=>pair[1].includes('Copies des téléphones')));
}


// A fresh or restarted investigation must ask for a language even if the
// browser or an earlier save already remembers one. Returning readers resume.
{
  const previous=NS.S, oldGet=NS.lsGet, oldSet=NS.lsSet;
  const os={panels:[],appendChild(el){this.panels.push(el);}};
  document.querySelector=selector=>{assert.equal(selector,'#os');return os;};
  document.createElement=tag=>{
    assert.equal(tag,'section');
    return {setAttribute(){},querySelector(){return {focus(){}};},remove(){os.panels=os.panels.filter(x=>x!==this);}};
  };
  let remembered='fr', calls=0;
  NS.lsGet=key=>key==='nsfp_language'?remembered:null;
  NS.lsSet=(key,value)=>{if(key==='nsfp_language')remembered=value;return true;};
  function begin(introDone,language) {
    NS.S=NS.freshState();NS.S.introDone=introDone;
    if(language)NS.S.settings.language=language;
    calls=0;NS.readerStart(()=>calls++);
  }
  function choose(code) {
    const panel=os.panels[0];assert.ok(panel,'Language picker is visible');
    assert.match(panel.innerHTML,/Choose your language/);
    assert.match(panel.innerHTML,/Choisissez votre langue/);
    assert.match(panel.innerHTML,/data-lang="en"/);assert.match(panel.innerHTML,/data-lang="fr"/);
    panel.onclick({target:{closest:()=>({dataset:{lang:code}})}});
    assert.equal(os.panels.length,0);assert.equal(calls,1);
    assert.equal(NS.S.settings.language,code);assert.equal(NS.language(),code);
  }
  begin(false,undefined);assert.equal(calls,0);choose('en');
  begin(false,'en');assert.equal(calls,0);choose('fr');
  begin(true,'fr');assert.equal(calls,1);assert.equal(os.panels.length,0);assert.equal(NS.language(),'fr');
  remembered=null;begin(true,undefined);assert.equal(calls,0);choose('en');
  NS.S=previous;NS.lsGet=oldGet;NS.lsSet=oldSet;
  console.log('Language onboarding: first launch, remembered preference, restart and existing saves passed.');
}

// The conservative editorial pass must load in the shared runtime without overriding author edits.
NS.setLanguage('fr');
{
 const conv=ctx.NS_EDITORIAL_FR_CONVS,social=ctx.NS_EDITORIAL_FR_SOCIAL;
 assert.ok(Object.keys(conv).length>=400);
 assert.ok(Object.keys(social).length>=200);
 const sourceTexts=new Set();
 for(const c of Object.values(story.convs))for(const m of c.msgs||[])if(m.x)sourceTexts.add(m.x.trim());
 for(const p of Object.values(story.posts)){for(const k of ['x','place','hl'])if(p[k])sourceTexts.add(p[k].trim());for(const c of p.cmts||[])if(c.x)sourceTexts.add(c.x.trim());}
 for(const p of Object.values(story.profiles))for(const k of ['bio','loc'])if(p[k])sourceTexts.add(p[k].trim());
 for(const [source,fr] of Object.entries({...conv,...social})){
   // Writer edits may replace a source sentence later; unused editorial entries are inert.
   if(!sourceTexts.has(source))continue;
   if(Object.hasOwn(conv,source)&&Object.hasOwn(social,source)&&conv[source]!==social[source])continue;
   assert.equal(NS.tr(source),story.meta.main.frenchEdits?.[source]??fr,source);
 }
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.ok(html.includes('window.NS_EDITORIAL_FR_CONVS ='));
 assert.ok(html.includes('window.NS_EDITORIAL_FR_SOCIAL ='));
 NS.setLanguage('en');
 for(const source of Object.keys(conv))assert.equal(NS.tr(source),source);
 NS.setLanguage('fr');
}

// Notes, calendar, mail and police documents use the same presentation dictionary.
{
 const docs=ctx.NS_EDITORIAL_FR_DOCUMENTS;
 assert.ok(Object.keys(docs).length>=200);
 const sourceTexts=new Set();
 for(const table of ['notes','cal','mails','docs'])for(const record of Object.values(story[table]))for(const field of ['title','body','folder','place','notes','subj','fromName','toName','org','kind'])if(typeof record[field]==='string')sourceTexts.add(record[field].trim());
 NS.setLanguage('fr');
 for(const [source,fr] of Object.entries(docs)){
   if(!sourceTexts.has(source))continue;
   if(Object.hasOwn(ctx.NS_EDITORIAL_FR_CONVS,source)||Object.hasOwn(ctx.NS_EDITORIAL_FR_SOCIAL,source))continue;
   assert.equal(NS.tr(source),story.meta.main.frenchEdits?.[source]??fr,source);
 }
 assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('window.NS_EDITORIAL_FR_DOCUMENTS ='));
 NS.setLanguage('en');
 for(const source of Object.keys(docs))assert.equal(NS.tr(source),source);
 NS.setLanguage('fr');
}

// Safari and Reddit use reviewed French copy without changing source records.
{
 const web=ctx.NS_EDITORIAL_FR_WEB;
 assert.ok(Object.keys(web).length>=250);
 const sourceTexts=new Set();
 for(const r of Object.values(story.web)){
  for(const k of ['title','body','site','section','by','kicker','summary','rating','warning','category'])if(typeof r[k]==='string')sourceTexts.add(r[k].trim());
  for(const tag of r.tags||[])sourceTexts.add(tag.trim());
  for(const ch of r.chapters||[])for(const field of ch)sourceTexts.add(field.trim());
  for(const g of r.gallery||[])if(g.cap)sourceTexts.add(g.cap.trim());
 }
 for(const r of Object.values(story.rposts)){
  sourceTexts.add(r.title.trim());sourceTexts.add(r.body.trim());
  for(const c of r.comments||[])sourceTexts.add(c.body.trim());
 }
 NS.setLanguage('fr');
 for(const [source,fr] of Object.entries(web)){
  if(!sourceTexts.has(source))continue;
  if([ctx.NS_EDITORIAL_FR_CONVS,ctx.NS_EDITORIAL_FR_SOCIAL,ctx.NS_EDITORIAL_FR_DOCUMENTS].some(d=>Object.hasOwn(d,source)))continue;
  assert.equal(NS.tr(source),story.meta.main.frenchEdits?.[source]??fr,source);
 }
 assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('window.NS_EDITORIAL_FR_WEB ='));
 for(const r of Object.values(story.web).filter(r=>r.archive==='work'))assert.ok(!Object.hasOwn(web,r.body));
 NS.setLanguage('en');
 for(const source of Object.keys(web))assert.equal(NS.tr(source),source);
 NS.setLanguage('fr');
}
