/* Test the actual release packages after player projection and Writer bundling.
   This check also runs on author pushes, where individual translations may
   legitimately be marked for review after changes to the English original. */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const file of ['_site/index.html','writer-preview/index.html']){
  const html=fs.readFileSync(file,'utf8');
  const match=html.match(/window\.NS_LANGUAGE_PACK=([^\n]+);\n/);
  assert.ok(match,'Missing language pack in '+file);
  const {entries,ui,aliases}=JSON.parse(match[1]);
  assert.ok(ui.es.Settings&&aliases.es.becas,'Missing UI or search data in '+file);
  for (const table of ['convs','posts','docs','events','dialogues','interviews','endings','audio','requests']){
    assert.ok(Object.keys(entries).some(k=>k.startsWith(table+'/')),file+' missing '+table);
  }
  // CCTV camera numbers must agree in both localized release packages.
  for(const key of ['docs/d_cctv_2025/title','docs/d_cctv_2025/body','mails/ml_sj_contractor/subj','mails/ml_sj_contractor/body','notes/n_sj_s/body','photos/p_cctv1/cap','photos/p_cctv2/cap','photos/p_cctv3/cap','photos/p_sj_cctv/cap','timeline/tl_s1/x','poi/poi_mingyu/rel','poi/poi_jaehyun/rel']) {
    const row=entries[key];
    assert.ok(row, file+' missing CCTV translation '+key);
    assert.ok(row.every(value=>/\b(?:cam|camera|caméra|cámara) 01\b/i.test(value)),file+' stale CCTV camera number '+key);
  }
  for(const [key,row] of Object.entries(entries))if(row[0].includes('Camera 01, east entrance.'))assert.ok(row.every(value=>/\b(?:camera|caméra|cámara) 01\b/i.test(value)),file+' stale CCTV message '+key);
  for(const [key,[source,fr,es]] of Object.entries(entries)){
    assert.ok([source,fr,es].every(x=>x?.trim()),'Blank localized field '+key);
    if(source.includes('seaglass1013'))assert.ok(fr.includes('seaglass1013')&&es.includes('seaglass1013'),'Changed password in '+key);
  }
  if(file.startsWith('_site/'))for(const tag of ['id="writer-inline"','id="local-author-mode"','id="writer-github"','api.github.com'])assert.ok(!html.includes(tag),tag);
  console.log('PASS',file,Object.keys(entries).length,'localized fields');
}
