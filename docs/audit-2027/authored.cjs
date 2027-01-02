'use strict';
/* Which strings did the author write herself? Only commits titled "Writer: update …" come from her Writer.
   Every string those commits introduced or changed is hers while the current value is still the same.
   "Instagram photo" is the placeholder the Writer puts on every upload, so it is not counted.
   node docs/audit-2027/authored.cjs > docs/audit-2027/authored.json */
const cp=require('node:child_process'),fs=require('node:fs');
const git=(...a)=>cp.execFileSync('git',a,{encoding:'utf8',maxBuffer:1<<30});
const list=git('log','--all','--format=%H|%ct|%s').trim().split('\n').map(l=>l.split('|')).filter(l=>/^Writer: update/.test(l[2])).sort((a,b)=>a[1]-b[1]);
const flat=(o,p,m)=>{if(typeof o==='string')m.set(p,o);else if(o&&typeof o==='object')for(const k in o)flat(o[k],p+'/'+(Array.isArray(o)&&o[k]?.id?'@'+o[k].id:k),m);return m;};
const at=(r,f)=>{try{return flat(JSON.parse(git('show',r+':'+f)),f.slice(8,-5),new Map());}catch{return new Map();}};
const own=new Map();
for(const [h,,s] of list)for(const f of git('diff','--name-only',h+'^',h,'--','content').trim().split('\n').filter(f=>f.endsWith('.json'))){
  const a=at(h+'^',f),b=at(h,f);for(const [k,v] of b)if(a.get(k)!==v&&!(k.endsWith('/alt')&&v==='Instagram photo'))own.set(k,[v,h.slice(0,7)]);
}
const now=new Map();for(const f of fs.readdirSync('content'))if(f.endsWith('.json'))flat(JSON.parse(fs.readFileSync('content/'+f,'utf8')),f.slice(0,-5),now);
const out={};for(const [k,[v,h]] of own)out[k]={by:h,current:now.get(k)===v,...(now.get(k)===v?{}:{hers:v,now:now.get(k)??null})};
console.log(JSON.stringify(out,null,1));
