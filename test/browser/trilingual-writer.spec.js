/* Run from the repository root after WKPJ_TRILINGUAL=1 bash scripts/check.sh.
   Changes are isolated to fresh local browser contexts. No GitHub writes. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {engine}=require('./full-investigation.spec');
const file=path.resolve('writer-preview/index.html');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wkpj-export-'));
const errors=[];
async function download(page,dest){
  const pending=page.waitForEvent('download');
  await page.evaluate(()=>NS.author.exportReader());
  await (await pending).saveAs(dest);
  const bytes=fs.readFileSync(dest);
  for(const key of ['id="writer-inline"','id="writer-github"','api.github.com','id="local-author-mode"','NS_STORY_ROWS=@@PORTABLE_ROWS@@','NS_EMBEDDED_MEDIA=@@PORTABLE_MEDIA@@','NS_LOCAL_STUDIO = true','data:audio/mpeg;base64,'])
    assert.ok(!bytes.includes(key),'Unsafe or incomplete export '+key);
}
(async()=>{
  const browser=await engine.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    for(const width of [375,1280]){
      const p=await browser.newPage({viewport:{width,height:812},hasTouch:width<500,isMobile:width<500,acceptDownloads:true});
      p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(String(e)));
      await p.goto(pathToFileURL(file).href);
      await p.waitForSelector('#wi-bar');
      if(process.env.PREVIEW_OUTPUT&&width===375){
        assert.equal(await p.evaluate(()=>Object.keys(NS.DRAFT).length),0);
        await download(p,path.resolve(process.env.PREVIEW_OUTPUT));
      }
      if(width<500)await p.locator('[data-wi-grip]').click();
      await p.locator('[data-translations]').click();
      const key='convs/c_jh/msgs/@n1/x';
      await p.fill('#wi-dialog [data-find]',key);
      const fields=p.locator('#wi-dialog textarea');
      const before=await fields.evaluateAll(nodes=>nodes.map(e=>e.value));
      assert.equal(before.length,3);
      assert.ok(await p.locator('#wi-dialog section').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await p.fill('#wi-dialog textarea[lang=es]','Prueba de edición única');
      await p.click('#wi-dialog [data-save]');await p.waitForSelector('#wi-dialog',{state:'detached'});
      await p.reload();await p.waitForSelector('#wi-bar');
      const r=await p.evaluate(k=>NS.catalog.entries().get(k),key);
      assert.equal(r.fr,before[1]);assert.equal(r.en,before[0]);assert.equal(r.es,'Prueba de edición única');
      if(width===375){
        const exported=path.join(temp,'reader.html');
        await download(p,exported);
        const reader=await browser.newPage();
        reader.on('pageerror',e=>errors.push(String(e)));
        await reader.goto(pathToFileURL(exported).href);
        await reader.click('[data-lang=es]');
        const result=await reader.evaluate(k=>[NS.catalog.read(k,NS.catalog.locate(k).source),!!document.querySelector('#wi-bar'),NS.canEdit],key);
        assert.deepEqual(result,['Prueba de edición única',false,false]);
        await reader.close();
      }
      await p.close();
      console.log('PASS',engine.name(),width,'Writer localized edit, layout and reload');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
