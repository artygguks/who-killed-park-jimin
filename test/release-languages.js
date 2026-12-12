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
  for(const [key,[source,fr,es]] of Object.entries(entries)){
    assert.ok([source,fr,es].every(x=>x?.trim()),'Blank localized field '+key);
    if(source.includes('seaglass1013'))assert.ok(fr.includes('seaglass1013')&&es.includes('seaglass1013'),'Changed password in '+key);
  }
  if(file.startsWith('_site/'))for(const tag of ['id="writer-inline"','id="local-author-mode"','id="writer-github"','api.github.com'])assert.ok(!html.includes(tag),tag);
  console.log('PASS',file,Object.keys(entries).length,'localized fields');
}
