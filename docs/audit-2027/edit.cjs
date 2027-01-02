'use strict';
/* Apply reviewed corrections to the localisation rows and, for English, to the story record as well.
   node docs/audit-2027/edit.cjs corrections.json     {"<key>":{"en":"","fr":"","es":"","note":"why"}}
   Refuses to touch a French line that comes from the author's own edits; those are listed for a decision. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),L=path.join(root,'localization');
const catalog=require(root+'/localization/catalog.cjs');
const edits=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),force=process.argv.includes('--author-approved');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const story=Object.fromEntries(Object.keys(require(root+'/content/lib').story).map(t=>[t,read(path.join(root,'content',t+'.json'))]));
const held=new Set(catalog.compile(story).overrides);
const meta=story.meta.main,own=meta.localizedEdits||{};
// Locate the raw row by identity: the catalogue yields the same objects it parsed, so re-read each file here.
const files={};
for(const dir of ['review','narrative'])for(const f of fs.readdirSync(path.join(L,dir)))if(f.endsWith('.json'))files[dir+'/'+f]={text:fs.readFileSync(path.join(L,dir,f),'utf8')};
for(const f of Object.values(files))f.data=JSON.parse(f.text);
const names={audio:'audio',calendar:'cal',conversations:'convs',documents:'docs',document:'docs',instagram:'posts',twitter:'posts',mails:'mails',mail:'mails',notes:'notes',reddit:'rposts',social:'posts',web:'web'};
function find(key){
  const [t,id,...rest]=key.split('/'),p=rest.join('/');
  for(const [name,f] of Object.entries(files)){
    const [dir,file]=name.split('/');
    if(dir==='narrative'){const r=f.data[t]?.[id]?.[p];if(r)return [f,r,name];continue;}
    const table=file==='social-profiles.json'?'profiles':names[file.split(/[-.]/)[0]];
    if(table!==t||!f.data[id])continue;
    const r=t==='convs'?f.data[id][/^msgs\/@([^/]+)\/x$/.exec(p)?.[1]]:/^comments\/@/.test(p)?f.data[id].comments?.[/^comments\/@([^/]+)\/body$/.exec(p)?.[1]]:f.data[id][p];
    if(r)return [f,r,name];
  }
}
const step=(o,part)=>part.startsWith('@')?o?.find(x=>x.id===part.slice(1)):o?.[part];
const touched=new Set(),tables=new Set(),warn=[];let n=0;
for(const [key,e] of Object.entries(edits)){
  const hit=find(key);
  if(!hit){warn.push('NO ROW '+key);continue;}
  if(e.en==null&&e.fr==null&&e.es==null)continue;
  const [f,row,name]=hit;
  if(e.fr!=null&&(held.has(key)||own[key]?.fr)&&!force){warn.push('AUTHOR FR '+key);delete e.fr;}
  if(e.es!=null&&own[key]?.es&&!force){warn.push('AUTHOR ES '+key);delete e.es;}
  if(e.en!=null){
    const [t,id,...path_]=key.split('/'),field=path_.pop(),obj=path_.reduce(step,story[t][id]);
    if(obj[field]!==row.source){warn.push('STALE '+key);continue;}
    if(meta.frenchEdits?.[row.source])warn.push('EN changed under an author French edit: '+key);
    obj[field]=e.en;row.source=e.en;tables.add(t);
  }
  if(e.fr!=null)row.fr=e.fr;
  if(e.es!=null)row.es=e.es;
  touched.add(f);n++;
}
for(const f of touched){const m=/\n( +)"/.exec(f.text),file=Object.keys(files).find(k=>files[k]===f);fs.writeFileSync(path.join(L,file),JSON.stringify(f.data,null,m?m[1].length:0)+(f.text.endsWith('\n')?'\n':''));}
for(const t of tables){const file=path.join(root,'content',t+'.json'),old=fs.readFileSync(file,'utf8'),m=/\n( +)"/.exec(old);fs.writeFileSync(file,JSON.stringify(story[t],null,m?m[1].length:0)+(old.endsWith('\n')?'\n':''));}
console.log('edited',n);for(const w of warn)console.log(w);
