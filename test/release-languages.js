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
  // The actual translated evidence must use the same handles as the profiles.
  const profiles=JSON.parse(fs.readFileSync('content/profiles.json','utf8'));
  const mentions=[
    ['posts/po_shelf/cmts/0/x',['pf_sehyun']],
    ['posts/ch_c1_yuna/x',['pf_x_reporter']],
    ['posts/ch_leak_rep/x',['pf_x_minho']],
    ['profiles/pf_x_seoyoung/bio',['pf_x_council']],
    ['profiles/pf_x_jaehyun/bio',['pf_x_sol']],
    ['devices/jimin/lock/2/x',['pf_jaehyun']],
    ['photos/p_hidden_sehyun/meta/extra/0/1',['pf_jaehyun']],
    ['photos/p_s_unfilt_shot/gen/post/cap',['pf_jimin','pf_mingyu','pf_jaehyun']],
    ['photos/p_s_unfilt_shot/alt',['pf_jimin','pf_mingyu','pf_jaehyun']],
    ['convs/c_tk/msgs/@car4/x',['pf_x_gossip']]
  ];
  for(const [key,ids] of mentions) {
    const row=entries[key];
    assert.ok(row,file+' missing localized handle reference '+key);
    for(const id of ids)assert.ok(row.every(value=>value.includes(profiles[id].handle)),file+' mismatched handle '+id+' in '+key);
  }
  // CCTV camera numbers must agree in both localized release packages.
  for(const key of ['docs/d_cctv_2025/title','docs/d_cctv_2025/body','mails/ml_sj_contractor/subj','mails/ml_sj_contractor/body','notes/n_sj_s/body','photos/p_cctv1/cap','photos/p_cctv2/cap','photos/p_cctv3/cap','photos/p_sj_cctv/cap','timeline/tl_s1/x']) {
    const row=entries[key];
    assert.ok(row, file+' missing CCTV translation '+key);
    assert.ok(row.every(value=>/\b(?:cam|camera|caméra|cámara) 01\b/i.test(value)),file+' stale CCTV camera number '+key);
  }
  // A person's card header is visible as soon as the person is: it must not carry the 2025 footage identification.
  for(const key of ['poi/poi_mingyu/rel','poi/poi_jaehyun/rel'])assert.ok(entries[key]&&entries[key].every(value=>!/\b(?:cam|camera|caméra|cámara) 01\b/i.test(value)),file+' person header reveals the footage '+key);
  for(const [key,row] of Object.entries(entries))if(row[0].includes('Camera 01, east entrance.'))assert.ok(row.every(value=>/\b(?:camera|caméra|cámara) 01\b/i.test(value)),file+' stale CCTV message '+key);
  for(const [key,[source,fr,es]] of Object.entries(entries)){
    assert.ok([source,fr,es].every(x=>x?.trim()),'Blank localized field '+key);
    if(source.includes('seaglass1013'))assert.ok(fr.includes('seaglass1013')&&es.includes('seaglass1013'),'Changed password in '+key);
  }
  if(file.startsWith('_site/'))for(const tag of ['id="writer-inline"','id="local-author-mode"','id="writer-github"','api.github.com'])assert.ok(!html.includes(tag),tag);
  console.log('PASS',file,Object.keys(entries).length,'localized fields');
}
