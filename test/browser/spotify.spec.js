/* Run against _site/ after bash scripts/check.sh. BASE_URL, PLAYWRIGHT and CHROME
   are optional. Set BROWSER=webkit for WebKit. Uses unlocked phone checkpoints. */
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const type = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const accounts = {
  jimin: { lang: 'en', viewport: { width: 375, height: 667 }, playlists: 3, history: 14, liked: 17 },
  hoseok: { lang: 'fr', viewport: { width: 375, height: 667 }, playlists: 1, history: 0, liked: 0 },
  taehyung: { lang: 'fr', viewport: { width: 320, height: 540 }, playlists: 4, history: 19, liked: 20 },
  sehyun: { lang: 'en', viewport: { width: 390, height: 844 }, playlists: 2, history: 8, liked: 7 },
};

async function install(page, phone, lang) {
  await page.goto(url);
  await page.waitForFunction(() => window.NS?.S);
  await page.evaluate(({ phone, lang }) => {
    const save = NS.freshState();
    save.started = save.warned = save.introDone = true;
    save.settings.language = lang;
    save.settings.tutorialSeen = true;
    save.active = phone;
    for (const id of ['jimin', 'hoseok', 'taehyung', 'sehyun']) {
      save.flags['dev:' + id] = save.flags['in:' + id] = 1;
    }
    for (const event of NS.list('events')) save.fired[event.id] = true;
    NS.S = save;
    for (const id of ['jimin', 'hoseok', 'taehyung', 'sehyun']) {
      Object.assign(NS.D(id), { auth: true, unlocked: true, lockSeen: true, app: null });
    }
    NS.setLanguage(lang);
    NS.save(true);
    document.querySelectorAll('.language-panel,.intro,.brief').forEach((el) => el.remove());
    NS.ui.renderAll();
  }, { phone, lang });
  await page.locator('[data-a="openApp"][data-app="spotify"]').click();
  await page.locator('.sp-view').waitFor();
}

async function libraryTest(page, account) {
  const view = page.locator('.sp-view');
  await view.locator('[data-tab="library"]').click();
  await view.locator('[data-a="spFilter"][data-filter="playlists"]').click();
  assert.equal(await view.locator('.sp-library-items [data-a="spPlaylist"]').count(), account.playlists);
  await view.locator('[data-a="spGrid"]').click();
  await view.locator('.sp-library-items.sp-grid').waitFor();
  await view.locator('[data-a="spSort"]').click();
  await view.locator('.sp-library-items [data-a="spPlaylist"]').first().click();
  await view.locator('.sp-release-header .sp-art-playlist').waitFor();
  const search = view.locator('.sp-search');
  await search.fill('a nonexistent track');
  await view.locator('.sp-no-results').waitFor();
  await view.locator('[data-a="spClear"]').click();
  await view.locator('.sp-playlist-tracks .sp-track').first().waitFor();
  assert.equal(await view.locator('.sp-scroll').evaluate((scroll) => scroll.scrollWidth <= scroll.clientWidth), true);
  await view.locator('.nav [data-a="back"]').click();
  await view.locator('[data-a="spFilter"][data-filter="artists"]').click();
  assert.ok(await view.locator('.sp-library-items [data-a="spArtist"]').count() > 0);
  await view.locator('[data-a="spFilter"][data-filter="albums"]').click();
  assert.ok(await view.locator('.sp-library-items [data-a="spAlbum"]').count() > 0);
  await view.locator('[data-a="spFilter"][data-filter="all"]').click();
  await view.locator('[data-a="spLiked"]').click();
  assert.equal(await view.locator('.sp-scroll .sp-track').count(), account.liked);
  await view.locator('.nav [data-a="back"]').click();
  await view.locator('[data-a="spHistory"]').click();
  assert.equal(await view.locator('.sp-scroll .sp-track').count(), account.history);
  if (account.history) assert.ok(await view.locator('.sp-scroll .sp-section h2').count() > 1, 'history grouped by date');
  else assert.ok(await view.getByText('Ces informations n’ont pas été récupérées dans la sauvegarde.').isVisible());
}

