/* Checkpoint-based browser regressions for #6. Run after building _site/.
   BASE_URL=http://localhost:8765/ ENGINE=webkit node test/browser/save-restore.spec.js
   Chromium is the default. These intentionally seed only the initial saved route,
   then restore and navigate via the ordinary UI. They are not full playthroughs. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const url=process.env.BASE_URL||'http://localhost:8765/';
async function restore(page, kind, heard){
  await page.goto(url);await page.waitForFunction(()=>window.NS?.S);
  await page.evaluate(({kind,heard})=>{
    const s=NS.freshState();s.settings.language='en';s.settings.tutorialSeen=true;s.started=s.warned=s.introDone=true;
    s.active='seokjin_work';s.clock.t='2026-02-13T23:10';
    s.flags.introDone=1;s.flags['in:seokjin_work']=1;s.flags['phase:2']=1;
    if(heard)s.flags['heard:a_int_jk']=1;
    for(const ev of NS.list('events'))s.fired[ev.id]=true;
    NS.S=s;const d=NS.D('seokjin_work');Object.assign(d,{auth:true,unlocked:true,lockSeen:true,app:kind==='summary'?'evidence':'messages'});
    if(kind==='summary')s.evNav=[{v:'root'},{v:'files'},{v:'doc',id:'d_stmt_jk'}];
    else d.nav.messages=kind==='empty'?[]:100;
    NS.save(true);
  },{kind,heard});
  await page.reload();await page.locator('#intro [data-i=continue]').click();await page.locator('#intro').waitFor({state:'detached'});
}
(async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{
    for(const heard of [false,true]){
      const p=await browser.newPage({viewport:{width:390,height:844}});
      try{
        await restore(p,'summary',heard);
        if(heard)await p.locator('.docwrap > .paper').waitFor();
        else await p.getByText('Document unavailable',{exact:true}).waitFor();
        assert.equal(await p.locator('.docwrap > .paper').count(),heard?1:0);
        assert.equal(await p.locator('[data-a=saveDoc]').count(),heard?1:0);
        assert.equal(await p.evaluate(()=>NS.has('view:d_stmt_jk')),heard);
        console.log('PASS: restored summary '+(heard?'after review':'before review'));
      }finally{await p.close();}
    }
    for(const kind of ['malformed','empty']){
      const p=await browser.newPage({viewport:{width:390,height:844}});
      try{
        await restore(p,kind,false);
        assert.equal(await p.getByText('Something went wrong',{exact:true}).count(),0);
        const state=await p.evaluate(()=>({active:NS.S.active,app:NS.D().app,route:NS.ui.route(),phase:NS.has('phase:2')}));
        assert.equal(state.active,'seokjin_work');assert.equal(state.app,'messages');assert.equal(state.route.v,'root');assert.equal(state.phase,true);
        await p.locator('[data-a=conv]').first().waitFor();
        console.log('PASS: '+kind+' Messages stack repaired without losing progress');
      }finally{await p.close();}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
