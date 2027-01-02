'use strict';
/* Shared field register for the trilingual audit (author's brief, 2 Jan 2027).
   A review is tied to a fingerprint of the exact EN/FR/ES text that was read. Any later change, by the
   author or an agent, makes the field Pending again. Nothing here is loaded by the game.

   node docs/audit-2027/register.cjs summary
   node docs/audit-2027/register.cjs pending [table]
   node docs/audit-2027/register.cjs dump <table> [id,id...]     EN/FR/ES as the Reader shows them
   node docs/audit-2027/register.cjs mark <reviewer> <decisions.json> <table> [id,id...]
       decisions.json: {"<key>": {"s":"corrected|question|cross","note":"why"}}; the rest are "unchanged"
   node docs/audit-2027/register.cjs cross <reviewer> <table> [id,id...]
   node docs/audit-2027/register.cjs single [table]              fields without a recorded second reading of the current text
   node docs/audit-2027/register.cjs second <read.json>          record a second reading, tied to the fingerprint that was read
   node docs/audit-2027/register.cjs export                       writes FIELD-REGISTER.tsv */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),file=path.join(__dirname,'field-reviews.json');
const story=Object.fromEntries(Object.keys(require(root+'/content/lib').story).map(t=>[t,JSON.parse(fs.readFileSync(path.join(root,'content',t+'.json'),'utf8'))]));
const entries=require(root+'/localization/catalog.cjs').compile(story).entries;
const ui=require(root+'/localization/ui.json');
// Use the game's own resolver, so the text read here is the text shown, author edits included.
let refresh;
const NS={ST:story,M:story.meta.main,canEdit:true,tr:x=>x,language:()=>'en',on:(e,f)=>{if(e==='story')refresh=f;}};
vm.runInNewContext(fs.readFileSync(root+'/src/localization.js','utf8'),{window:{NS,NS_LANGUAGE_PACK:{entries,ui,aliases:{fr:{},es:{}}}}});
refresh();
const show=(e,l)=>e.stale.includes(l)||!e[l]?'⚠ EN: '+e.en:e[l];
const rows=[...NS.catalog.entries().values()].map(e=>({key:e.key,en:e.en,fr:show(e,'fr'),es:show(e,'es')}));
// Most French interface text still lives in the older dictionaries, so resolve it the way src/reader.js does.
const win={};vm.createContext(win);win.window=win;
for(const f of ['locale-data','edition-fr','editorial-fr-convs','editorial-fr-documents','editorial-fr-social','editorial-fr-web','editorial-fr'])vm.runInContext(fs.readFileSync(root+'/src/'+f+'.js','utf8'),win);
const fields=NS.catalog.dictionary('fr'),legacy=win.NS_LOCALES.fr,frenchUI=k=>fields[k]??story.meta.main.frenchEdits?.[k]??legacy[k];
for(const key of new Set([...Object.keys(ui.fr||{}),...Object.keys(ui.es||{})]))rows.push({key:'ui/'+key,en:key,fr:frenchUI(key)??'⚠ missing',es:ui.es?.[key]??'⚠ missing'});
const print=r=>crypto.createHash('sha1').update([r.en,r.fr,r.es].join('\0')).digest('hex').slice(0,10);
const reviews=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
const names={unchanged:'Reviewed — unchanged',corrected:'Reviewed — corrected',question:'Requires author decision',cross:'Requires cross-review'};
const state=r=>{const v=reviews[r.key];return v&&v.h===print(r)?names[v.s]:'Pending';};
const split=k=>{if(k.startsWith('ui/'))return ['ui','interface',k.slice(3)];const p=k.split('/');return [p[0],p[1],p.slice(2).join('/')];};
const pick=(table,ids)=>rows.filter(r=>{const [t,id]=split(r.key);return (!table||table==='all'||t===table)&&(!ids||ids.split(',').includes(id));});
function context(r){
  const at=NS.catalog.locate(r.key),x=at.row||{},rec=at.record||{};
  return {who:x.by||x.from||x.who||rec.by||rec.author||rec.from||rec.char||rec.owner||'',when:x.t||x.at||rec.t||rec.date||'',where:[].concat(rec.devices||rec.dev||rec.device||rec.app||[]).join('+'),stage:rec.req||rec.chapter||rec.ch||''};
}
const save=()=>fs.writeFileSync(file,JSON.stringify(Object.fromEntries(Object.entries(reviews).sort(([a],[b])=>a<b?-1:1)),null,0).replace(/"\},"/g,'"},\n"')+'\n');
const [cmd,...a]=process.argv.slice(2);
if(cmd==='dump'){
  let last;
  for(const r of pick(a[0],a[1])){
    const [t,id,p]=split(r.key),c=context(r);
    if(id!==last){console.log('\n## '+t+'/'+id+(c.where?' ['+c.where+']':'')+(c.stage?' req:'+JSON.stringify(c.stage):''));last=id;}
    const same=r.fr===r.en&&r.es===r.en;
    console.log(p.replace(/^msgs\/@([^/]+)\/x$/,'$1')+(t==='convs'||/cmts|comments/.test(p)?' ('+c.who+' '+c.when+')':'')+'\n '+r.en+(same?'  [= =]':'\n F '+r.fr+'\n E '+r.es));
  }
}else if(cmd==='mark'){
  const notes=JSON.parse(fs.readFileSync(a[1],'utf8'));let n=0;
  for(const r of pick(a[2],a[3])){const d=notes[r.key]||{};reviews[r.key]={h:print(r),s:d.s||'unchanged',by:a[0],...(d.note?{note:d.note}:{})};n++;}
  save();console.log('marked',n);
}else if(cmd==='cross'){
  let n=0;for(const r of pick(a[1],a[2])){const v=reviews[r.key];if(v&&v.h===print(r)&&v.by!==a[0]){v.x=a[0];n++;}}
  save();console.log('cross-reviewed',n);
}else if(cmd==='hashes'){console.log(JSON.stringify(Object.fromEntries(rows.map(r=>[r.key,print(r)]))));
}else if(cmd==='second'){
  // {"<key>":{"h":"<fingerprint that was read>","by":"<who read which language>"}}: counts only if that exact text is still shown.
  const read=JSON.parse(fs.readFileSync(a[0],'utf8'));let n=0,moved=0;
  for(const r of rows){const d=read[r.key],v=reviews[r.key];if(!d)continue;if(d.h!==print(r)||!v||v.h!==d.h){moved++;continue;}v.x=d.by;n++;}
  save();console.log('second pass recorded',n,'changed since it was read',moved);
}else if(cmd==='single'){for(const r of pick(a[0])){const v=reviews[r.key];if(!(v&&v.h===print(r)&&v.x))console.log(r.key);}
}else if(cmd==='pending'){for(const r of pick(a[0]))if(state(r)==='Pending')console.log(r.key);
}else if(cmd==='export'){
  const q=s=>String(s??'').replace(/[\t\n]+/g,' ');
  // Where the text lives: the story record, and the row that holds its translations.
  const home={};for(const dir of ['review','narrative'])for(const f of fs.readdirSync(root+'/localization/'+dir).filter(f=>f.endsWith('.json'))){
    const d=JSON.parse(fs.readFileSync(root+'/localization/'+dir+'/'+f,'utf8'));
    if(dir==='narrative'){for(const t in d)for(const id in d[t])for(const p in d[t][id])home[t+'/'+id+'/'+p]='narrative/'+f;}
    else for(const id in d)home['*/'+id]??='review/'+f;
  }
  const second=v=>!v.x?'':v.x==='chatgpt'?'ChatGPT':v.x;
  fs.writeFileSync(path.join(__dirname,'FIELD-REGISTER.tsv'),['field id\tphone\tapplication\tspeaker\tstage\tsource\ttranslations\tfingerprint\tEN\tFR\tES\tnarrative\tfirst reading\tsecond reading\toutcome\treason\toutstanding',
    ...rows.map(r=>{const [t,id,p]=split(r.key),c=context(r),v=reviews[r.key]||{},ok=state(r)!=='Pending',two=ok&&v.x,w=two?'read twice':ok?'read once':'pending';
      return [r.key,c.where,t,c.who,typeof c.stage==='string'?c.stage:JSON.stringify(c.stage),t==='ui'?'src/*.js':'content/'+t+'.json',t==='ui'?'localization/ui.json':'localization/'+(home[r.key]||home['*/'+id]||''),print(r),w,w,w,t==='ui'?'not applicable':w,ok?'Claude':'',ok?second(v):'',ok?(v.s==='corrected'?'corrected':v.s==='question'?'author decision':'unchanged'):'',ok?v.note:'',ok&&v.x?'':'needs a second reading'].map(q).join('\t');})].join('\n')+'\n');
}else{
  const t={};for(const r of rows){const g=split(r.key)[0],s=state(r);t[g]??={fields:0};t[g].fields++;t[g][s]=(t[g][s]||0)+1;if(reviews[r.key]?.x&&s!=='Pending')t[g].crossed=(t[g].crossed||0)+1;}
  console.table(t);console.log('total',rows.length,'pending',rows.filter(r=>state(r)==='Pending').length);
}
