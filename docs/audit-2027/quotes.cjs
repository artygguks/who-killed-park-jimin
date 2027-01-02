'use strict';
/* Every quotation of four words or more must exist elsewhere in the story, word for word, in the same language.
   node docs/audit-2027/quotes.cjs [table,table]   lists the ones that do not. */
const fs=require('node:fs');let s=fs.readFileSync(__dirname+'/register.cjs','utf8');s=s.slice(0,s.indexOf('const print='));
const rows=new Function('require','__dirname',s+';return rows')(require,__dirname).filter(r=>!r.key.startsWith('ui/'));
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const want=(process.argv[2]||'').split(',').filter(Boolean);
// A speaker's turn can be split over several bubbles, so also search each record's text as a whole.
const whole={};for(const l of ['en','fr','es']){whole[l]=new Map();for(const r of rows){const id=r.key.split('/').slice(0,2).join('/');whole[l].set(id,(whole[l].get(id)||'')+' '+norm(r[l]));}}
const marks={en:/“([^”]+)”/g,fr:/«\s*([^»]+?)\s*»/g,es:/«([^»]+)»/g};
for(const r of rows){const [t,id]=r.key.split('/');if(want.length&&!want.includes(t))continue;
  const counts={};for(const l of ['en','fr','es'])for(const m of r[l].matchAll(marks[l])){const q=norm(m[1]);if(q.split(' ').length<4)continue;
    const hit=[...whole[l]].some(([k,v])=>k!==t+'/'+id&&v.includes(q));(counts[l]??=[]).push([m[1],hit]);}
  const bad=Object.entries(counts).flatMap(([l,a])=>a.filter(x=>!x[1]).map(x=>l+' '+x[0]));if(bad.length)console.log(r.key+'\n  '+bad.join('\n  '));}
