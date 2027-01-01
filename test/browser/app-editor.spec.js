/* Private Writer regression. Build with scripts/check.sh and serve writer-preview/.
   WRITER_URL, PLAYWRIGHT and CHROME are optional. All edits stay in an isolated browser. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.WRITER_URL || 'http://127.0.0.1:13050/';
const image = {
  name: 'writer-test.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64')
};

(async () => {
  const options = engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.canEdit && document.querySelector('#wi-bar'));
    // Fresh author builds open all devices without any player unlock or opening sequence.
    assert.deepEqual(await page.evaluate(()=>[
      NS.preview.all,NS.preview.studio,document.body.classList.contains('st-phone'),
      document.querySelectorAll('.intro,.brief,.language-panel').length,
      NS.devList().length,NS.list('devices').length
    ]),[true,true,true,0,9,9]);
    // Exercise the current photo audit without making future author uploads fail the test.
    const expected=await page.evaluate(()=>{
      const a=NS.author;
      const rows=a.photoAudit();
      return {consistent:rows.every(r=>a.photoReview(r.p)===r.status)};
    });
    assert.equal(expected.consistent,true);
    await page.locator('#wi-bar [data-photo-review]').click();
    if(await page.locator('[data-miss-dev] option[value="taehyung"]').count()&&await page.locator('[data-miss-app] option[value="glimpse"]').count()){
      await page.locator('[data-miss-dev]').selectOption('taehyung');
      await page.locator('[data-miss-app]').selectOption('glimpse');
      assert.equal(await page.locator('.st-miss[data-pid="p_jeju_group"]').count(),0);
    }
    await page.locator('[data-sec="close"]').click();
    await page.evaluate(()=>{NS.S.active='jimin';NS.ui.renderAll();NS.ui.openApp('photos',{reset:true,v:'root',tab:'library'});});
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-a="photo"]')].every(e=>(e.dataset.wPhotoStatus||'')===NS.author.photoReview(NS.rec('photos',e.dataset.id))));
    const picker=page.locator('#wi-bar [data-phone]');
    for(const id of ['jimin','hoseok','taehyung','sehyun','seokjin_work','seokjin','namjoon','jaehyun','mingyu']){
      await picker.selectOption(id);
      await page.waitForFunction(id=>NS.S.active===id,id);
      await page.waitForFunction(()=>!document.querySelector('.devswap.on'));
      assert.equal(await page.locator('.lock.out').count(),1);
      assert.equal(await page.locator('.pass.on').count(),0);
      assert.equal(await page.evaluate(()=>NS.devAuthorized(NS.S.active)),true);
    }
    await page.locator('#wi-bar [data-studio]').click();
    assert.equal(await page.locator('#studio').isVisible(),true);
    await page.locator('#wi-bar [data-studio]').click();
    assert.equal(await page.locator('#studio').isVisible(),false);
    assert.ok(await page.evaluate(()=>NS.preview.all));
    const dialog = page.locator('#wi-dialog');
    const edit = page.locator('#wi-bar [data-mode]');
    const screen = page.locator('#wi-bar [data-screen]');
    const undo = page.locator('#wi-bar [data-undo]');
    const save = async () => {
      await dialog.locator('[data-save]').click();
      await dialog.waitFor({ state: 'detached' });
    };
    const openPhone = async (dev, app) => {
      await page.evaluate(({ dev, app }) => {
        document.querySelectorAll('.language-panel,.intro,.brief').forEach(element => element.remove());
        document.body.classList.add('st-phone');
        NS.preview.all = true;
        NS.S.active = dev;
        Object.assign(NS.D(dev), { auth: true, unlocked: true, app: null });
        NS.S.redditNotice = true;
        NS.ui.openApp(app, { v: 'root', reset: true });
        NS.ui.fit();
      }, { dev, app });
    };
    assert.deepEqual(await page.evaluate(async () => {
      const song = NS.rec('playlists', 'pl_t_jazz').tracks[0];
      const assets = [
        NS.musicArt.playlist(NS.rec('playlists', 'pl_t_film')),
        NS.musicArt.artist('Dua Lipa'),
        NS.musicArt.artist('Miles Davis'),
        NS.musicArt.track(song)
      ];
      const loaded = await Promise.all(assets.map(path => new Promise(resolve => {
        const image = new Image();
        image.onload = () => resolve(image.naturalWidth > 0);
        image.onerror = () => resolve(false);
        image.src = NS.safeUrl(path);
      })));
      return [loaded.every(Boolean), NS.musicArt.track({ ...song, year: 2020 })];
    }), [true, '']);

    await openPhone('jimin', 'spotify');
    await page.evaluate(() => NS.studio.previewRec('playlists', 'pl_j_practice'));
    assert.equal(await page.evaluate(() => NS.ui.route().v), 'playlist');
    await edit.click();
    await screen.click();
    const tracks = await page.evaluate(() => NS.rec('playlists', 'pl_j_practice').tracks);
    await dialog.getByLabel('Français — title', { exact: true }).fill('Titre français du test');
    await dialog.getByRole('button', { name: 'Move down ' + tracks[0].title + ' · ' + tracks[0].artist, exact: true }).click();
    await dialog.getByRole('button', { name: 'Hide ' + tracks[0].title + ' · ' + tracks[0].artist, exact: true }).click();
    await save();
    assert.deepEqual(await page.evaluate(() => {
      const draft = NS.DRAFT['playlists/pl_j_practice'];
      return [NS.DRAFT['meta/main'].localizedEdits['playlists/pl_j_practice/title'].fr.value, draft.tracks[0].id, draft.tracks[1].id, draft.tracks[1].hiddenFromList,
        !!NS.itemInfo('playlists:pl_j_practice:' + draft.tracks[1].id)];
    }), ['Titre français du test', tracks[1].id, tracks[0].id, true, true]);
    await undo.click();

    await openPhone('seokjin_work', 'reddit');
    const banner = page.locator('[data-w-record="reddit:main"][data-w-image=banner]');
    await banner.click();
    await dialog.getByLabel('Header picture', { exact: true }).setInputFiles(image);
    await dialog.getByText('Picture ready to save', { exact: true }).waitFor();
    await save();
    assert.equal(await page.evaluate(() => NS.DRAFT['reddit/main'].banner), 'data:image/png;base64,' + image.buffer.toString('base64'));
    assert.equal(await banner.locator('img').count(), 1);
    await undo.click();

    const author = page.locator('[data-w-record^="reddit:main:"][data-w-image=avatar]').first();
    const handle = (await author.getAttribute('data-w-record')).split(':').at(-1);
    await author.click();
    await dialog.getByLabel('name', { exact: true }).fill('Edited display name');
    await save();
    assert.equal(await page.evaluate(handle => NS.DRAFT['reddit/main'].users[handle].name, handle), 'Edited display name');
    await undo.click();

    await page.evaluate(() => NS.studio.previewRec('rposts', 'rp_first_reports'));
    const entry = page.locator('.rd-comment[data-lp^="rposts:rp_first_reports:"]').first();
    const id = (await entry.getAttribute('data-lp')).split(':').at(-1);
    await entry.click();
    await dialog.getByLabel('Parent comment ID', { exact: true }).fill(id);
    await dialog.locator('[data-save]').click();
    await dialog.getByText('Choose an existing parent outside this reply’s branch.').waitFor();
    await dialog.getByLabel('Parent comment ID', { exact: true }).fill('');
    await dialog.getByLabel('Français — Body', { exact: true }).fill('Réponse française du test.');
    await save();
    assert.equal(await page.evaluate(id => NS.DRAFT['meta/main'].localizedEdits['rposts/rp_first_reports/comments/@'+id+'/body'].fr.value, id),
      'Réponse française du test.');
    await undo.click();
    assert.deepEqual(errors, []);
    console.log('PASS private Writer artwork, inline French, track order and visibility, stable keys, reply parent validation and undo');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
