/* Exercise actual app views on a recovered phone, including a locked note and
   the difference between an early device image and the live case clock. */
'use strict';
const assert=require('node:assert/strict');
const {engine}=require('./full-investigation.spec');
(async()=>{
 const b=await engine.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  const p=await b.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(15000);
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8765/');
  assert.deepEqual((await p.locator('[data-lang]').allTextContents()).map(s=>s.replace('›','')),['English','Français','Español']);
  await p.click('[data-lang=es]');
  await p.evaluate(()=>{
   const s=NS.freshState();s.started=s.warned=s.introDone=s.settings.tutorialSeen=true;
   s.fired=Object.fromEntries(NS.list('events').map(e=>[e.id,true]));s.flags.introDone=true;
   s.active='sehyun';NS.S=s;
   for(const id of ['sehyun',NS.mainDev()]){
    s.flags['dev:'+id]=s.flags['in:'+id]=true;
    Object.assign(NS.D(id),{auth:true,unlocked:true,app:null,lockSeen:true});
   }
   document.querySelectorAll('.intro,.language-panel,.brief').forEach(el=>el.remove());
   NS.setLanguage('es');NS.ui.renderAll();
  });
  const result=(query,id)=>p.evaluate(([q,i])=>NS.spotlightHtml(q).includes('data-k="'+i+'"'),[query,id]);
  for(const q of ['COSAS que me gustan de Seul','el río a las 6','river at 6am'])assert.ok(await result(q,'notes:n_s_seoul'),q);
  assert.ok(await result('solicitud de traslado','mails:ml_s_transfer'));
  for(const q of ['pasillo principal','the main corridor'])assert.equal(await result(q,'notes:n_s_quiet'),false);
  const view=p.locator('#os .appwin.on .stack > .view').last();
  const open=(app,route={})=>p.evaluate(([app,route])=>NS.ui.openApp(app,{reset:true,v:'root',...route}),[app,route]);
  await open('notes',{v:'note',id:'n_s_quiet'});
  await view.locator('[data-a=noteHelp]').click();
  assert.match(await view.innerText(),/Sehyun hizo una lista/);
  await view.locator('[data-a=unlockNote]').click();
  const dialog=p.locator('.dlg.on');
  assert.match(await dialog.innerText(),/mi autobús/);
  await dialog.locator('input').fill('7016');
  await dialog.locator('button.pri').click();
  await p.waitForFunction(()=>NS.has('solved:n_s_quiet'));
  assert.ok(await result('pasillo principal','notes:n_s_quiet'));
  await open('mail',{v:'mail',id:'ml_s_transfer'});
  assert.doesNotMatch(await view.innerText(),/ at \d/);
  const hidden=['w_hanseong_stmt25','w_courier_2025'];
  const allowed=()=>p.evaluate(ids=>ids.map(id=>NS.browserAllows(NS.rec('web',id),NS.S.active)),hidden);
  assert.deepEqual(await allowed(),[false,false]);
  await p.evaluate(()=>new Promise(r=>NS.ui.switchDevice(NS.mainDev(),r)));
  await open('safari');
  const search=async q=>{
   const box=view.locator('.urlbar input');await box.fill(q);await box.press('Enter');
   await p.waitForFunction(q=>NS.ui.route()?.id===q,q);
  };
  await search('becas');assert.deepEqual(await allowed(),[false,false]);
  await search('¿Muerte de un alumno con beca?');
  assert.deepEqual(await allowed(),[true,true]);
  for(const id of hidden)assert.equal(await view.locator('[data-value="'+id+'"]').count(),1);
  await open('settings');
  await view.locator('[data-a=language]').click();await p.click('[data-lang=fr]');
  assert.match(await view.innerText(),/Luminosité et affichage/);
  assert.ok(await p.evaluate(()=>NS.has('solved:n_s_quiet')&&NS.has('in:sehyun')&&NS.language()==='fr'));
  await p.reload();await p.waitForSelector('#intro');
  assert.ok(await p.evaluate(()=>NS.language()==='fr'&&NS.has('solved:n_s_quiet')&&!document.querySelector('.language-panel')));
  assert.deepEqual(errors,[]);
  console.log('PASS',engine.name(),'Spotlight, locked-note hint, password, hidden pages, Settings and saved language');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
