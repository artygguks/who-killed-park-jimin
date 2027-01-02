'use strict';
// Build and audit the same entries. An array index is used only when there is
// no stable child ID (e.g. Instagram comments, checked against author + time).
const fs=require('node:fs'), path=require('node:path');
const decisions=require('./french-review.json');
// Native-language corrections for French shown from an older legacy value (meta.frenchEdits or an
// inline record `fr`). Each applies only while that exact legacy value is unchanged, so an author's
// later Writer edit always wins.
const native=fs.existsSync(path.join(__dirname,'native-review.json'))?require('./native-review.json'):{};
const sources={audio:'audio',calendar:'cal',conversations:'convs',documents:'docs',
  document:'docs',instagram:'posts',twitter:'posts',mails:'mails',mail:'mails',
  notes:'notes',reddit:'rposts',social:'posts',web:'web'};
function* fields(dir) {
  for(const file of fs.readdirSync(path.join(__dirname,dir)).sort()){
    if(!file.endsWith('.json'))continue;
    const data=JSON.parse(fs.readFileSync(path.join(__dirname,dir,file),'utf8'));
    if(dir==='narrative'){
      for(const [table,records] of Object.entries(data))for(const [id,rec] of Object.entries(records))
        for(const [p,row] of Object.entries(rec))yield [table,id,p,row];
      continue;
    }
    const table=file==='social-profiles.json'?'profiles':sources[file.split(/[-.]/)[0]];
    if(!table)throw Error('Unknown localization file '+file);
    for(const [id,rec] of Object.entries(data))for(const [key,row] of Object.entries(rec)){
      if(table==='rposts'&&key==='comments'){
        for(const [cid,line] of Object.entries(row))yield [table,id,'comments/@'+cid+'/body',line];
      }else yield [table,id,table==='convs'?'msgs/@'+key+'/x':key,row];
    }
  }
}
function resolve(obj,part){return part.startsWith('@')?obj?.find(x=>x.id===part.slice(1)):obj?.[part];}
function compile(story,strict=false){
  const entries={}, counts={}, errors=[], overrides=[], seen=new Set(), stale=[];
  for(const dir of ['review','narrative'])for(const [table,id,p,r] of fields(dir)){
    const k=table+'/'+id+'/'+p,parts=p.split('/'),field=parts.pop();
    const obj=parts.reduce(resolve,story[table]?.[id]);
    // Author and time identify a comment that has only a position. A record with its own id is already
    // identified, so moving its date or owner in the Writer keeps its translations.
    const moved=parts.some(x=>/^\d+$/.test(x))&&(('by' in r&&obj?.by!==r.by)||('t' in r&&obj?.t!==r.t));
    if(seen.has(k))errors.push('duplicate '+k);
    seen.add(k);
    if(![r.source,r.fr,r.es].every(v=>typeof v==='string'&&v.trim()))errors.push('empty '+k);
    if(!obj||obj[field]!==r.source||moved){
      stale.push(k);
      // A newer English field keeps the previous text in the Writer review list.
      // Deleted children or changed social identities cannot inherit an old edit.
      if(typeof obj?.[field]==='string' && !moved)
        entries[k]=[r.source,r.fr,r.es];
      continue;
    }
    const parent=parts.slice(0,-1).reduce(resolve,story[table][id]);
    const author=obj.fr?.[field]??parent?.fr?.[parts.at(-1)]?.[field]??story.meta.main.frenchEdits?.[r.source];
    if(author&&author!==r.fr)overrides.push(k);
    counts[table]=(counts[table]||0)+1;
    const entry=entries[k]=[r.source,r.fr,r.es];
    // Optional correction for one reviewed legacy value. A subsequent Writer
    // change invalidates this pair and always takes priority at runtime.
    const msg=table==='convs' && /^msgs\/@([^/]+)\/x$/.exec(p);
    const decision=msg&&decisions[id+'/'+msg[1]];
    if(decision?.display && decision.author===author && decision.proposal===r.fr)
      entry.push([author,decision.display]);
    else if(native[k] && native[k].legacy===author && native[k].display===r.fr)
      entry.push([author,native[k].display]);
  }
  if(strict&&stale.length)errors.push('stale or missing '+stale.join(', '));
  if(errors.length)throw Error(errors.join('\n'));
  return {entries,counts,overrides,stale};
}
module.exports={compile,fields};
if(require.main===module){
  const story=Object.fromEntries(Object.keys(require('../content/lib').story).map(t=>[t,require('../content/'+t+'.json')]));
  const {entries,counts,overrides,stale}=compile(story,true);
  console.log({counts,fields:Object.keys(entries).length,protectedFrench:overrides.length,protectedMessages:overrides.filter(k=>k.startsWith('convs/')).length,stale});
}
