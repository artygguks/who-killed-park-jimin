/* Serve _site and run with BASE_URL, CHROME and optionally BROWSER=webkit.
   The inventory checkpoint exercises rendering only. full-investigation.spec.js tests unlocks. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;

async function audit(page) {
  return page.evaluate(async () => {
    const N = window.NS;
    const pending = [], failed = [], references = new Map(), stats = {};
    // Writer and standalone exports must declare the original upload format.
    for (const [path, url] of Object.entries(window.NS_EMBEDDED_MEDIA)) {
      if (!path.startsWith('media/writer-')) continue;
      const mime = { jpg:'jpeg', jpeg:'jpeg', png:'png', webp:'webp' }[path.split('.').pop().toLowerCase()];
      if (mime && !url.startsWith('data:image/' + mime + ';base64,')) failed.push('MIME: ' + path);
    }
    function add(key, url) {
      if (!url || /^https?:/.test(url)) failed.push(key);
      else references.set(url, key);
    }
    for (const lang of ['en','fr']) {
      N.setLanguage(lang);
      for (const p of N.list('photos')) {
        if (N.photoPending(p)) { if (lang === 'en') pending.push(p.id); continue; }
        add(p.id, N.h.photoUrl(p.id));
      }
    }
    for (const table of ['contacts','characters','profiles','convs']) {
      for (const row of N.list(table)) {
        for (const field of ['avatar','banner']) {
          if (row[field] && row[field] !== 'none') add(row.id, N.safeUrl(row[field]));
        }
      }
    }
    for (const d of N.list('devices')) if (d.wallpaper?.photo) add(d.id,N.wallUrl(d.wallpaper));
    const queue = [...references];
    async function worker() {
      while (queue.length) {
        const [src, key] = queue.pop(), photo = new Image();
        photo.src = src;
        try {
          await photo.decode();
          if (!photo.naturalWidth || !photo.naturalHeight) failed.push(key);
        } catch { failed.push(key); }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    for (const p of N.list('posts')) {
      for (const id of p.imgs || []) {
        if (!N.rec('photos',id) || (!p.archived && pending.includes(id))) failed.push(p.id+'/'+id);
        stats[p.app] = (stats[p.app]||0) + 1;
      }
    }
    const shots = N.list('photos').length;
    const chat = N.rec('photos','p_j_y_shot1');
    const capture = decodeURIComponent(N.h.photoUrl(chat.id));
    if (!capture.includes(N.esc(N.tr(chat.gen.lines[0].x)).split(' ').slice(0,3).join(' '))) failed.push('French capture');
    for (const id of ['p_cctv1','p_cctv2','p_cctv3','p_sj_cctv','p_news_roof']) {
      const ph=N.rec('photos',id);
      if (!ph.src?.startsWith('media/plate-')) continue;
      const frame=decodeURIComponent(N.h.photoUrl(id));
      if (!frame.includes(ph.gen.ts) || frame.includes('K.M.?') !== (id==='p_cctv2')) failed.push(id);
    }
    return {shots, urls:references.size, stats, pending, failed};
  });
}

async function galleries(page) {
  await page.evaluate(() => {
    const s = NS.freshState();
    s.started = s.warned = s.introDone = s.settings.tutorialSeen = s.flags.introDone = true;
    s.fired = Object.fromEntries(NS.list('events').map(e => [e.id,true]));
    NS.S = s;
    NS.preview.all = true;
    for (const d of NS.list('devices')) {
      s.flags['in:'+d.id] = true;
      Object.assign(NS.D(d.id), {auth:true,unlocked:true,lockSeen:true,app:null});
    }
    document.querySelectorAll('.language-panel,.intro,.brief').forEach(el => el.remove());
    NS.setLanguage('en');
    NS.ui.renderAll();
  });
  const devices = await page.evaluate(() => NS.list('devices').map(d=>d.id));
  const counts = {};
  for (const id of devices) {
    counts[id] = await page.evaluate(id => {
      NS.S.active=id;
      NS.ui.renderAll();
      NS.ui.openApp('photos',{reset:true,v:'root',tab:'library'});
      return NS.photosFor(id,p=>!p.hidden&&!p.deleted).length;
    },id);
    const grid = page.locator('#os .appwin.on .pgrid [data-a=photo]');
    await page.waitForFunction(count=>document.querySelectorAll('#os .appwin.on .pgrid [data-a=photo]').length===count,counts[id],{timeout:4000});
    assert.equal(await grid.count(),counts[id],id);
    assert.deepEqual(await grid.evaluateAll(nodes => nodes.filter(el=>!el.style.backgroundImage).map(el=>el.dataset.id)),[],id);
    if (process.env.PHOTO_QA) {
      await page.waitForTimeout(420);
      await page.screenshot({path:process.env.PHOTO_QA+'/'+id+'.png'});
    }
  }
  await page.evaluate(() => {
    NS.S.active='jimin';
    NS.ui.renderAll();
    NS.ui.openApp('glimpse',{reset:true,v:'post',id:'po6_mg1'});
  });
  const slides = page.locator('.appwin.on .pimgs[data-id="po6_mg1"] img');
  await slides.first().waitFor({state:'attached'});
  assert.equal(await slides.count(),3);
  for (let i=0;i<3;i++) {
    await slides.nth(i).evaluate(async el=>{el.scrollIntoView({inline:'start'});el.loading='eager';await el.decode();});
  }
  await page.evaluate(()=>NS.ui.openApp('glimpse',{reset:true,v:'profile',id:'pf_jimin'}));
  await page.locator('.appwin.on .gl-hl [data-a=story]').first().click();
  const slide = page.locator('.story .simg');
  const story = await slide.getAttribute('data-story-id');
  assert.ok(await slide.evaluate(el=>{
    const url = NS.h.photoUrl(NS.rec('posts',el.dataset.storyId).imgs[0]);
    return url && el.style.backgroundImage.includes(url);
  }));
  await slide.evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:el.getBoundingClientRect().right-24})));
  assert.equal(await slide.getAttribute('data-story-index'),'1');
  assert.equal(await slide.getAttribute('data-story-id'),story);
  return counts;
}

module.exports={audit,galleries};
if(require.main===module) (async()=>{
  const browser=await engine.launch(engine===chromium&&process.env.CHROME?{executablePath:process.env.CHROME}:{});
  try {
    const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.BASE_URL||'http://127.0.0.1:8765/');
    await page.waitForFunction(()=>window.NS?.S);
    const inventory=await audit(page);
    console.log(engine.name(), inventory);
    assert.deepEqual(inventory.failed,[]);
    const grids=await galleries(page);
    console.log('PASS galleries, carousel, highlight navigation',grids);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
