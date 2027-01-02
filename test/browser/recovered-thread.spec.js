// The deleted conversation on Sehyun's phone: hidden until the player recovers it, then an ordinary conversation.
const assert=require('assert');
const {route,engine}=require('./full-investigation.spec.js');
(async()=>{const b=await engine.launch();const shots=process.env.SHOTS;
  for(const language of (process.env.LANGS||'en,fr,es').split(',')){
    await route(b,{language,ending:'canon',explore:true},async p=>{
      // The route ends with the case solved. Put the conversation back as the player first finds it.
      await p.evaluate(()=>new Promise(r=>{delete NS.S.flags['recovered:c_s_jimin'];delete NS.S.flags['read:c_s_jimin'];NS.ui.closeLayer();const go=()=>{NS.D().unlocked=true;NS.ui.renderAll();NS.ui.openApp('messages',{v:'root',reset:true},true);setTimeout(r,700)};NS.S.active==='sehyun'?go():(NS.ui.switchDevice('sehyun',()=>{}),setTimeout(go,1500))}));
      await p.evaluate(()=>document.querySelectorAll('.endcard').forEach(e=>e.remove()));
      assert.ok(!/Park Jimin/.test(await p.evaluate(()=>NS.convsFor('sehyun').map(c=>NS.convTitle(c,'sehyun')).join())),'hidden before recovery');
      if(shots)await p.screenshot({path:`${shots}/${language}-0.png`});
      await p.locator('[data-a=folder][data-id=deleted]:visible').click();await p.waitForTimeout(600);
      if(shots)await p.screenshot({path:`${shots}/${language}-1.png`});
      const row=p.locator('[data-a=recover]:visible');assert.equal(await row.count(),1);await row.click();await p.waitForTimeout(400);
      if(shots)await p.screenshot({path:`${shots}/${language}-2.png`});
      await p.locator('.ios-alert .bts button').first().click();await p.waitForTimeout(500);
      assert.ok(!(await p.evaluate(()=>NS.has('recovered:c_s_jimin'))),'Cancel keeps it deleted');
      await row.click();await p.waitForTimeout(400);await p.locator('.ios-alert .bts .pri').click();await p.waitForTimeout(500);
      if(shots)await p.screenshot({path:`${shots}/${language}-3.png`});
      await p.waitForFunction(()=>NS.has('recovered:c_s_jimin')&&document.querySelectorAll('.chat .bub').length>30,null,{timeout:8000});await p.waitForTimeout(700);
      assert.ok(await p.evaluate(()=>NS.has('read:c_s_jimin')));
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.chatv .scroll')].pop().scrollTop<5),'opens on the first message');
      if(shots){await p.evaluate(()=>document.querySelectorAll('.banner,.ntb,.toast').forEach(e=>e.remove()));await p.screenshot({path:`${shots}/${language}-4.png`});await p.evaluate(()=>{const s=[...document.querySelectorAll('.scroll')].filter(x=>x.querySelector('.chat')).pop();s.scrollTop=s.querySelector('#m_j12').offsetTop-120});await p.waitForTimeout(300);await p.screenshot({path:`${shots}/${language}-5.png`});}
      assert.equal(await p.evaluate(()=>document.querySelectorAll('.chatv .mrow .av img,.chatv .chathead .av img').length),0,'Park Jimin has initials here, no picture');
      assert.equal(await p.evaluate(()=>document.querySelector('.chatv .chathead .av').textContent),'PJ');
      await p.evaluate(()=>NS.ui.openApp('messages',{v:'root',reset:true},true));await p.waitForTimeout(500);
      assert.equal(await p.locator('[data-a=conv][data-id=c_s_jimin]:visible').count(),1,'back in Messages');
      assert.equal(await p.locator('[data-a=folder][data-id=deleted]:visible').count(),0,'nothing left in Recently Deleted');
      // Initials and logos on X are part of the page: nothing is left to load after a redraw.
      await p.evaluate(()=>new Promise(r=>{NS.ui.switchDevice('taehyung',()=>{});setTimeout(()=>{NS.D().unlocked=true;NS.ui.renderAll();NS.ui.openApp('chirp',{v:'post',id:'ch_carcorr',reset:true},true);setTimeout(r,900)},1500)}));
      const redraw=await p.evaluate(()=>{NS.ui.rerender();const v=[...document.querySelectorAll('.chirp')].pop();return {drawn:v.querySelectorAll('.av>svg').length,files:v.querySelectorAll('.av img[src^="data:image/svg"]').length}});
      assert.ok(redraw.drawn>0&&redraw.files===0,JSON.stringify(redraw));
      if(shots)await p.screenshot({path:`${shots}/${language}-x.png`});
    });console.log('ok',language);
  }
  await b.close();})().catch(e=>{console.error(e);process.exit(1)});
