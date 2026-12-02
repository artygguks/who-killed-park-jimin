/* Checkpoint-based Spotify UI regression. Run bash scripts/check.sh; serve _site/.
   BASE_URL, PLAYWRIGHT and CHROME optional; BROWSER=webkit for WebKit.
   No live streaming or outside network is needed. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT||'playwright');
const type=process.env.BROWSER==='webkit'?webkit:chromium;
const url=process.env.BASE_URL||'http://127.0.0.1:8765/';
async function run(browser,lang,viewport){
  const page=await browser.newPage({viewport,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);await page.waitForFunction(()=>window.NS?.S);
    // Seed a recovered, unlocked Jimin checkpoint; all app actions are normal UI.
    await page.evaluate(lang=>{
      const s=NS.freshState();s.started=s.warned=s.introDone=true;s.settings.language=lang;s.settings.tutorialSeen=true;
      s.active='jimin';s.flags['dev:jimin']=s.flags['in:jimin']=1;
      for(const ev of NS.list('events'))s.fired[ev.id]=true;
      NS.S=s;Object.assign(NS.D('jimin'),{auth:true,unlocked:true,lockSeen:true,app:null});
      NS.setLanguage(lang);NS.save(true);
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(e=>e.remove());NS.ui.renderAll();
    },lang);
    await page.locator('[data-a="openApp"][data-app="spotify"]').first().click();
    const view=page.locator('.sp-view');
    await view.waitFor();
    assert.equal(await view.locator('h1').innerText(),'Spotify');
    await view.locator('[data-a="spTab"][data-tab="search"]').click();
    const search=view.locator('.sp-search');
    await search.fill('Tinashe');assert.equal(await view.locator('.sp-results .sp-row:visible').count(),2);
    await search.fill('not a real search value');await view.locator('.sp-no-results').waitFor();
    await search.fill('Tinashe');await view.locator('.sp-results [data-track="pl_j_practice_t2"]:visible').click();
    await view.locator('[data-a="spSaveTrack"]').click();
    assert.equal(await page.evaluate(()=>NS.isSaved('playlists:pl_j_practice:pl_j_practice_t2')),true);
    assert.equal(await page.evaluate(()=>NS.has('saved:playlists:pl_j_practice:pl_j_practice_t2')),false);
    await view.locator('[data-a="spArtist"]').click();
    assert.ok((await view.locator('h1').innerText()).includes('Tinashe'));
    await view.locator('.nav [data-a="back"]').click();
    await view.locator('.nav [data-a="back"]').click();
    assert.equal(await view.locator('.sp-search').inputValue(),'Tinashe');
    await view.locator('[data-a="spTab"][data-tab="library"]').click();
    await view.locator('[data-a="spHistory"]').click();
    const entry=view.locator('[data-entry-key="listening:listen_jimin:listen_jimin_r1"]');
    await entry.click();await view.locator('.sp-listen-stamp').waitFor();
    await view.locator('[data-a="spSaveTrack"]').click();
    assert.equal(await page.evaluate(()=>NS.isSaved('listening:listen_jimin:listen_jimin_r1')),true);
    await page.evaluate(()=>NS.save(true));
    await page.reload();await page.locator('#intro [data-i=continue]').click();await page.locator('#intro').waitFor({state:'detached'});
    await view.locator('.sp-listen-stamp').waitFor();
    assert.equal(await page.evaluate(()=>NS.isSaved('listening:listen_jimin:listen_jimin_r1')),true);
    assert.equal(await view.locator('audio,video').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS '+type.name()+' '+lang+' '+viewport.width+'×'+viewport.height+' — search, save, history, refresh');
  }finally{await page.close();}
}
(async()=>{
  const browser=await type.launch(type===chromium&&process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{for(const lang of ['en','fr'])await run(browser,lang,{width:375,height:667});}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
