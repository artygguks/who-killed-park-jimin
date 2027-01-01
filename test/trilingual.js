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
const story=JSON.parse(fs.readFileSync(path.join(root,'test/story.plain.json')));
const snapshot=JSON.stringify(story);
const {compile}=require('../localization/catalog.cjs');
const {entries,counts,overrides}=compile(story,true);
const aliases=require('../localization/aliases.json'),ui=require('../localization/ui.json');
ctx.NS_LANGUAGE_PACK={entries,aliases,ui};
for(const file of ['util','core','locale-data','edition-fr','editorial-fr-convs','editorial-fr-social','editorial-fr-documents','editorial-fr-web','editorial-fr','localization','reader']){
  vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),ctx,{filename:file+'.js'});
}
const N=ctx.NS;
N.BASE=story; N.mergeStory(); N.S=N.freshState();
// Taehyung's roll follows his Instagram uploads at runtime (syncTaeRoll), so its old captions and
// descriptions no longer apply. Every other row must be present and current.
const live=Object.keys(entries).filter(k=>N.catalog.locate(k).source===entries[k][0]);
const synced=new Set(['p_t_film1','p_t_film2','p_t_film3','p_real_film','p_real_stream'].map(id=>'photos/'+id));
for(const k of Object.keys(entries))if(!live.includes(k))assert.ok(synced.has(k.split('/').slice(0,2).join('/')),k+' is not current');
assert.equal(Object.keys(story.interviews).length,7);
for(const lang of ['en','fr','es']){
  N.setLanguage(lang);
  assert.equal(N.language(),lang);
  const variants=new Map();
  for(const [key,[source,fr,es,review]] of Object.entries(entries)){
    const {row,field,inline}=N.catalog.locate(key);
    if(!live.includes(key))continue;
    const legacy=inline??N.M.frenchEdits?.[source];
    const edit=N.M.localizedEdits?.[key]?.[lang]; // a current Writer edit always wins
    const expected=edit?edit.value:lang==='fr'?((review&&review[0]===legacy?review[1]:legacy)??fr):lang==='es'?es:source;
    assert.equal(N.catalog.entries().get(key).stale.length,0,key);
    assert.ok(expected.trim(),key);
    assert.doesNotMatch(expected,/\uFFFD|\[object Object\]|\b(?:Kim|Kang) Sehyun\b/i,key);
    assert.equal(N.field(row,field),expected,key);
    assert.equal(N.catalog.read(key,source),expected,key);
    if(!variants.has(source))variants.set(source,new Set());
    variants.get(source).add(expected);
  }
  for(const [source,choices] of variants)if(choices.size>1)assert.equal(N.catalog.dictionary(lang)[source],undefined,source);
  // Identical English reaction, two deliberately distinct conversational tones.
  const dry=N.catalog.locate('convs/c_yoongi/msgs/@y_sep3/x');
  const group=N.catalog.locate('convs/c_center/msgs/@n34/x');
  assert.equal(N.field(dry.row,dry.field),lang==='fr'?'mdr':lang==='es'?'jaja':'lol');
  assert.equal(N.field(group.row,group.field),lang==='fr'?'mdrrr':lang==='es'?'jajaja':'lol');
  if(lang!=='en')assert.equal(N.catalog.dictionary(lang).lol,undefined);
  const album=N.catalog.locate('photos/p_mg_score/albums/0');
  assert.equal(N.field(album.row,album.field),lang==='fr'?'Récents':lang==='es'?'Recientes':'Recents');
  assert.equal(N.field(N.M,'caseNo'),lang==='fr'?'AFFAIRE 2026-HS-0211':lang==='es'?'CASO 2026-HS-0211':'CASE 2026-HS-0211');
  assert.equal(N.copy('Last loaded','Dernier chargement','Última actualización'),lang==='fr'?'Dernier chargement':lang==='es'?'Última actualización':'Last loaded');
  const location=N.catalog.locate('audio/a_int_hoseok/place');
  assert.equal(N.field(location.row,location.field),lang==='fr'?'Hanseong · Bureau administratif':lang==='es'?'Hanseong · Administración':'Hanseong · Admin office');
  const claim=N.catalog.locate('deduction/main/steps/7/items/0/x');
  if(lang==='fr'){
    assert.match(N.field(claim.row,claim.field),/cinq minutes après Choi Sehyun/);
    assert.doesNotMatch(N.field(claim.row,claim.field),/cinq minutes après la mort/);
  }
  const msg=N.catalog.locate('convs/c_yoongi/msgs/@y_img2/x');
  const timing=N.catalog.locate('timeline/tl_y_press/x');
  assert.ok(N.field(timing.row,timing.field).includes(N.field(msg.row,msg.field)),lang+' timeline quote');
  const speech=N.catalog.locate('audio/a_j_speech/lines/2/x');
  const draft=N.catalog.locate('notes/n_j_speech/body');
  if(lang==='es')assert.ok(N.field(draft.row,draft.field).includes(N.field(speech.row,speech.field)),lang+' speech draft');
  const rules=N.field(story.reddit.main,'rules');
  assert.ok(Array.isArray(rules)&&rules.length===3&&rules.every(s=>s.trim()));
  if(lang==='fr')assert.deepEqual([...rules],story.reddit.main.fr.rules);
  // Accessibility text for text-only fictional graphics must match the text actually drawn.
  const normalizeCard=s=>s.replace(/\s+/g,' ').trim();
  const graphicIds=['p6_u1','p6_u2','p6_u3','p6_u4','p6_u5','p6_u6','p6_u7','p6_u8',
    'p_unfiltered_extra_1','p_unfiltered_extra_2','p_unfiltered_extra_3','p_unfiltered_extra_4',
    'p_unfiltered_extra_5','p_unfiltered_extra_6','p6_cl1','p6_cl2','p6_lb1'];
  if(lang==='es'||lang==='fr'){
    for(const id of graphicIds){
      const graphic=N.catalog.locate('photos/'+id+'/gen/text');
      const alt=N.catalog.locate('photos/'+id+'/alt');
      assert.equal(normalizeCard(N.field(alt.row,alt.field)),normalizeCard(N.field(graphic.row,graphic.field)),lang+' '+id);
    }
  }
  if(lang==='es'){
    for(const [source,target] of Object.entries(ui.es)){
      assert.ok(source.trim()&&target.trim());
      assert.deepEqual(source.match(/\{\w+\}/g),target.match(/\{\w+\}/g),source);
    }
    assert.equal(N.tr('View all 12 comments'),'Ver los 12 comentarios');
    assert.equal(N.tr('Search saved evidence'),'Buscar pruebas guardadas');
    assert.equal(N.tr('Settings'),'Ajustes');
    assert.equal(N.tr('People appear here as the case brings them in. You can also flag anyone with +.'),'Las personas irán apareciendo aquí a medida que avances. También puedes añadirlas con el botón +.');
    assert.equal(N.canonicalQuery(' ¿CÁMARAS de seguridad? '),'CCTV');
    assert.equal(N.canonicalQuery('BÉCAS…'),'scholarship');
  }
  for(const [q,term] of Object.entries(aliases[lang]||{})){
    assert.equal(N.norm(N.canonicalQuery(q)),N.norm(term),q);
    N.searched(q);
    assert.ok(N.has('search:'+N.norm(term)),q);
  }
  for(const path of ['canon','alt']){
    const {flags}=N.solve({path});
    assert.ok(flags['ending:'+path]&&flags.epilogueDone,lang+' '+path);
  }
}
assert.ok(snapshot===JSON.stringify(story),'Language operations changed story records');
const key=overrides.find(k=>k.startsWith('convs/')&&k.includes('/msgs/'));
const {row,field,source}=N.catalog.locate(key);
const before=N.catalog.entries().get(key);
const birthday='convs/c_jimin_jaehyun/msgs/@n1/x';
const original=N.catalog.locate(birthday).source;
N.setLanguage('fr');
assert.ok(N.catalog.read(birthday,original).startsWith('BON ANNIV'));
N.DRAFT={'meta/main':{...story.meta.main,frenchEdits:{...story.meta.main.frenchEdits,[original]:'Nouvelle version'}}};
N.mergeStory();
assert.equal(N.catalog.read(birthday,original),'Nouvelle version');
const state=N.S;
state.flags.checked=true;
const edit={fr:{source,value:'Essai privé'},es:{source,value:'Prueba privada'}};
N.DRAFT={'meta/main':{...story.meta.main,localizedEdits:{[key]:edit}}}; N.mergeStory();
for(const lang of ['es','fr','en']){
  N.setLanguage(lang);
  assert.equal(N.field(row,field),lang==='en'?source:edit[lang].value);
  assert.equal(N.S.flags.checked,true);
}
assert.equal(story.meta.main.frenchEdits[source],before.fr);
const {table,id,record}=N.catalog.locate(key);
N.DRAFT[table+'/'+id]=structuredClone(record);
N.catalog.locate(key,{[table]:{[id]:N.DRAFT[table+'/'+id]}}).row[field]='Updated original';
N.mergeStory();N.setLanguage('es');
assert.equal(N.catalog.entries().get(key).stale.join(','),'fr,es');
assert.equal(N.field(N.catalog.locate(key).row,field),'Updated original');
assert.equal(N.catalog.entries().get(key).es,edit.es.value);
assert.equal(N.catalog.entries().get(key).fr,edit.fr.value);
assert.ok(snapshot===JSON.stringify(story));
console.log('PASS: '+Object.keys(entries).length+' fields in '+Object.keys(counts).length+' tables, '+Object.keys(ui.es).length+' Spanish interface entries, both endings × 3, aliases and Writer isolation.');
