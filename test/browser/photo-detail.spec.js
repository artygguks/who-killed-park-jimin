/* Run against a locally served release build. All edits below live in a disposable browser context. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT||'playwright');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
async function check(browser,lang,width,height) {
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  try {
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8765/');
    await page.waitForFunction(()=>window.NS?.S && document.querySelector('.homezone'));
    await page.evaluate(lang=>{
      const s=NS.freshState();
      s.started=s.warned=s.introDone=s.settings.tutorialSeen=s.flags.introDone=true;
      s.settings.mute=true;
      for(const e of NS.list('events')) s.fired[e.id]=true;
      NS.S=s;
      for(const d of NS.list('devices')){
        s.flags['dev:'+d.id]=s.flags['in:'+d.id]=true;
        Object.assign(NS.D(d.id),{auth:true,unlocked:true,app:null,lockSeen:true,theme:lang==='fr'?'dark':'light'});
      }
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(el=>el.remove());
      for (let i=1;i<=3;i++) s.flags['phase:'+i]=true;
      for(const key of ['m:c_jh:n6','m:c_jh:lib','m:c_tk:curfew']) {
        s.savedOrder.push(key);s.saved[key]={note:''}; s.flags['saved:'+key]=true;
      }
      s.flags['seen:posts:po_j_lib']=true;
      NS.setLanguage(lang);
      s.active=NS.mainDev();
      NS.ui.renderAll();NS.ui.openEvidence({v:'board'});
    },lang);
    const card=k=>page.locator('.tray .tcard[data-k="'+k+'"]');
    await card('m:c_jh:lib').waitFor();
    assert.notEqual(await card('m:c_jh:lib').innerText(),await card('m:c_jh:n6').innerText());
    assert.equal(await card('m:c_jh:lib').locator('time').innerText(),'20:47');
    assert.equal(await page.locator('.bd-tabs button').count(),2);
    assert.ok(await page.evaluate(()=>document.querySelector('.scroll.board').contains(document.querySelector('.tray'))));
    await page.locator('[data-a=bdAdd]').tap();
    await page.locator('.sheet.on [data-a=bdPersonToggle][data-id=hoseok]').tap();
    await page.locator('.pin[data-c=hoseok]').waitFor();
    assert.ok(await page.evaluate(()=>!!NS.S.poiAdded.hoseok));
    await page.evaluate(()=>{ NS.togglePersonPin('hoseok'); NS.ui.rerender(); });
    await page.locator('.pin[data-c=hoseok]').waitFor({state:'detached'});
    await page.waitForFunction(()=>!document.querySelector('.sheet'));
    await page.locator('[data-a=bdTab][data-mode=timeline]').tap();
    for (const [k,t,id] of [['m:c_jh:lib','20:47','sl_2047'],['m:c_tk:curfew','20:58','sl_2058b']]) {
      await card(k).tap();
      await page.locator('.sheet.on .bd-preview').waitFor();
      assert.ok((await page.locator('.bd-preview small').innerText()).includes(t));
      await page.locator('.sheet.on [data-a=bdChooseTime]').tap();
      const choice=page.locator('.sheet.on .bd-times button').filter({hasText:t});
      await choice.waitFor();assert.equal(await choice.count(),1);
      assert.equal(await page.locator('.bd-times').innerText().then(s=>s.includes('Jungkook signs in')),false);
      if (process.env.PHOTO_QA) await page.screenshot({path:process.env.PHOTO_QA+'/'+lang+'-time.png',scale:'css'});
      await choice.tap();
      await page.waitForFunction(([id,k])=>NS.S.board.slots[id]===k,[id,k]);
      await page.waitForFunction(()=>!document.querySelector('.sheet'));
      await page.locator('.slot.on[data-slot="'+id+'"]').waitFor();
    }
    assert.ok(await page.evaluate(()=>!NS.S.board.slots.sl_2058a));
    assert.ok(await page.evaluate(()=>{
      const view=document.querySelector('.bdv').getBoundingClientRect();
      const last=document.querySelector('.slot[data-slot=sl_2058b]').getBoundingClientRect();
      return view.top>=-1 && last.bottom<=view.bottom+1 && last.top>=document.querySelector('.tray').getBoundingClientRect().bottom-1;
    }), 'the phone stays in frame and the tray clears the selected time');
    if(process.env.PHOTO_QA) await page.screenshot({path:process.env.PHOTO_QA+'/'+lang+'-board.png',scale:'css'});
    const result=await page.evaluate(()=>{
      const photo=NS.rec('photos','p_courtyard_sunset'), id=photo.id;
      const archive=NS.rec('posts','po_j_archived'), src=NS.h.photoUrl(id);
      const old=photo.src, custom=NS.h.photoUrl('p_council');
      photo.src=custom;
      const override=NS.h.photoUrl(id)===custom;
      if (old===undefined) delete photo.src; else photo.src=old;
      NS.S.active='jimin';NS.ui.renderAll();NS.ui.openApp('photos',{reset:true,v:'root'});
      return [!NS.photoPending(photo),archive.archived,archive.imgs.includes(id),override,src===NS.h.photoUrl(id)];
    });
    assert.deepEqual(result,[true,true,true,true,true]);
    for(const id of ['p_s_sunset','p_council','p_courtyard_sunset']){
      await page.evaluate(id=>NS.ui.openPhoto(id),id);
      const hero=page.locator('.pview .pimg img');
      await hero.waitFor();
      if(id==='p_s_sunset') await page.waitForFunction(()=>document.querySelector('.pview .pimg img')?.currentSrc.startsWith('data:image/'));
      const dims=await hero.evaluate(async img=>{
        const load=async src=>{const im=new Image();im.src=src;await im.decode();return [im.naturalWidth,im.naturalHeight];};
        return {source:await load(img.src),display:await load(img.currentSrc),same:img.src===img.currentSrc};
      });
      if(id==='p_s_sunset'){
        assert.deepEqual(dims.display,dims.source.map(n=>n*3));
        assert.ok(dims.display[0]>=1080);
      }else{
        assert.ok(dims.same);
        if(id==='p_courtyard_sunset') assert.ok(dims.display[0]>=1080);
      }
      await page.locator('[data-pv=close]').click();
      await hero.waitFor({state:'detached'});
    }
    // A preloaded slide may just touch the viewport before it scrolls into view.
    // The full-size Evidence image must also follow every selection, including a return to the first.
    const expected=await page.evaluate(()=>{
      // The author may replace this post's pictures at any time, so use three bundled ones here.
      NS.rec('posts','po6_mg1').imgs=NS.list('photos',p=>/^media\/roll-/.test(p.src||'')&&!p.video).slice(0,3).map(p=>p.id);
      NS.ui.openApp('glimpse',{reset:true,v:'post',id:'po6_mg1'});
      return NS.rec('posts','po6_mg1').imgs.map(id=>NS.h.photoUrl(id));
    });
    const details=async (locator,index)=>{
      await page.waitForFunction(([selector,i])=>{
        const el=document.querySelectorAll(selector)[i];
        return el?.complete && el.srcset && el.currentSrc.startsWith('data:image/');
      },locator);
      const result=await page.evaluate(async ([selector,i])=>{
        const img=document.querySelectorAll(selector)[i], full=new Image();
        full.src=img.currentSrc;
        await full.decode();
        return [img.getAttribute('src'),full.naturalWidth/img.naturalWidth,full.naturalHeight/img.naturalHeight];
      },locator);
      assert.deepEqual(result,[expected[index],3,3]);
    };
    const sel='.appwin.on .pimgs[data-id="po6_mg1"] img';
    for (let n=0;n<3;n++) {
      await page.locator(sel).nth(n).evaluate(el=>el.scrollIntoView({inline:'start',block:'nearest'}));
      await details([sel,n],n);
    }
    await page.evaluate(()=>{
      NS.S.active=NS.mainDev();NS.ui.renderAll();
      const k='posts:po6_mg1';
      NS.S.saved[k]={note:''};NS.S.savedOrder.push(k);NS.ui.openEvidence({v:'exhibit',id:k});
    });
    for(const n of [0,1,2,0]){
      await page.locator('.ex-film button').nth(n).tap();
      await details(['.ex-full img',0],n);
    }
    assert.deepEqual(errors,[]);
    console.log(lang,width,'board, duplicate minute, protected upload, photo detail and courtyard OK');
  } finally {await page.close();}
}
(async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {await check(browser,'en',390,690);await check(browser,'fr',320,568);}
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