async function optionalEvidenceAndResume(page) {
  const view = page.locator('.sp-view');
  await view.locator('[data-tab="search"]').click();
  const search = view.locator('.sp-search');
  await search.fill('Tinashe');
  assert.equal(await view.locator('.sp-results .sp-track:visible').count(), 2);
  assert.equal(await view.locator('.sp-results [data-a="spArtist"]:visible').count(), 1);
  await search.fill('not a real search value');
  await view.locator('.sp-no-results').waitFor();
  await search.fill('Tinashe');
  await view.locator('.sp-results [data-track="pl_j_practice_t2"]:visible').click();
  await view.locator('.sp-play-button').click();
  await page.getByText('This audio isn’t available offline.', { exact: true }).waitFor();
  assert.equal(await view.locator('audio,video').count(), 0);

  const save = async () => {
    await view.locator('.sp-now-title [data-a="spMenu"]').click();
    await page.locator('.sp-menu [data-a="spEvidence"]').click();
    await page.locator('.sp-menu').waitFor({ state: 'detached' });
  };
  await save();
  const song = 'playlists:pl_j_practice:pl_j_practice_t2';
  assert.equal(await page.evaluate((key) => NS.isSaved(key) && !NS.has('saved:' + key), song), true);

  await view.locator('.sp-now-title [data-a="spArtist"]').click();
  assert.equal(await view.locator('h1').innerText(), 'Tinashe');
  await view.locator('.sp-scroll [data-a="spAlbum"]').first().click();
  await view.locator('.sp-release-header .sp-art-track').waitFor();
  const back = view.locator('.nav [data-a="back"]');
  await back.click();
  await back.click();
  await back.click();
  assert.equal(await search.inputValue(), 'Tinashe');
  await view.locator('[data-a="spClear"]').click();
  await view.locator('[data-a="spRecall"][data-query="Tinashe"]').click();
  assert.equal(await search.inputValue(), 'Tinashe');

  await view.locator('[data-tab="library"]').click();
  await view.locator('[data-a="spHistory"]').click();
  const historyKey = 'listening:listen_jimin:listen_jimin_r1';
  await view.locator('[data-entry-key="' + historyKey + '"]').first().click();
  await view.locator('.sp-listen-stamp').waitFor();
  await save();
  assert.equal(await page.evaluate((key) => NS.isSaved(key) && !NS.has('saved:' + key), historyKey), true);
  const stamp = await view.locator('.sp-listen-stamp').innerText();
  await page.evaluate(() => NS.save(true));
  await page.reload();
  await page.locator('#intro [data-i=continue]').click();
  await page.locator('#intro').waitFor({ state: 'detached' });
  assert.equal(await view.locator('.sp-listen-stamp').innerText(), stamp);
  await page.evaluate(() => { NS.setLanguage('fr'); NS.ui.rerender(); });
  await view.locator('.sp-listen-stamp').filter({ hasText: 'Écouté le' }).waitFor();
  await page.evaluate((key) => NS.openItem(key), historyKey);
  await view.locator('.sp-focus[data-entry-key="' + historyKey + '"]').waitFor();
  await page.evaluate(() => NS.ui.switchDevice('taehyung'));
  await page.waitForFunction(() => NS.S.active === 'taehyung');
  await page.evaluate(() => NS.ui.switchDevice('jimin'));
  await page.waitForFunction(() => NS.S.active === 'jimin');
  await view.locator('.sp-focus[data-entry-key="' + historyKey + '"]').waitFor();
}

(async () => {
  const browser = await type.launch(type === chromium && process.env.CHROME
    ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
  try {
    for (const [phone, account] of Object.entries(accounts)) {
      const page = await browser.newPage({ viewport: account.viewport, hasTouch: true, isMobile: true });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        await install(page, phone, account.lang);
        assert.equal(await page.locator('.sp-view h1').innerText(), 'Spotify');
        assert.equal(await page.locator('.sp-view .sp-scroll').evaluate((scroll) => scroll.scrollWidth <= scroll.clientWidth), true);
        await libraryTest(page, account);
        if (phone === 'jimin') await optionalEvidenceAndResume(page);
        assert.deepEqual(errors, []);
        console.log('PASS ' + type.name() + ' · ' + phone + ' · ' + account.lang + ' · ' + account.viewport.width + '×' + account.viewport.height);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
