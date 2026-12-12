'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir='localization/review';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const configs=[
 ['notes',['title','body','folder'],['notes-01.json','notes-02.json']],
 ['cal',['title','place','notes'],['calendar.json']],
 ['mails',['subj','body','fromName','toName'],['mails-01.json','mails-02.json','mails-03.json','mail-metadata.json']],
 ['docs',['title','body','org','folder','kind'],['documents-01.json','documents-02.json','documents-03.json','document-metadata.json']]
];
let failures=0;
function check(table,expected,rows){
 const seen=new Set(),errors=[];
 for(const [key,r] of rows){
   if(seen.has(key)||!expected.has(key)||expected.get(key)!==r.source||typeof r.fr!=='string'||!r.fr.trim()||typeof r.es!=='string'||!r.es.trim())errors.push(key);
   seen.add(key);
 }
 const missing=[...expected.keys()].filter(k=>!seen.has(k));
 console.log(JSON.stringify({table,expected:expected.size,reviewed:expected.size-missing.length,missing,errors}));
 failures+=errors.length+missing.length;
}
for(const [table,fields,files] of configs){
 const data=read('content/'+table+'.json'),expected=new Map(),rows=[];
 for(const [id,r] of Object.entries(data))for(const k of fields)if(typeof r[k]==='string'&&r[k].trim())expected.set(id+'/'+k,r[k]);
 for(const f of files)for(const [id,rec] of Object.entries(read(dir+'/'+f)))for(const [k,v] of Object.entries(rec))rows.push([id+'/'+k,v]);
 check(table,expected,rows);
}
const expected=new Map(),rows=[];
for(const [id,p] of Object.entries(read('content/rposts.json'))){
 for(const k of ['title','body'])expected.set(id+'/'+k,p[k]);
 for(const c of p.comments||[])expected.set(id+'/comments/'+c.id,c.body);
}
for(const f of ['reddit-01.json','reddit-02.json','reddit-03.json'])for(const [id,p] of Object.entries(read(dir+'/'+f))){
 for(const k of ['title','body'])rows.push([id+'/'+k,p[k]]);
 for(const [cid,c] of Object.entries(p.comments))rows.push([id+'/comments/'+cid,c]);
}
check('rposts',expected,rows);
if(failures)process.exitCode=1;
