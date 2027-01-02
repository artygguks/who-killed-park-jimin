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
  // The Writer can add records after the catalog has been built. Derive a
  // text-only schema from the bundled keys, with ID-based message and Reddit
  // children. Never index arbitrary strings such as passcodes or unlock rules.
  function writerKeys(keys){
    const paths=new Map();
    for(const key of Object.keys(pack.entries)){
      const [table,id,...path]=key.split('/');
      if(['contacts/phone','contacts/birthday','calls/number'].includes(table+'/'+path[0]))continue;
      if(!paths.has(table))paths.set(table,new Set());
      paths.get(table).add(path.map(p=>p.startsWith('@')?'@':/^\d+$/.test(p)?'*':p).join('/'));
    }
    function visit(row,parts,i,key){
      if(row==null)return;
      if(i===parts.length){
        if(typeof row==='string'&&row.trim())keys.add(key);
        return;
      }
      const part=parts[i];
      if(part==='*'||part==='@'){
        if(!Array.isArray(row))return;
        row.forEach((value,j)=>{
          if(part==='@'&&!value?.id)return;
          visit(value,parts,i+1,key+'/'+(part==='@'?'@'+value.id:j));
        });
      }else if(Object.hasOwn(row,part))visit(row[part],parts,i+1,key+'/'+part);
    }
    for(const [table,list] of paths){
      for(const path of list){
        const parts=path.split('/');
        for(const [id,rec] of Object.entries(NS.ST[table]||{}))visit(rec,parts,0,table+'/'+id);
      }
    }
  }
  function refresh(){
    references=new WeakMap();fields=new Map();
    dictionaries={fr:Object.create(null),es:Object.create(null)};
    const seen={fr:new Map(),es:new Map()};
    const keys=new Set([...Object.keys(pack.entries),...Object.keys(NS.M?.localizedEdits||{})]);
    if(NS.canEdit)writerKeys(keys);
    for(const key of keys){
      const {field,row,source,inline}=locate(key);
      if(typeof source!=='string'||!source.trim())continue;
      const bundled=pack.entries[key], edits=NS.M?.localizedEdits?.[key];
      const result={key,en:source,stale:[]};
      for(const lang of ['fr','es']){
        const edit=edits?.[lang];
        // An inline record value or a legacy French edit, unless a reviewed correction is tied
        // to that exact value. Any later Writer change to it cancels the correction.
        const legacyValue=inline??NS.M.frenchEdits?.[source], reviewed=bundled?.[3];
        const author=reviewed && reviewed[0]===legacyValue ? reviewed[1] : legacyValue;
        const legacy=lang==='fr'?author:undefined;
        const stale=edit?edit.source!==source:bundled?bundled[0]!==source:legacy==null;
        if(stale)result.stale.push(lang);
        const text=edit?.value??legacy??bundled?.[index[lang]];
        result[lang]=text??'';
        // A changed source stays visible until its translation is reviewed.
        // Old wording remains in the editor and cannot leak to a different record.
        if(!text||stale)continue;
        const map=seen[lang],k=source.trim();
        // Keyed lookups use the exact record. This is the fallback for plain text: if two records word it
        // differently, the first wording is still better than showing English.
        if(!map.has(k))map.set(k,text);
      }
      fields.set(key,result);
      if(!references.has(row))references.set(row,new Map());
      references.get(row).set(String(field),result);
    }
    for(const lang of ['fr','es']){
      for(const [k,v] of seen[lang])dictionaries[lang][k]=v;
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
    // Story text has its own keyed lookup (field), so a control label wins here: otherwise a web page titled
    // "History" or a one-word reply "online" would rename the Safari and Reddit controls.
    dictionary:lang=>Object.assign(Object.create(null),dictionaries[lang],pack.ui[lang]),
    canonical:(q,lang,normalize)=>pack.aliases[lang]?.[normalize(q)]
  };
  NS.on('story',refresh);
})(window.NS);
