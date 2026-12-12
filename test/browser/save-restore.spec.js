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
    // Both restart entry points must show a visible confirmation, and Cancel must preserve the save.
    for(const entry of ['intro','settings']){
      const p=await browser.newPage({viewport:{width:320,height:548},isMobile:true,hasTouch:true});
      try{
        await restore(p,'empty',false);
        if(entry==='intro')await p.reload();
        const open=async()=>{
          if(entry==='intro')await p.locator('#intro [data-i=new]').tap();
          else {
            await p.evaluate(()=>NS.ui.openApp('settings',{v:'game',reset:true}));
            await p.locator('[data-a=restart]').tap();
          }
          await p.locator('.dlg.on').waitFor();
        };
        await open();
        await p.locator('.dlg button').filter({hasText:'Cancel'}).tap();
        await p.locator('.dlg').waitFor({state:'detached'});
        assert.ok(await p.evaluate(()=>NS.has('phase:2')));
        await open();
        await p.locator('.dlg button.destructive').tap();
        await p.waitForFunction(()=>window.NS?.S && !NS.S.introDone);
        // A confirmed new investigation must ask for a language before the intro.
        await p.locator('[data-lang=en]').tap();
        await p.locator('#intro [data-i=start]').waitFor();
        assert.equal(await p.evaluate(()=>NS.has('phase:2')),false);
        assert.equal(await p.evaluate(()=>NS.S.savedOrder.length),0);
        console.log('PASS: confirmed restart from '+entry+'; Cancel preserved progress');
      }finally{await p.close();}
    }
    // A visible chat consumes its own queued and active banners, not unrelated notifications.
    {
      const p=await browser.newPage({viewport:{width:375,height:667}});
      try{
        await restore(p,'empty',false);
        await p.evaluate(()=>{
          const n=id=>({id,app:'messages',dev:'seokjin_work',title:'Namjoon',x:id,go:{dev:'seokjin_work',app:'messages',r:{v:'conv',id:'c_sjw_nj'}},sound:false});
          NS.notify(n('test-active'));NS.notify(n('test-queued'));
          NS.notify({id:'test-other',app:'evidence',title:'Evidence',x:'New device',kind:'device',sound:false});
        });
        await p.locator('.banner.on [data-n=test-active]').waitFor();
        await p.locator('[data-a=conv][data-id=c_sjw_nj]').click();
        await p.locator('.banner [data-n=test-active]').waitFor({state:'detached'});
        await p.locator('.banner.on [data-n=test-other]').waitFor();
        assert.equal(await p.locator('.banner [data-n=test-queued]').count(),0);
        await p.evaluate(()=>NS.notify({id:'test-open',app:'messages',dev:'seokjin_work',title:'Namjoon',x:'new message',go:{dev:'seokjin_work',app:'messages',r:{v:'conv',id:'c_sjw_nj'}},sound:false}));
        assert.equal(await p.locator('.banner [data-n=test-open]').count(),0);
        assert.ok(await p.evaluate(()=>['test-active','test-queued','test-open'].every(id=>NS.S.notifs.find(n=>n.id===id)?.read)));
        console.log('PASS: matching message banners suppressed and unrelated update retained');
      }finally{await p.close();}
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
