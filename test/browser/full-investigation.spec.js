/* Two fresh public readers, using app navigation, visible records and the same actions
   as the controls. NS_FAST shortens inter-message delays; validate-pacing tests real delays. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;

async function investigate({ language, ending, explore, stop, order, round2 }) {
  // The order in which this reader takes the four first-week leads (Taehyung only after the photo).
  let plan = order || (explore ? ['yoongi', 'hoseok', 'photo', 'tae'] : ['photo', 'yoongi', 'tae', 'hoseok']);
  // The second round, once the 2025 footage names Jaehyun and Mingyu.
  const second = round2 || (explore ? ['mingyu', 'jae'] : ['jae', 'mingyu']);
  let choices = [...plan, ...second];
  const N = window.NS, ui = N.ui;
  // A save from an older build may already hold a phone handed over by the old sequence; only new early handovers are errors.
  const heldAtStart = { hoseok: N.devAuthorized('hoseok'), taehyung: N.devAuthorized('taehyung') };
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const until = async (test, desc, limit = 5000) => {
    const start = Date.now();
    while (!test()) {
      if (Date.now() - start > limit) throw Error(desc);
      await wait(25);
    }
  };
  const button = selector => document.querySelector(selector);
  const input = selector => {
    const el = button(selector);
    if (!el || el.disabled) throw Error('Unavailable control ' + selector + ' on ' + N.S.active + ' ' + JSON.stringify(ui.route()));
    el.click();
  };
  const work = N.mainDev();
  async function phone(id) {
    if (!N.devAuthorized(id)) return false;
    if (N.S.active !== id) await new Promise(resolve => ui.switchDevice(id, resolve));
    if (!N.D().unlocked) {
      ui.unlockAttempt();
      if (N.dev().passcode && !N.has('in:' + id)) {
        for (const digit of String(N.dev().passcode)) input('.pass.on [data-a=pk][data-k="' + digit + '"]');
      }
      await until(() => N.D().unlocked, 'could not unlock ' + id);
    }
    return true;
  }
  async function settle(allowFinal = false) {
    await phone(work);
    for (let i = 0; i < 140; i++) {
      await wait(35);
      N.tick();
      if (N.S.pending.length) continue;
      const threads = [...new Set(['namjoon', ...Object.values(N.S.replyDrafts).map(d => d.thread)])];
      let sent = false;
      for (const thread of threads) {
        const item = N.dialoguesFor(thread).find(d => d.id !== 'dl_final' || allowFinal);
        if (!item) continue;
        const conv = N.liveConv(thread);
        if (conv) ui.openApp('messages', {reset:true, v:'conv', id:conv.id});
        else ui.openEvidence({v:'thread', id:thread});
        // Only replies on screen can be chosen. Lead choices follow this reader's plan.
        const shown = item.opts.map((o, i) => [o, i]).filter(([o]) => !o.req || N.okReal(o.req));
        const byLead = choices.map(l => shown.find(([o]) => o.lead === l)).find(Boolean);
        const byPath = shown.find(([o]) => item.id === 'dl_final' && ending === 'alt' ? o.alt : o.canon);
        const found = (byLead || byPath || shown[0] || [null, 0])[1];
        const choice = document.querySelector('[data-a=choose][data-d="' + item.id + '"][data-i="' + found + '"]');
        if (!choice) throw Error('No visible choice for ' + item.id + ' in ' + thread);
        choice.click();
        sent = true;
        break;
      }
      if (!sent) {
        await wait(90);
        if (!N.S.pending.length && !Object.keys(N.S.replyDrafts).length && !N.dialoguesFor('namjoon').some(d=>d.id!=='dl_final'||allowFinal)) return;
      }
    }
    throw Error('Conversation did not finish ' + JSON.stringify(Object.values(N.S.replyDrafts).map(d => d.source)));
  }
  const watched = new Set();
  async function recording(id) {
    if (N.has('heard:' + id)) return true;
    const rec = N.rec('audio',id);
    if (!rec || !N.okReal(rec.req)) return false;
    const owner = rec.device === 'evidence' ? work : rec.device;
    if (!await phone(owner) || !N.visible(rec,owner)) return false;
    N.openItem('audio:'+id);
    const find = () => document.querySelector('[data-aid="'+id+'"]');
    await until(find,'recording missing '+id);
    const root = find(), tx = root.querySelector('.tx');
    if (!tx) return false;
    if (tx.hidden) root.querySelector('[data-a=pTx]').click();
    for (const line of tx.querySelectorAll('[data-i]')) {
      line.scrollIntoView({block:'center',behavior:'instant'});
      // Let WebKit paint each line before advancing. A wall clock delay alone
      // can skip an entire frame on a busy runner and miss the visibility gate.
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      await wait(55);
    }
    await until(()=>N.has('heard:'+id),'incomplete transcript '+id,1600);
    watched.add(id);
    return true;
  }
  function devicesFor(key) {
    const [t,id,m] = key.split(':');
    if (t === 't') return N.itemInfo(key) ? [work] : [];
    if (t === 'm') {
      const c=N.rec('convs',id);
      return (c?.devices||[]).filter(d=>N.devAuthorized(d) && N.convsFor(d,c.app||'messages').some(x=>x.id===id) &&
        (N.msgsFor(c,d).some(x=>x.id===m) || c.msgs.some(row=>row.id===m && row.draft && row.on===d && N.okReal(row.req) && N.timeOk(row.t,d))));
    }
    const r=N.rec(t,id);
    if (!r || !N.okReal(r.req)) return [];
    if (t==='posts') return N.devList().filter(d=>d.apps.includes(r.app) && N.visible(r,d.id) && r.t<=N.socialNow(d.id)).map(d=>d.id);
    if (r.device==='evidence' || (!r.device && t==='web')) return [work];
    return [].concat(r.device||work).filter(d=>N.devAuthorized(d) && N.visible(r,d));
  }
  async function collect(key,save=true) {
    if (save && N.isSaved(key)) return true;
    const [t,id] = key.split(':');
    if (t==='audio' && !await recording(id)) return false;
    for (const dev of devicesFor(key)) {
      if (!await phone(dev)) continue;
      const r=N.rec(t,id);
      if (r?.deleted && !N.okReal(r.delReq||'never')) continue;
      if (r?.hidden && t==='photos' && !N.okReal(N.dev(dev).hiddenReq||'never')) continue;
      if (r?.lock && !N.has('solved:'+id)) continue;
      if (t==='m' && N.rec('convs',id).draft?.[dev] && key.endsWith(':draft')) {
        ui.openApp('messages',{reset:true,v:'conv',id});
      } else N.openItem(key);
      await wait(60);
      let el=document.querySelector('[data-lp="'+key+'"]');
      if (!el && (t==='m' || t==='t' || t==='posts')) continue;
      if (t==='docs' && !document.querySelector('.paper[data-lp="'+key+'"]')) continue;
      if (!save) return N.has('view:'+id) || !!el;
      if (el) el.scrollIntoView({block:'center',behavior:'instant'});
      // This is the action used by the bookmark and long-press menu.
      if (N.saveItem(key)) return true;
    }
    return false;
  }
  async function flag(condition) {
    if (N.okReal(condition)) return true;
    for (const part of condition.split('|')) {
      const colon=part.indexOf(':'), type=part.slice(0,colon), id=part.slice(colon+1);
      if (type==='in') await phone(id);
      if (type==='heard') await recording(id);
      if (type==='saved' || type==='seen') await collect(id);
      if (type==='view') {
        const table=N.TABLES.find(t=>N.rec(t,id));
        if (table) await collect(table+':'+id);
      }
      if (type==='search') N.searched(id);
      if (N.okReal(condition)) return true;
    }
    return false;
  }
  async function eligible(record) {
    for (const req of [].concat(record.req||[])) {
      if (!await flag(req)) throw Error(record.id + ' cannot meet '+req+' at '+N.caseNow());
    }
  }
  async function first(keys) {
    for (const key of keys) if(await collect(key))return key;
    throw Error('No available exhibit among '+keys.join(', ')+' at '+N.caseNow());
  }
  let halted=false;
  async function lead(id) {
    if(halted||N.S.reqDone[id])return;
    const r=N.rec('requests',id);
    await eligible(r);
    let picks=[];
    if (r.proofPairs) {
      for (const k of r.proofPairs[1]) picks.push(await first([k]));
    } else for (const g of r.groups) picks.push(await first(g.any));
    await phone(work);ui.openEvidence({v:'request',id});
    input('[data-a=attach][data-id="'+id+'"]');
    for (const k of new Set(picks))input('[data-a=toggleSel][data-k="'+k+'"]');
    input('#sendReq'); await until(()=>N.has('req:'+id),'lead rejected '+id);
    await settle();console.log('QA lead '+id);if(stop==='after:'+id)halted=true;
  }
  async function witness(id) {
    if(halted||N.has('iv:'+id))return;
    const iv=N.rec('interviews',id);
    await eligible(iv);
    const picks={};
    for (const step of iv.steps.filter(s=>s.type==='press')) picks[step.id]=await first(step.accept);
    await phone(work);ui.openEvidence({v:'interview',id});
    const second=async()=>{const sel='.iv-actions [data-a="ivApproach"]';await until(()=>{document.querySelector('.iv-actions [data-a="ivReadNow"]')?.click();return document.querySelectorAll(sel).length>1;},'no replies '+id);return +document.querySelectorAll(sel)[1].dataset.i;};
    const action=async(a,i)=>{
      const selector='.iv-actions [data-a="'+a+'"]'+(i===undefined?'':'[data-i="'+i+'"]');
      // A line still being typed (it can start just after read() looked, and a background page's timers run slowly)
      // is shown in full, as a reader tapping "Show this passage" would.
      await until(()=>{if(a!=='ivReadNow'){const now=button('.iv-actions [data-a="ivReadNow"]');if(now)input('.iv-actions [data-a="ivReadNow"]');}return button(selector);},'missing '+id+' '+selector+' at step '+JSON.stringify(N.S.iv[id]?.s)+' on '+N.S.active+' '+JSON.stringify(ui.route())+': '+[...document.querySelectorAll('.iv-actions')].map(e=>e.textContent.slice(0,200)).join(' | '),10000);
      input(selector);await wait(55);
    };
    const read=async()=>{if(N.ivBusy(N.S.iv[id]))await action('ivReadNow');};
    await read();
    const st=()=>N.S.iv[id]||{};
    if(!(st().s>0)){
      for(let i=0;i<(iv.steps[0].min||1);i++){if(!(st().asked||{})['0:'+i]){await action('ivAsk',i);await read();}}
      if(stop==='mid:'+id){halted=true;return;}
      await action('ivNext');await read();
    }
    for(const step of iv.steps.filter((s,i)=>s.type==='press'&&i>=(st().s||0))){
      await action('ivPresent');
      input('[data-a=ivShow][data-k="'+picks[step.id]+'"]');await wait(55);await read();
      await action('ivApproach',await second());await read();await action('ivApproach',1);await read();
    }
    if(!N.has('iv:'+id))throw Error('Missing statement '+id);
    await action('ivDoc');await until(()=>!!button('.paper[data-lp="docs:'+iv.doc+'"]'),'filed statement unavailable '+id);
    console.log('QA witness '+id);if(stop==='after:'+id)halted=true;
  }
  async function addendum(id,aid) {
    if(halted||N.S.iv[id]?.addenda?.[aid])return;
    const iv=N.rec('interviews',id),a=iv.addenda.find(x=>x.id===aid);
    await eligible(a);for(const g of a.sources)await first(g);
    await phone(work);ui.openEvidence({v:'interview',id});
    const sel='.iv-actions [data-a="ivAddendum"][data-i="'+aid+'"]';
    await until(()=>button(sel),'supplement unavailable '+id+':'+aid);input(sel);await wait(60);
    // On touch WebKit the transcript may repaint later than the next animation frame.
    // Wait for either natural completion or the actual fast-forward control.
    const readNow='.iv-actions [data-a="ivReadNow"]';
    await until(()=>!N.ivBusy(N.S.iv[id])||!!button(readNow),'no transcript control '+id+':'+aid);
    if(N.ivBusy(N.S.iv[id]))input(readNow);
    await until(()=>!N.ivBusy(N.S.iv[id]),'supplement still busy '+id+':'+aid);
    if(!N.S.iv[id].addenda[aid])throw Error('Supplement not recorded '+aid);
    console.log('QA supplement '+id+':'+aid);
  }
  async function reconstruct() {
    if(halted||N.has('deduced'))return;
    const d=N.rec('deduction','main');await eligible(d);const exhibits={};
    for (const step of d.steps.filter(s=>s.type==='evidence'))exhibits[step.id]=await first(step.any);
    await phone(work);ui.openEvidence({v:'deduce'});
    for(const s of d.steps) {
      const prefix='[data-q="'+s.id+'"]';
      if(s.type==='text'||s.type==='long'){
        const el=button('[data-ded="'+s.id+'"]');el.value=s.type==='text'?s.answers[0]:'The independent case records and the two statements support this reconstruction.';
        el.dispatchEvent(new Event('input',{bubbles:true}));
      }
      if(s.type==='choice')input('[data-a=dedOpt]'+prefix+'[data-i="'+s.correct+'"]');
      if(s.type==='evidence'){input('[data-a=dedPick]'+prefix);input('[data-a=dedToggle]'+prefix+'[data-k="'+exhibits[s.id]+'"]');input('[data-a=closeLayerRe]');}
      if(s.type==='classify')s.items.forEach((it,i)=>input('[data-a=dedCls]'+prefix+'[data-i="'+i+'"][data-c="'+it.a+'"]'));
    }
    input('[data-a=dedSubmit]');if(!N.has('deduced'))throw Error('Reconstruction failed '+JSON.stringify(N.S.deduction.fb));
    ui.closeOverlays();await settle();
  }
  await settle();
  if (!await phone('jimin'))throw Error('Opening authorization absent');
  // A full-screen photo must cover the gallery chrome in both languages and viewports.
  ui.openApp('photos',{reset:true,v:'root',tab:'library'});
  await wait(450);
  // A live notification may slide over the viewer chrome, as on iOS. A player waits for it to go.
  const quiet=async()=>{let calm=0,busy=0;while(calm<8){await wait(100);const b=document.querySelector('.banner.on');calm=document.querySelector('.banner')?0:calm+1;
    if(b&&++busy%20===0){b.dispatchEvent(new PointerEvent('pointerdown',{clientY:90,bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{clientY:30,bubbles:true}));}}};
  const library=button('#os .appwin.on .stack > .view');
  const gridPhoto=library?.querySelector('[data-a="photo"]');
  if(!gridPhoto)throw Error('Gallery regression: missing photo');
  const libraryScroll=library.querySelector('.scroll');
  gridPhoto.scrollIntoView({block:'center',behavior:'instant'});
  await wait(150);
  const scrollBefore=libraryScroll.scrollTop;
  gridPhoto.click();
  await until(()=>button('#os .appwin.on .stack > .pview'),'Gallery regression: viewer missing');
  const viewer=button('#os .appwin.on .stack > .pview');
  if(getComputedStyle(library).visibility!=='hidden')throw Error('Gallery header still visible');
  await quiet();
  for(const name of ['close','info','save']){
    const b=viewer.querySelector('[data-pv="'+name+'"]'),r=b.getBoundingClientRect();
    if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Gallery chrome blocks viewer '+name);
  }
  viewer.querySelector('[data-pv="close"]').click();
  if(button('.pview')||getComputedStyle(library).visibility==='hidden'||libraryScroll.scrollTop!==scrollBefore)throw Error('Gallery not restored after closing photo');
  console.log('QA photo viewer hides gallery chrome and restores scroll');
  await phone(work);await settle();await lead('r_last');
  // One suspect at a time: the lead chosen in Messages is the only one open; the others wait.
  // Inside a lead, one step at a time: recording, (phone,) report, follow-up, Seokjin's conclusion.
  const report={photo:'r_photo',yoongi:'r_yoongi',tae:'r_alibi',hoseok:'r_hoseok'};
  const followUp={photo:'iv_jaehyun',yoongi:'iv_yoongi',tae:'iv_taehyung',hoseok:'iv_hoseok'};
  const heardFirst={photo:'a_int_jk',yoongi:'a_int_yoongi',tae:'a_int_tae',hoseok:'a_int_hoseok'};
  const reqOpen=id=>N.okReal(N.rec('requests',id).req), ivOpen=id=>N.okReal(N.rec('interviews',id).req);
  // A resumed or upgraded save may already have a lead underway: it comes first, the rest keep the planned order.
  const underway=plan.find(l=>N.has('lead_'+l+'_open')&&!N.has('lead_'+l+'_reported'));
  if(underway){plan=[underway,...plan.filter(l=>l!==underway)];choices=[...plan,...second];}
  for(const [i,l] of plan.entries()){
    if(halted)break; // a checkpoint run stops here; the caller resumes from the save
    if(N.has('lead_'+l+'_reported')){ // resumed save: concluded; an upgraded one may still owe the follow-up, which stays open
      if(!N.has('iv:'+followUp[l])&&N.S.reqDone[report[l]])await witness(followUp[l]);
      continue;
    }
    if(!N.has('lead_'+l+'_open'))throw Error('Lead not chosen in order: '+l);
    for(const later of plan.slice(i+1))if(!N.has('lead_'+later+'_reported')&&(reqOpen(report[later])||N.has('lead_'+later+'_open')))throw Error(later+' opened while '+l+' is active');
    if((l!=='hoseok'&&!plan.slice(0,i).includes('hoseok')&&!heldAtStart.hoseok&&N.devAuthorized('hoseok'))||(l!=='tae'&&!plan.slice(0,i).includes('tae')&&!heldAtStart.taehyung&&N.devAuthorized('taehyung')))throw Error('A suspect phone arrived before its lead');
    if(!N.S.reqDone[report[l]]){
      if(!N.has('heard:'+heardFirst[l])&&(reqOpen(report[l])||ivOpen(followUp[l])))throw Error(l+': report or follow-up open before the recording');
      await recording(heardFirst[l]);await settle();
    }
    if(ivOpen(followUp[l])&&!N.S.reqDone[report[l]])throw Error(l+': follow-up open before the report');
    await lead(report[l]);
    if(N.has('lead_'+l+'_reported'))throw Error(l+': concluded before the follow-up');
    await witness(followUp[l]);if(halted)break;await settle();
    if(!N.has('lead_'+l+'_reported'))throw Error(l+': Seokjin did not conclude the lead');
    console.log('QA lead closed '+l);
  }
  if(!halted&&!N.has('sehyun_stage'))throw Error('First week did not close');
  if(explore){await witness('iv_jungkook');await lead('r_photo_date');await addendum('iv_jaehyun','lx_calls');}
  await lead('r_sehyun');await lead('r_inst');if(explore)await witness('iv_kang');await lead('r_social');
  // The 2025 footage names the three; Seokjin has to read the analysis before Namjoon asks who is next.
  if(!halted&&!N.has('ask_round2')&&(N.has('dev:jaehyun')||N.has('lead_mingyu_open')))throw Error('Second round opened before the footage');
  if(!halted){await collect('docs:d_cctv_2025',false);await settle();}
  const underway2=second.find(l=>N.has('lead_'+l+'_open')&&!N.has('lead_'+l+'_reported'));
  const second2=underway2?[underway2,...second.filter(l=>l!==underway2)]:second;
  for(const l of second2){
    if(halted)break;
    if(N.has('lead_'+l+'_reported'))continue; // resumed save
    if(!N.has('lead_'+l+'_open'))throw Error('Second-round lead not chosen in order: '+l);
    if(l==='jae'){
      if(!N.has('dev:jaehyun'))throw Error('Jaehyun lead without his phone');
      await lead('r_jae_night');
      if(explore){await addendum('iv_jaehyun','lx_counsel');await addendum('iv_jaehyun','night2025');}
    } else {
      if(!N.has('iv:iv_mingyu')&&(N.has('dev:mingyu')||reqOpen('r_mingyu')))throw Error('Mingyu: phone or report before his follow-up');
      await witness('iv_mingyu');await settle();
      if(!N.has('dev:mingyu'))throw Error('Seokjin did not ask for Mingyu’s phone');
      await lead('r_mingyu');
    }
    await settle();
    if(!N.has('lead_'+l+'_reported'))throw Error(l+': second-round lead not concluded');
    console.log('QA lead closed '+l);
  }
  await lead('r_contra');if(explore)await lead('r_duty_copy');
  // Stall regression (audit, 12 Dec): stop at 70% with Taehyung's statement reviewed but Sehyun's voicemail unplayed.
  if(stop==='after_contra'){await phone('seokjin');await recording('a_tae_conf');await collect('docs:d_tae_conf',false);await phone(work);await settle();
    return {stopped:true,pointer:N.stuckPointer(),open:N.requestsVisible().map(r=>r.id)};}
  await lead('r_family');await lead('r_night');await reconstruct();
  if(halted)return {stopped:stop,leads:Object.keys(N.S.reqDone),interviews:Object.keys(N.S.ivFiledAt||{}),pct:document.querySelector('.prog b,.pct')?.textContent};
  for(const id of ['d_nj_official','d_nj_conf']){
    await phone(work);ui.openApp('mail',{reset:true,v:'root'});
    const mail=N.list('mails').find(m=>[].concat(m.att||[]).includes('d:'+id)&&[].concat(m.device).includes(work)&&N.visible(m,work));
    if(!mail)throw Error('Missing report mail '+id);
    ui.openApp('mail',{reset:true,v:'mail',id:mail.id});input('[data-a=att][data-id="'+id+'"]');
    await until(()=>N.has('view:'+id),'report unread '+id);
  }
  await settle(true);await until(()=>N.has('epilogueDone'),'epilogue');
  if(!await phone('namjoon'))throw Error('Epilogue phone unavailable');
  if(language!==N.language()||N.S.ending!==ending)throw Error('Wrong language/ending');
  return {ending,language,leads:Object.keys(N.S.reqDone).length,statements:Object.keys(N.S.ivFiledAt).length,
    saved:N.S.savedOrder.length,transcripts:watched.size};
}
async function route(browser,opt,after) {
  const page=await browser.newPage(opt.mobile?{
    viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:opt.reduce?'reduce':'no-preference'
  }:{viewport:opt.explore?{width:1280,height:900}:{width:375,height:667}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.text().startsWith('QA '))console.log(opt.language,m.text());});
  await page.addInitScript(()=>{window.NS_FAST=.002;});
  try {
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8765/');
    await page.locator('[data-lang='+opt.language+']').click();
    await page.locator('[data-i=start]').click();
    await page.locator('[data-guide=menu]').click();
    await page.locator('.ctx button').first().click();
    await page.locator('[data-guide=next]').click();await page.locator('[data-guide=done]').click();
    await page.locator('.brief .go.on').click();
    await page.locator('.brief').waitFor({state:'detached'});
    const result=await page.evaluate(investigate,opt);assert.deepEqual(errors,[]);
    if(after)return await after(page,result);
    console.log('PASS fresh public investigation',result);
  } finally {await page.close();}
}
module.exports={route,engine,investigate};
if(require.main===module)(async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try{const outcomes=await Promise.allSettled([route(browser,{language:'en',ending:'canon',explore:false}),route(browser,{language:'fr',ending:'alt',explore:true})]);
    for(const r of outcomes)if(r.status==='rejected')throw r.reason;
    // A third reader, on a phone in Spanish, takes the leads in another order.
    await route(browser,{language:'es',ending:'canon',explore:false,mobile:true,order:['yoongi','photo','hoseok','tae'],round2:['jae','mingyu']});
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
