/* Run on the release build with BASE_URL, CHROME and optionally BROWSER=webkit.
   The fixture is a disposable local case. The real story route is tested in full-investigation. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER==='webkit'?webkit:chromium;

async function check(browser,width,height,lang,theme) {
  const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  // Slower hosted WebKit runners may need extra time to settle transitions.
  page.setDefaultTimeout(20000);
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  try {
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8765/');
    await page.waitForFunction(()=>window.NS?.S && document.querySelector('.homezone'));
    await page.evaluate(({lang,theme})=>{
      const s=NS.freshState();
      s.started=s.warned=s.introDone=s.settings.tutorialSeen=s.flags.introDone=s.redditNotice=true;
      s.settings.mute=true;
      for(const e of NS.list('events'))s.fired[e.id]=true;
      NS.S=s;
      for(const d of NS.list('devices')){
        s.flags['dev:'+d.id]=s.flags['in:'+d.id]=true;
        Object.assign(NS.D(d.id),{auth:true,unlocked:true,app:null,theme,lockSeen:true});
      }
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(el=>el.remove());
      NS.setLanguage(lang);
      s.active=NS.mainDev();
      NS.ui.renderAll();
      NS.ui.openEvidence();
    },{lang,theme});
    const find=selector=>page.locator('.appwin.on '+selector);
    assert.equal(await find('[data-v=board]').count(),0);
    await page.evaluate(()=>{
      const s=NS.S;
      for(const n of [1,2,3,4,5,6])s.flags['phase:'+n]=true;
      s.flags.footage_delivered=true; // the 2025 analysis is listed once Namjoon has sent it (r_social)
      for(const key of ['photos:p_jeju_group','docs:d_cctv_2025']){
        s.savedOrder.push(key);s.saved[key]={note:''};
      }
      s.evidenceUsed['photos:p_jeju_group']=true;
      NS.ui.rerender();
    });
    await find('[data-a=caseSegment][data-s=used]').click();
    assert.equal(await find('.ex-row').count(),1);
    await find('[data-a=caseSearch]').click();
    await find('[data-efilter]').fill('xxxxzzzz');
    assert.equal(await find('.ex-row:visible').count(),0);
    // The approved 2025 frames come from camera 01 (c771570, 5023e72); the search must find them in every language.
    await find('[data-efilter]').fill(lang==='en'?'cam 01':lang==='fr'?'caméra 01':'cámara 01');
    assert.equal(await find('.ex-row:visible').count(),1);
    await find('[data-a=inspectSaved]:visible').click();
    const images=find('.ex-film button');
    assert.equal(await images.count(),3);
    await images.nth(1).click();
    assert.equal(await find('.ex-full').getAttribute('data-id'),'p_cctv2');
    await find('.ex-full').click();
    await find('[data-pv=next]').click();
    assert.equal(await find('.pview').getAttribute('data-evidence-source'),'photos:p_cctv3');
    await find('[data-pv=close]').click();
    await find('#ex-note').fill('é / note');
    assert.equal(await page.evaluate(()=>NS.S.saved['docs:d_cctv_2025'].note),'é / note');
    await page.evaluate(()=>NS.ui.openApp('evidence',{reset:true,v:'root'}));
    await find('[data-a=caseOptions]').click();
    await page.locator('.sheet [data-case-help]').click();
    await page.locator('.sheet.on:not(:has(.case-brief))').waitFor();
    await page.locator('.sheet.on [data-a=closeLayer]').click();
    await page.waitForFunction(()=>!document.querySelector('.sheet'));
    await find('.evtabs [data-v=timeline]').click();
    await find('details.tle summary').first().click();
    assert.equal(await find('details.tle[open] [data-a=inspectSaved]').count(),1);
    await find('.evtabs [data-v=board]').click();
    assert.deepEqual(await find('.pin').evaluateAll(nodes=>nodes.map(x=>x.dataset.c)),['jimin']);
    await find('[data-zoom=in]').click();
    assert.match(await find('.cork-pan').evaluate(el=>el.style.transform),/scale\(1\.4\)/);
    await find('[data-zoom=fit]').click();
    await find('.pin').first().click();
    await find('.bd-person').click();
    assert.equal(await page.evaluate(()=>NS.ui.route().v),'person');
    const apps=await page.evaluate(async ()=>{
      const run={},external=['glimpse','chirp','reddit','spotify'];
      for (const d of NS.list('devices'))for(const app of d.apps){
        if(app in run)continue;
        NS.S.active=d.id; NS.D().app=null; NS.ui.renderAll();
        NS.ui.openApp(app,{reset:true,v:'root'});
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const win=document.querySelector('.appwin.on'),v=win?.querySelector('.view'),sc=v?.querySelector('.scroll');
        if(!v || win.dataset.app!==app || win.classList.contains('native')===external.includes(app))throw Error('Incorrect app chrome '+app);
        if(/Something went wrong|TypeError|ReferenceError/.test(v.innerText))throw Error(app+' render');
        if(sc){
          if(sc.scrollWidth>sc.clientWidth+2){
            const right=sc.getBoundingClientRect().right;
            const offenders=[...sc.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>right+2).slice(0,6).map(e=>e.tagName+'.'+e.className+': '+e.textContent.trim().slice(0,60));
            throw Error(app+' horizontal overflow '+(sc.scrollWidth-sc.clientWidth)+' '+JSON.stringify(offenders));
          }
          sc.scrollTop=sc.scrollHeight;
          if(sc.scrollHeight-sc.clientHeight-sc.scrollTop>2)throw Error(app+' scroll');
        }
        run[app]=true;
        NS.ui.home();
        if(NS.D().app!==null)throw Error(app+' home');
      }
      return Object.keys(run);
    });
    assert.ok(apps.length>=15);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),lang,theme,width,height,apps.length,'apps, gated board, timeline, used evidence, search, CCTV and notes');
  } finally {await page.close();}
}
(async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    for(const args of [[320,568,'fr','light'],[390,844,'en','dark'],[390,844,'es','dark'],[1366,900,'fr','dark']])await check(browser,...args);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
