'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir='localization/review';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const posts=read('content/posts.json'),profiles=read('content/profiles.json');
const expected=new Map(),seen=new Set(),errors=[],counts={glimpse:{records:0,fields:0},chirp:{records:0,fields:0},profiles:{records:0,fields:0},metadata:{records:0,fields:0}};
const required=(key,source,by,t)=>{if(typeof source==='string'&&source.trim())expected.set(key,{source,by,t});};
for(const [id,p] of Object.entries(posts)){
 required('posts/'+id+'/x',p.x,p.by,p.t);
 (p.cmts||[]).forEach((c,i)=>required('posts/'+id+'/cmts/'+i+'/x',c.x,c.by,c.t));
 for(const k of ['place','hl'])required('posts/'+id+'/'+k,p[k]);
}
for(const [id,p] of Object.entries(profiles))for(const k of ['bio','loc'])required('profiles/'+id+'/'+k,p[k]);
const files=fs.readdirSync(path.join(root,dir)).filter(f=>/^(instagram-|twitter-|social-profiles\.json$|social-post-metadata\.json$)/.test(f)).sort();
for(const f of files)for(const [id,rows] of Object.entries(read(dir+'/'+f))){
 const profile=f==='social-profiles.json',metadata=f==='social-post-metadata.json';
 const type=profile?'profiles':metadata?'metadata':posts[id]?.app;
 if(!counts[type]||(!profile&&!posts[id])||(profile&&!profiles[id])){errors.push('Unknown record '+id);continue;}
 if((f.startsWith('instagram-')&&type!=='glimpse')||(f.startsWith('twitter-')&&type!=='chirp'))errors.push('Wrong platform '+id);
 counts[type].records++;
 for(const [k,r] of Object.entries(rows)){
   const key=(profile?'profiles/':'posts/')+id+'/'+k,e=expected.get(key);
   if(!e||e.source!==r.source||e.by!==r.by||e.t!==r.t||seen.has(key)||typeof r.fr!=='string'||!r.fr.trim()||typeof r.es!=='string'||!r.es.trim())errors.push('Invalid, duplicate or stale: '+key);
   seen.add(key);counts[type].fields++;
 }
}
const missing=[...expected.keys()].filter(k=>!seen.has(k));
console.log(JSON.stringify({counts,total:expected.size,reviewed:expected.size-missing.length,missing,errors},null,2));
if(errors.length||missing.length)process.exitCode=1;
