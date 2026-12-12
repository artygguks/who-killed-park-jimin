/* Presentation only. Never translate a record, evidence key, password or saved log in place. */
'use strict';
(function(NS){
  const pack=window.NS_LANGUAGE_PACK;
  if(!pack)return;
  const labels={en:'English',fr:'Français',es:'Español'};
  const index={fr:1,es:2};
  let references=new WeakMap(), fields=new Map(), dictionaries={};
  function locate(key,story=NS.ST){
    const [table,id,...path]=key.split('/'),field=path.pop();
    if([table,id,...path,field].some(p=>!p||['__proto__','constructor','prototype'].includes(p)))return {};
    const record=story?.[table]?.[id];
    let row=record,owner;
    for(const part of path){
      owner=row;
      row=part.startsWith('@')?row?.find?.(r=>r?.id===part.slice(1)):row?.[part];
    }
    return {table,id,field,row,record,path,source:row?.[field],inline:row?.fr?.[field]??owner?.fr?.[path.at(-1)]?.[field]};
  }
  function refresh(){
    references=new WeakMap();fields=new Map();
    dictionaries={fr:Object.create(null),es:Object.create(null)};
    const seen={fr:new Map(),es:new Map()};
    for(const key of new Set([...Object.keys(pack.entries),...Object.keys(NS.M?.localizedEdits||{})])){
      const {field,row,source,inline}=locate(key);
      if(typeof source!=='string'||!source.trim())continue;
      const bundled=pack.entries[key], edits=NS.M?.localizedEdits?.[key];
      const result={key,en:source,stale:[]};
      for(const lang of ['fr','es']){
        const edit=edits?.[lang];
        const legacyValue=NS.M.frenchEdits?.[source], reviewed=bundled?.[3];
        const author=reviewed && reviewed[0]===legacyValue ? reviewed[1] : legacyValue;
        const legacy=lang==='fr'?(inline??author):undefined;
        const stale=edit?edit.source!==source:bundled?bundled[0]!==source:legacy==null;
        if(stale)result.stale.push(lang);
        const text=edit?.value??legacy??bundled?.[index[lang]];
        result[lang]=text??'';
        // A changed source stays visible until its translation is reviewed.
        // Old wording remains in the editor and cannot leak to a different record.
        if(!text||stale)continue;
        const map=seen[lang],k=source.trim();
        map.set(k,map.has(k)&&map.get(k)!==text?null:text);
      }
      fields.set(key,result);
      if(!references.has(row))references.set(row,new Map());
      references.get(row).set(String(field),result);
    }
    for(const lang of ['fr','es']){
      for(const [k,v] of seen[lang])if(v!==null)dictionaries[lang][k]=v;
    }
  }
  function value(entry,lang){
    return entry&&!entry.stale.includes(lang)&&entry[lang]||entry?.en;
  }
  function field(row,key){
    if(row?.localeKey && (key==='x'||key==='label'))return NS.catalog.read(row.localeKey,row[key]);
    if(Array.isArray(row?.[key]))return row[key].map((_,i)=>field(row[key],i));
    const entry=references.get(row)?.get(String(key));
    if(entry)return value(entry,NS.language());
    return NS.language()==='fr'&&row?.fr?.[key]!=null?row.fr[key]:NS.tr(row?.[key]);
  }
  NS.catalog={
    labels,locate,field,refresh,
    ui:(key,lang)=>pack.ui[lang]?.[key],
    entries:()=>fields,
    key:(row,key)=>references.get(row)?.get(String(key))?.key,
    read:(key,source,lang=NS.language())=>{
      const entry=fields.get(key);
      return entry&&entry.en===source?value(entry,lang):NS.tr(source);
    },
    dictionary:lang=>Object.assign(Object.create(null),pack.ui[lang],dictionaries[lang]),
    canonical:(q,lang,normalize)=>pack.aliases[lang]?.[normalize(q)]
  };
  NS.on('story',refresh);
})(window.NS);
